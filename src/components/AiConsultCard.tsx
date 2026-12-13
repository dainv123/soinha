import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { ITEMS } from "../data/catalog";
import { districtLabel } from "../data/locations";
import { formatTrieu, type EstimateResult } from "../engine/estimate";
import type { Answers } from "../engine/formRules";
import { track } from "../analytics/track";

export type ExtraCostItem = {
  item: string;
  minTrieu: number;
  maxTrieu: number;
  note: string;
};

export type ExtraEstimateSummary = {
  extraMinVnd: number;
  extraMaxVnd: number;
  combinedMinVnd: number;
  combinedMaxVnd: number;
  itemCount: number;
};

type ConsultAdvice = {
  summary: string;
  photoObservation?: string;
  extraCostItems?: ExtraCostItem[];
  riskAlerts: string[];
  contractorQuestions: string[];
  savingTips: string[];
  negotiationAngle: string;
};

type LocalPhoto = {
  id: string;
  name: string;
  mimeType: "image/jpeg";
  data: string;
  previewUrl: string;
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

const QUICK_PROMPTS: { label: string; prompt: string }[] = [
  {
    label: "Nâng nền tầng trệt",
    prompt: "Thềm nhà thấp hơn mặt đường khoảng 30cm, cần nâng nền tầng trệt",
  },
  {
    label: "Đóng tủ bếp mới",
    prompt: "Đóng lại tủ bếp mới phổ thông + mặt đá bếp",
  },
  {
    label: "Đập thông / ngăn phòng",
    prompt: "Đập thông tường / ngăn thêm 1 phòng ngủ nhỏ",
  },
  {
    label: "Thay mái tôn / cầu thang",
    prompt: "Thay mái tôn / sửa lại cầu thang cũ",
  },
];

const SESSION_CACHE_PREFIX = "soinha_ai_cache_v2:";

function fmtTrieuNum(tr: number): string {
  if (tr < 10) {
    return tr.toLocaleString("vi-VN", { maximumFractionDigits: 1, minimumFractionDigits: 0 });
  }
  return Math.round(tr).toLocaleString("vi-VN");
}

/** Compresses an uploaded image on-device to <= 1024px JPEG (~70–150 KB) for fast mobile upload. */
async function compressImageFile(file: File): Promise<LocalPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Không đọc được file ảnh này."));
      el.src = objectUrl;
    });

    const maxDim = 1024;
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ nén ảnh.");
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    const base64 = dataUrl.split(",")[1] ?? "";
    if (!base64) throw new Error("Không xử lý được ảnh đã chọn.");

    return {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name || "anh-hien-trang.jpg",
      mimeType: "image/jpeg",
      data: base64,
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AiConsultCard({
  answers,
  result,
  onToast,
  onExtraEstimateChange,
}: {
  answers: Answers;
  result: EstimateResult;
  onToast: (msg: string) => void;
  onExtraEstimateChange?: (summary: ExtraEstimateSummary | null) => void;
}) {
  const [question, setQuestion] = useState("");
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<ConsultAdvice | null>(null);
  const [copied, setCopied] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function toggleQuickPrompt(promptText: string) {
    setQuestion((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return promptText;
      const parts = trimmed
        .split(/\s*;\s*/)
        .map((p) => p.trim())
        .filter(Boolean);
      const existsIdx = parts.findIndex((p) => p.toLowerCase() === promptText.toLowerCase());
      if (existsIdx >= 0) {
        parts.splice(existsIdx, 1);
        return parts.join("; ");
      }
      const next = [...parts, promptText].join("; ");
      return next.slice(0, 400);
    });
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }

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
    setError(null);
    setCopied(false);
    setDetailsOpen(false);
    try {
      const cachedRaw = sessionStorage.getItem(SESSION_CACHE_PREFIX + signature);
      if (cachedRaw) {
        setAdvice(JSON.parse(cachedRaw) as ConsultAdvice);
        return;
      }
    } catch {
      // ignore storage errors
    }
    setAdvice(null);
  }, [signature]);

  const extraTotals = useMemo<ExtraEstimateSummary | null>(() => {
    const items = advice?.extraCostItems ?? [];
    if (items.length === 0) return null;
    const extraMinVnd = items.reduce((s, i) => s + i.minTrieu * 1_000_000, 0);
    const extraMaxVnd = items.reduce((s, i) => s + i.maxTrieu * 1_000_000, 0);
    return {
      extraMinVnd,
      extraMaxVnd,
      combinedMinVnd: result.p25Vnd + extraMinVnd,
      combinedMaxVnd: result.p75Vnd + extraMaxVnd,
      itemCount: items.length,
    };
  }, [advice?.extraCostItems, result.p25Vnd, result.p75Vnd]);

  useEffect(() => {
    onExtraEstimateChange?.(extraTotals);
  }, [extraTotals, onExtraEstimateChange]);

  async function handlePhotoFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = Math.max(0, 2 - photos.length);
    if (remainingSlots === 0) {
      onToast("Chỉ đính kèm tối đa 2 ảnh hiện trạng");
      return;
    }

    setCompressing(true);
    setError(null);
    try {
      const files = Array.from(fileList).slice(0, remainingSlots);
      const next: LocalPhoto[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        next.push(await compressImageFile(file));
      }
      if (next.length > 0) {
        setPhotos((prev) => [...prev, ...next].slice(0, 2));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xử lý ảnh đã chọn.");
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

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
        photos: photos.map((p) => ({ mimeType: p.mimeType, data: p.data })),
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
      // Keep secondary details collapsed by default when there are extra cost items so the numbers stay the focal point
      setDetailsOpen(!(data.advice.extraCostItems && data.advice.extraCostItems.length > 0));
      if (!activeQuestion && photos.length === 0) {
        try {
          sessionStorage.setItem(SESSION_CACHE_PREFIX + signature, JSON.stringify(data.advice));
        } catch {
          // ignore
        }
      }
      track("ai_consult_success", {
        selectedCount: selectedItems.length,
        hasQuestion: Boolean(activeQuestion),
        photoCount: photos.length,
        extraItemCount: data.advice.extraCostItems?.length ?? 0,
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
    const extraPart =
      advice.extraCostItems && advice.extraCostItems.length > 0 && extraTotals
        ? `\nƯớc lượng thêm ngoài checklist (AI):\n${advice.extraCostItems
            .map((e) => `- ${e.item}: ${fmtTrieuNum(e.minTrieu)}–${fmtTrieuNum(e.maxTrieu)} tr (${e.note})`)
            .join("\n")}\nTổng dự trù gồm phần bổ sung: ${formatTrieu(extraTotals.combinedMinVnd)}–${formatTrieu(extraTotals.combinedMaxVnd)} triệu đ`
        : "";

    const text = [
      `Góc nhìn tham khảo thêm từ AI (${result.location.rateCityLabel}, ${answers.areaM2} m², checklist chuẩn ${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} tr):`,
      advice.summary,
      advice.photoObservation ? `\nNhận xét ảnh hiện trạng:\n${advice.photoObservation}` : "",
      extraPart,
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

  const secondaryCount =
    (advice?.riskAlerts.length ?? 0) +
    (advice?.contractorQuestions.length ?? 0) +
    (advice?.savingTips.length ?? 0);

  return (
    <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-5">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-[#11181C]">
          Tính thêm hạng mục ngoài checklist &amp; hỏi AI
        </h2>
        <p className="text-sm text-[#4A5560]">
          Mô tả thêm nhu cầu riêng (có thể chọn nhiều mục gợi ý bên dưới) hoặc đính kèm tối đa 2 ảnh hiện trạng để AI ước tính bổ sung và soi rủi ro.
        </p>
      </div>

      {/* Unified AI Composer (Textarea + Photos + Toolbar in one cohesive box) */}
      <div className="space-y-3">
        <div className="rounded-xl border border-[#CBD2D9] focus-within:border-[#0E4D45] focus-within:ring-2 focus-within:ring-[#0E4D45]/10 bg-white transition-all overflow-hidden">
          <textarea
            ref={textareaRef}
            rows={3}
            value={question}
            maxLength={400}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ví dụ: Thềm nhà thấp hơn mặt đường 30cm cần nâng nền tầng trệt, hoặc đóng thêm tủ bếp chữ L..."
            aria-label="Hạng mục ngoài checklist hoặc câu hỏi gửi AI"
            className="w-full px-3.5 pt-3 pb-2 bg-transparent text-base sm:text-sm placeholder:text-sm text-[#11181C] placeholder:text-[#9AA5B1] leading-snug resize-none focus:outline-none"
          />

          {/* Attached photo previews tucked inside composer */}
          {photos.length > 0 ? (
            <div className="px-3.5 pb-2.5 flex flex-wrap items-center gap-2">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#CBD2D9] bg-[#F7F8F9] shrink-0"
                >
                  <img
                    src={photo.previewUrl}
                    alt={`Ảnh hiện trạng ${photo.name}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label={`Bỏ ảnh ${photo.name}`}
                    onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[#11181C]/80 hover:bg-[#11181C] text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <span className="text-xs text-[#687582]">Tự nén gọn trước khi gửi AI</span>
            </div>
          ) : null}

          {/* Integrated Composer Toolbar */}
          <div className="px-2.5 py-2 bg-[#F7F8F9]/80 border-t border-[#E2E6EA] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handlePhotoFiles(e.target.files)}
              />
              <button
                type="button"
                disabled={loading || compressing || photos.length >= 2}
                onClick={() => fileInputRef.current?.click()}
                title="Đính kèm ảnh vết nứt, thấm, nền nhà (tối đa 2 ảnh)"
                className="min-h-[38px] px-2.5 sm:px-3 rounded-lg border border-transparent hover:border-[#CBD2D9] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-[#4A5560] hover:text-[#11181C] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#0E4D45] shrink-0" />
                <span>{photos.length > 0 ? `Ảnh (${photos.length}/2)` : "Thêm ảnh"}</span>
              </button>

              {question.trim() ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setQuestion("")}
                  className="min-h-[38px] px-2 rounded-lg text-xs text-[#687582] hover:text-[#11181C] hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Xoá
                </button>
              ) : null}
            </div>

            <button
              type="button"
              disabled={loading || compressing}
              onClick={() => void requestConsultation()}
              className="min-h-[38px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang phân tích…</span>
                </>
              ) : advice ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Phân tích lại</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Phân tích</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Additive Multi-Select Quick Chips */}
        <div className="space-y-1.5">
          <p className="text-xs text-[#687582]">
            Chọn nhanh để thêm vào mô tả (chọn được nhiều mục):
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PROMPTS.map((item) => {
              const selected = question.toLowerCase().includes(item.prompt.toLowerCase());
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={selected}
                  disabled={loading}
                  onClick={() => toggleQuickPrompt(item.prompt)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-md border text-[13px] whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    selected
                      ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-medium"
                      : "border-[#E2E6EA] bg-[#F7F8F9] hover:border-[#0E4D45]/40 hover:bg-[#EAF3F1]/60 text-[#4A5560] hover:text-[#0E4D45]"
                  }`}
                >
                  {selected ? <Check className="w-3.5 h-3.5 shrink-0" /> : <span aria-hidden="true">+</span>}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error State */}
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] flex items-start justify-between gap-3"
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
        <div className="pt-4 border-t border-[#E2E6EA] space-y-3 animate-pulse">
          <div className="h-4 bg-[#E2E6EA] rounded w-2/3" />
          <div className="h-4 bg-[#E2E6EA] rounded w-11/12" />
          <div className="h-4 bg-[#E2E6EA] rounded w-5/6" />
        </div>
      ) : null}

      {/* Flat, Clean Hairline-Divided Output (Zero Nested Cards) */}
      {advice && !loading ? (
        <div className="space-y-5 pt-5 border-t border-[#E2E6EA]">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#11181C]">Kết quả phân tích AI</h3>
            <button
              type="button"
              onClick={copyAdvice}
              className="min-h-[36px] px-3 rounded-lg border border-[#CBD2D9] bg-white hover:bg-[#F7F8F9] text-xs font-medium text-[#11181C] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0E4D45]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Đã chép" : "Chép tư vấn"}</span>
            </button>
          </div>
          {/* 1. Primary Focus: Extra Cost Estimate (when requested) */}
          {advice.extraCostItems && advice.extraCostItems.length > 0 && extraTotals ? (
            <div className="rounded-lg bg-[#EAF3F1]/55 border border-[#0E4D45]/25 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0E4D45]">
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span>Ước lượng bổ sung ngoài checklist</span>
                </div>
                <span className="font-mono text-sm font-semibold text-[#0E4D45] tabular-nums">
                  +{formatTrieu(extraTotals.extraMinVnd)} – {formatTrieu(extraTotals.extraMaxVnd)} tr
                </span>
              </div>

              <ul className="divide-y divide-[#0E4D45]/12 border-t border-b border-[#0E4D45]/15">
                {advice.extraCostItems.map((ext) => (
                  <li key={ext.item} className="py-2.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#11181C]">{ext.item}</span>
                      <span className="font-mono font-semibold text-[#0E4D45] whitespace-nowrap tabular-nums">
                        {fmtTrieuNum(ext.minTrieu)} – {fmtTrieuNum(ext.maxTrieu)} tr
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5560] leading-relaxed">{ext.note}</p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-baseline justify-between gap-2 pt-0.5 text-sm">
                <span className="font-medium text-[#11181C]">
                  Tổng dự trù mới (Checklist chuẩn + Bổ sung AI):
                </span>
                <span className="font-mono text-base sm:text-lg font-bold text-[#0E4D45] tabular-nums whitespace-nowrap">
                  {formatTrieu(extraTotals.combinedMinVnd)} – {formatTrieu(extraTotals.combinedMaxVnd)} triệu đồng
                </span>
              </div>
            </div>
          ) : null}

          {/* 2. Quick Summary & Photo Observation */}
          <div className="space-y-3">
            {advice.photoObservation ? (
              <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 text-sm text-[#78350F] leading-relaxed">
                <span className="font-semibold text-[#92400E]">Từ ảnh hiện trạng: </span>
                {advice.photoObservation}
              </div>
            ) : null}

            <p className="text-sm sm:text-[15px] text-[#11181C] leading-relaxed">
              {advice.summary}
            </p>
          </div>

          {/* 3. Progressive Disclosure for Deep Details (Risks, Questions, Tips) */}
          {secondaryCount > 0 || advice.negotiationAngle ? (
            <div className="pt-3 border-t border-[#E2E6EA] space-y-4">
              <button
                type="button"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D45] hover:text-[#0A3A34] cursor-pointer"
              >
                <span>
                  {detailsOpen
                    ? "Thu gọn rủi ro & câu hỏi cho thợ"
                    : `Xem chi tiết rủi ro phát sinh, câu hỏi cho thợ & mẹo tiết kiệm (${secondaryCount} ý)`}
                </span>
                {detailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {detailsOpen ? (
                <div className="space-y-5 pt-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {advice.riskAlerts.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Rủi ro &amp; phát sinh cần lưu ý</span>
                        </div>
                        <ul className="space-y-2 text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                          {advice.riskAlerts.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {advice.contractorQuestions.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E4D45]">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Câu hỏi nên hỏi thợ / chủ nhà</span>
                        </div>
                        <ul className="space-y-2 text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                          {advice.contractorQuestions.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>

                  {advice.savingTips.length > 0 || advice.negotiationAngle ? (
                    <div className="pt-4 border-t border-[#E2E6EA] space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#11181C]">
                        <Wrench className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
                        <span>Tối ưu thi công &amp; góc thương lượng</span>
                      </div>
                      {advice.savingTips.length > 0 ? (
                        <ul className="space-y-1.5 text-sm text-[#4A5560] list-disc pl-4 leading-relaxed">
                          {advice.savingTips.map((tip) => (
                            <li key={tip}>{tip}</li>
                          ))}
                        </ul>
                      ) : null}
                      {advice.negotiationAngle ? (
                        <p className="text-sm text-[#11181C] leading-relaxed pt-1">
                          <span className="font-semibold text-[#0E4D45]">Gợi ý trước khi cọc: </span>
                          {advice.negotiationAngle}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <p className="text-xs text-[#687582]">
            Nội dung do AI tham khảo độc lập theo mô tả của bạn — chỉ dùng đối chiếu trước khi khảo sát thực tế cùng thợ.
          </p>
        </div>
      ) : null}
    </section>
  );
}
