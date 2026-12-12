import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Wrench,
} from "lucide-react";
import { ITEMS } from "../data/catalog";
import { districtLabel } from "../data/locations";
import { formatTrieu, type EstimateResult } from "../engine/estimate";
import type { Answers } from "../engine/formRules";
import { track } from "../analytics/track";

type ConsultAdvice = {
  summary: string;
  riskAlerts: string[];
  contractorQuestions: string[];
  savingTips: string[];
  negotiationAngle: string;
};

const PURPOSE_LABEL: Record<string, string> = {
  live: "Mua để ở",
  rent: "Mua cho thuê",
  resell: "Mua sửa bán lại",
};

const BUDGET_LABEL: Record<string, string> = {
  tight: "Eo hẹp",
  ok: "Vừa đủ",
  flex: "Linh hoạt",
  unknown: "Chưa rõ",
};

const TIMELINE_LABEL: Record<string, string> = {
  asap: "Sớm (vài tuần)",
  months: "Vài tháng",
  flexible: "Linh hoạt",
  unknown: "Chưa rõ",
};

const DEAL_LABEL: Record<string, string> = {
  negotiating: "Còn thương lượng",
  deposited: "Đã đặt cọc",
  undecided: "Chưa quyết",
};

const QUICK_QUESTIONS = [
  "Rủi ro phát sinh dễ bị đội giá nhất của căn này?",
  "Nên chia thứ tự sửa thế nào để đỡ tốn nhất?",
  "Cần hỏi thợ câu gì trước khi chốt đặt cọc?",
] as const;

export function AiConsultCard({
  answers,
  result,
  onToast,
}: {
  answers: Answers;
  result: EstimateResult;
  onToast: (msg: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<ConsultAdvice | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedItems = useMemo(() => {
    const lineById = new Map(result.lines.map((l) => [l.id, l]));
    return ITEMS.filter((item) => {
      if (answers.houseType === "apartment" && item.hideIfApartment) return false;
      const sev = answers.severityByItemId[item.id];
      return sev === "light" || sev === "heavy";
    }).map((item) => {
      const sev = answers.severityByItemId[item.id] as "light" | "heavy";
      const line = lineById.get(item.id);
      return {
        label: item.label,
        severity: sev,
        p25Trieu: line ? formatTrieu(line.p25) : undefined,
        p75Trieu: line ? formatTrieu(line.p75) : undefined,
      };
    });
  }, [answers, result.lines]);

  const skippedItems = useMemo(() => {
    return ITEMS.filter((item) => {
      if (answers.houseType === "apartment" && item.hideIfApartment) return false;
      return answers.severityByItemId[item.id] === "skip";
    }).map((item) => item.label);
  }, [answers]);

  // Reset stale AI advice when checklist inputs change meaningfully
  const signature = useMemo(
    () =>
      JSON.stringify({
        city: answers.city,
        houseType: answers.houseType,
        areaM2: answers.areaM2,
        wcCount: answers.wcCount,
        access: answers.access,
        p25: result.p25Vnd,
        p75: result.p75Vnd,
        items: selectedItems.map((i) => `${i.label}:${i.severity}`),
        skips: skippedItems,
      }),
    [answers, result.p25Vnd, result.p75Vnd, selectedItems, skippedItems],
  );

  useEffect(() => {
    setAdvice(null);
    setError(null);
    setCopied(false);
  }, [signature]);

  async function requestConsultation(customQuestion?: string) {
    const activeQuestion = (customQuestion ?? question).trim();
    if (customQuestion !== undefined) {
      setQuestion(customQuestion);
    }
    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const payload = {
        cityLabel: result.location.rateCityLabel,
        districtLabel: districtLabel(answers.city, answers.districtId),
        houseTypeLabel: answers.houseType === "apartment" ? "Chung cư" : "Nhà phố / thổ cư",
        areaM2: answers.areaM2,
        wcCount: answers.wcCount || "1",
        floorCount: answers.houseType === "apartment" ? answers.floorCount : "",
        yearBuilt: answers.yearBuilt,
        accessLabel: result.location.accessLabel,
        purposeLabel: PURPOSE_LABEL[answers.purpose] ?? "",
        budgetLabel: BUDGET_LABEL[answers.budgetBand] ?? "",
        timelineLabel: TIMELINE_LABEL[answers.timeline] ?? "",
        dealStageLabel: DEAL_LABEL[answers.dealStage] ?? "",
        note: answers.note,
        rangeP25Trieu: formatTrieu(result.p25Vnd),
        rangeP75Trieu: formatTrieu(result.p75Vnd),
        usedMaintenanceBuffer: result.usedMaintenanceBuffer,
        hasStructuralFlag: result.flags.structural,
        selectedItems,
        skippedItems,
        userQuestion: activeQuestion,
      };

      const res = await fetch("/api/ai-consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        advice?: ConsultAdvice;
        error?: string;
      };

      if (!res.ok || !data.advice) {
        throw new Error(
          data.error || "Không nhận được phản hồi từ AI lúc này. Vui lòng thử lại sau.",
        );
      }

      setAdvice(data.advice);
      track("ai_consult_success", {
        selectedCount: selectedItems.length,
        hasQuestion: Boolean(activeQuestion),
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Không kết nối được dịch vụ tư vấn AI. Vui lòng thử lại.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function copyAdvice() {
    if (!advice) return;
    const text = [
      `Góc nhìn tham khảo thêm từ AI (${result.location.rateCityLabel}, ${answers.areaM2} m², ước ${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} tr):`,
      advice.summary,
      advice.riskAlerts.length
        ? `\nRủi ro dễ phát sinh:\n${advice.riskAlerts.map((r) => `- ${r}`).join("\n")}`
        : "",
      advice.contractorQuestions.length
        ? `\nCâu hỏi nên hỏi thợ / chủ nhà:\n${advice.contractorQuestions.map((q) => `- ${q}`).join("\n")}`
        : "",
      advice.savingTips.length
        ? `\nGợi ý tối ưu:\n${advice.savingTips.map((t) => `- ${t}`).join("\n")}`
        : "",
      advice.negotiationAngle ? `\nGóc thương lượng: ${advice.negotiationAngle}` : "",
      "\n(Nội dung AI tham khảo thêm theo checklist — không thay khảo sát thực tế.)",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast("Đã sao chép gợi ý tư vấn AI");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast("Không sao chép tự động được");
    }
  }

  return (
    <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#EAF3F1] text-[#0E4D45] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="font-display text-xl font-semibold text-[#11181C]">
              Tham khảo thêm góc nhìn AI
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#687582]">
            Phân tích độc lập dựa trên{" "}
            {selectedItems.length > 0
              ? `${selectedItems.length} hạng mục bạn đánh dấu`
              : "checklist hiện trạng của bạn"}
            {skippedItems.length > 0 ? ` và ${skippedItems.length} mục chưa rõ` : ""} để gợi ý rủi ro ẩn &amp; câu hỏi cho thợ.
          </p>
        </div>

        {advice ? (
          <button
            type="button"
            onClick={copyAdvice}
            className="min-h-[36px] px-3 rounded-lg border border-[#CBD2D9] bg-white hover:bg-[#F7F8F9] text-xs font-medium text-[#11181C] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0E4D45]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Đã chép" : "Chép tư vấn"}</span>
          </button>
        ) : null}
      </div>

      {/* Optional question input + trigger */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            maxLength={300}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading) {
                e.preventDefault();
                void requestConsultation();
              }
            }}
            placeholder="Hỏi thêm về căn này (tuỳ chọn), VD: Nên sửa WC hay sơn trước?"
            aria-label="Câu hỏi cụ thể gửi AI tham khảo"
            className="flex-1 h-11 px-3.5 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] bg-white text-sm text-[#11181C] placeholder:text-[#9AA5B1]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void requestConsultation()}
            className="min-h-[44px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang phân tích…</span>
              </>
            ) : advice ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Hỏi lại AI</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Phân tích checklist</span>
              </>
            )}
          </button>
        </div>

        {/* Quick prompts */}
        {!advice && !loading ? (
          <div className="flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void requestConsultation(q)}
                className="px-2.5 py-1.5 rounded-md border border-[#E2E6EA] bg-[#F7F8F9] hover:border-[#0E4D45]/40 hover:bg-[#EAF3F1]/60 text-xs text-[#4A5560] hover:text-[#0E4D45] text-left transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Error State */}
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs sm:text-sm text-[#991B1B] flex items-start justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void requestConsultation()}
            className="text-xs font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="rounded-lg border border-[#E2E6EA] bg-[#F7F8F9] p-4 space-y-3 animate-pulse">
          <div className="h-3.5 bg-[#E2E6EA] rounded w-3/4" />
          <div className="h-3.5 bg-[#E2E6EA] rounded w-11/12" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="h-20 bg-[#E2E6EA]/70 rounded-lg" />
            <div className="h-20 bg-[#E2E6EA]/70 rounded-lg" />
          </div>
        </div>
      ) : null}

      {/* Structured AI Output */}
      {advice && !loading ? (
        <div className="space-y-4 pt-2 border-t border-[#E2E6EA]">
          {/* Summary */}
          <div className="rounded-lg bg-[#EAF3F1]/60 border border-[#0E4D45]/15 px-4 py-3.5">
            <p className="text-xs font-semibold text-[#0E4D45] mb-1">Nhận định nhanh</p>
            <p className="text-sm text-[#11181C] leading-relaxed">{advice.summary}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Risk Alerts */}
            {advice.riskAlerts.length > 0 ? (
              <div className="rounded-lg border border-[#E2E6EA] bg-[#F7F8F9] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Rủi ro &amp; phát sinh cần lưu ý</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                  {advice.riskAlerts.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Contractor Questions */}
            {advice.contractorQuestions.length > 0 ? (
              <div className="rounded-lg border border-[#E2E6EA] bg-[#F7F8F9] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E4D45]">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Câu hỏi nên hỏi thợ / chủ nhà</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                  {advice.contractorQuestions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {/* Saving Tips & Negotiation Angle */}
          {advice.savingTips.length > 0 || advice.negotiationAngle ? (
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#11181C]">
                <Wrench className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
                <span>Tối ưu thi công &amp; góc thương lượng</span>
              </div>
              {advice.savingTips.length > 0 ? (
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                  {advice.savingTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              ) : null}
              {advice.negotiationAngle ? (
                <p className="text-xs sm:text-sm text-[#11181C] pt-2 border-t border-[#E2E6EA] leading-relaxed">
                  <span className="font-semibold text-[#0E4D45]">Gợi ý trước khi cọc: </span>
                  {advice.negotiationAngle}
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="text-[11px] text-[#687582]">
            Gợi ý được tạo tự động bởi AI từ checklist bạn chọn — chỉ dùng làm nguồn tham khảo thêm, không thay thế kỹ sư khảo sát hay báo giá thi công.
          </p>
        </div>
      ) : null}
    </section>
  );
}
