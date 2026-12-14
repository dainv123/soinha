import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  PenLine,
  Scale,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { GROUP_LABEL, type ItemGroup } from "../data/catalog";
import { AiConsultCard, type ExtraEstimateSummary } from "../components/AiConsultCard";
import { QuoteCompareModal } from "../components/QuoteCompareModal";
import { DrawerModal } from "../components/DrawerModal";
import { estimate, formatTrieu } from "../engine/estimate";
import { downloadReportPng } from "../engine/reportImage";
import { isCompleter, remainingCount, type Answers } from "../engine/formRules";
import { shareUrl } from "../engine/share";
import {
  hasSituation,
  situationSuggestion,
  splitBeforeMoveIn,
} from "../engine/situation";
import { districtLabel } from "../data/locations";
import { track } from "../analytics/track";

const PROMPTS = [
  "Hỏi thợ khảo sát",
  "Thương lượng giá",
  "Hoãn cọc chờ rõ",
  "Xem căn khác",
] as const;

type ActionChip = "negotiate" | "postpone" | "deposit" | "none" | "other";
type ReportTab = "overview" | "ai" | "negotiate";

export function ResultPage({
  answers,
  onEdit,
  onFresh,
  onSaveHome,
}: {
  answers: Answers;
  onEdit: () => void;
  onFresh: () => void;
  onSaveHome: () => void;
}) {
  const result = useMemo(() => estimate(answers), [answers]);
  const split = useMemo(() => splitBeforeMoveIn(result, answers), [result, answers]);
  const sitTip = useMemo(() => situationSuggestion(result, answers), [result, answers]);
  const complete = isCompleter(answers);
  const remaining = remainingCount(answers);

  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [extraEstimate, setExtraEstimate] = useState<ExtraEstimateSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [actionOpen, setActionOpen] = useState(false);
  const [refOpen, setRefOpen] = useState(false);
  const [action, setAction] = useState<ActionChip | null>(null);
  const [actionDetail, setActionDetail] = useState("");
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>(PROMPTS[0]);
  const [scriptCopied, setScriptCopied] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  async function onCopy() {
    if (!complete) return;
    const url = shareUrl(window.location.origin, window.location.pathname, answers);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setFallbackUrl(null);
      track("result_share_copy", { method: "clipboard" });
      setToast("Đã sao chép link — gửi Zalo cho người thân hoặc môi giới được ngay");
    } catch {
      setCopied(false);
      setFallbackUrl(url);
      track("result_share_copy", { method: "fallback" });
      setToast("Không sao chép tự động được — hãy sao chép thủ công bên dưới");
    }
  }

  function handleSave() {
    onSaveHome();
    setSaved(true);
    track("home_saved", {
      city: answers.city || null,
      houseType: answers.houseType || null,
    });
    setToast("Đã lưu căn này vào danh sách trên máy");
  }

  async function handleDownloadImage() {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      const ok = await downloadReportPng(answers, result);
      if (ok) {
        track("result_png_download");
        setToast("Đã tải ảnh báo cáo — sẵn sàng gửi Zalo ngay");
      } else {
        setToast("Không tạo được ảnh trên trình duyệt này");
      }
    } finally {
      setExportingPng(false);
    }
  }

  function submitAction() {
    if (!action) return;
    if ((action === "negotiate" || action === "postpone") && actionDetail.trim().length < 10) {
      setActionErr(
        "Với thương lượng hoặc hoãn cọc, hãy viết thêm ít nhất 10 ký tự mô tả cụ thể.",
      );
      return;
    }
    setActionErr(null);
    track("decision_action_submit", {
      action,
      hasDetail: actionDetail.trim().length >= 10,
    });
    setActionOpen(false);
    setToast("Đã ghi nhận bước tiếp theo của bạn");
  }

  const maxGroupP75 = Math.max(...result.groupTotals.map((g) => g.p75), 1);
  const dLabel = districtLabel(answers.city, answers.districtId);
  const houseLabel = answers.houseType === "apartment" ? "Chung cư" : "Nhà phố / thổ cư";

  const displayMinVnd = extraEstimate ? extraEstimate.combinedMinVnd : result.p25Vnd;
  const displayMaxVnd = extraEstimate ? extraEstimate.combinedMaxVnd : result.p75Vnd;

  const activeScript = prompt.includes("Thương lượng")
    ? `Phần sửa chữa hiện trạng ước khoảng ${formatTrieu(displayMinVnd)}–${formatTrieu(displayMaxVnd)} triệu, em muốn thương lượng lại giá cho khớp hiện trạng căn nhà.`
    : prompt.includes("khảo sát")
      ? `Nhờ anh/chị khảo sát giúp hiện trạng căn này; em chấm sơ bộ khoảng ${formatTrieu(displayMinVnd)}–${formatTrieu(displayMaxVnd)} triệu, muốn đối chiếu thực tế trước khi chốt.`
      : `Giữ mốc tham khảo ${formatTrieu(displayMinVnd)}–${formatTrieu(displayMaxVnd)} triệu; chỉ đặt cọc khi đã đối chiếu sổ gốc và có báo giá khảo sát cụ thể.`;

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(activeScript);
      setScriptCopied(true);
      setToast("Đã sao chép mẫu câu");
      window.setTimeout(() => setScriptCopied(false), 2000);
    } catch {
      setToast("Không sao chép được — hãy bôi đen và copy thủ công");
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-9 pb-16 space-y-5">
      {/* Incomplete Warning */}
      {!complete ? (
        <div
          role="status"
          className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
        >
          Còn {remaining} hạng mục chưa chấm. Hoàn thành từ 80% checklist để mở nút sao chép link chia sẻ.
        </div>
      ) : null}

      {/* 1. Single Dominant Focal Anchor: Clean High-Contrast Hero Card */}
      <section className="rounded-2xl bg-white border border-[#D5DCE0] border-t-4 border-t-[#0E4D45] p-5 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-xs sm:text-sm font-medium text-[#4A5560] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[#0E4D45] font-semibold">Khoảng sửa chữa ước tính</span>
            <span aria-hidden="true">·</span>
            <span>{result.location.rateCityLabel}</span>
            {dLabel ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{dLabel}</span>
              </>
            ) : null}
            {answers.areaM2 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#11181C]">{answers.areaM2} m²</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{houseLabel}</span>
          </p>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight leading-tight text-[#0E4D45] tabular-nums">
            {formatTrieu(result.p25Vnd)} – {formatTrieu(result.p75Vnd)} triệu đồng
          </h1>

          {answers.note.trim() ? (
            <p className="text-sm font-medium text-[#11181C]">
              {answers.note} · <span className="font-normal text-[#4A5560]">{result.location.accessLabel}</span>
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-[#4A5560]">
              {result.location.accessLabel}
              {result.usedMaintenanceBuffer
                ? " · Đang hiển thị khoản đệm bảo trì nhỏ vì chưa có mục hư hỏng lớn."
                : " · Mức tham khảo theo hiện trạng đã chấm — giá thực tế tùy khảo sát thợ."}
            </p>
          )}
        </div>

        {/* Live AI Extra Cost Callout (shown right inside Hero once user calculates off-checklist items) */}
        {extraEstimate ? (
          <div className="rounded-lg bg-[#EAF3F1]/70 border border-[#0E4D45]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="space-y-0.5">
              <p className="text-xs text-[#4A5560]">
                Gồm +{formatTrieu(extraEstimate.extraMinVnd)} – {formatTrieu(extraEstimate.extraMaxVnd)} tr bổ sung ngoài checklist (AI)
              </p>
              <p className="font-semibold text-[#11181C]">
                Tổng dự trù mới:{" "}
                <span className="font-mono text-[#0E4D45] tabular-nums">
                  {formatTrieu(extraEstimate.combinedMinVnd)} – {formatTrieu(extraEstimate.combinedMaxVnd)} triệu đồng
                </span>
              </p>
            </div>
            {activeTab !== "ai" ? (
              <button
                type="button"
                onClick={() => setActiveTab("ai")}
                className="text-xs font-semibold text-[#0E4D45] hover:underline whitespace-nowrap cursor-pointer"
              >
                Xem chi tiết AI →
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Clean Action Strip: 1 Primary CTA + 4 Quiet Secondary Controls */}
        <div className="pt-4 border-t border-[#E2E6EA] flex flex-col sm:flex-row sm:items-center gap-2.5">
          <button
            type="button"
            disabled={!complete}
            onClick={onCopy}
            className="min-h-[44px] px-5 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copied ? "Đã chép link" : "Sao chép link"}</span>
          </button>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 flex-1 sm:justify-end">
            <button
              type="button"
              disabled={exportingPng}
              onClick={() => void handleDownloadImage()}
              className="min-h-[44px] px-3 rounded-lg bg-[#F7F8F9] hover:bg-[#EAF3F1] disabled:opacity-60 border border-[#CBD2D9] text-[#11181C] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
              <span>{exportingPng ? "Đang tạo…" : "Ảnh Zalo"}</span>
            </button>

            <button
              type="button"
              onClick={() => setQuoteOpen(true)}
              className="min-h-[44px] px-3 rounded-lg bg-[#F7F8F9] hover:bg-[#EAF3F1] border border-[#CBD2D9] text-[#11181C] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
              <span>So báo giá</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] px-3 rounded-lg bg-[#F7F8F9] hover:bg-[#EAF3F1] border border-[#CBD2D9] text-[#11181C] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              {saved ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
              ) : (
                <Bookmark className="w-3.5 h-3.5 text-[#0E4D45] shrink-0" />
              )}
              <span>{saved ? "Đã lưu" : "Lưu căn"}</span>
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="min-h-[44px] px-3 rounded-lg bg-white hover:bg-[#F7F8F9] border border-[#E2E6EA] text-[#4A5560] hover:text-[#11181C] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5 shrink-0" />
              <span>Sửa lại</span>
            </button>
          </div>
        </div>

        {fallbackUrl ? (
          <div className="pt-3 border-t border-[#E2E6EA]">
            <label htmlFor="share-url" className="block text-xs text-[#4A5560] mb-1.5">
              Sao chép thủ công đường dẫn kết quả:
            </label>
            <textarea
              id="share-url"
              readOnly
              rows={2}
              value={fallbackUrl}
              onFocus={(e) => e.target.select()}
              className="w-full rounded-lg bg-[#F7F8F9] border border-[#CBD2D9] p-2.5 text-sm font-mono text-[#11181C]"
            />
          </div>
        ) : null}
      </section>

      {/* Critical Structural Alert (only shown when heavy structural/wet issues flagged) */}
      {result.flags.structural || result.proInspectIds.length > 0 ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 sm:px-5 py-3.5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-[#7F1D1D] leading-relaxed">
            <span className="font-semibold text-[#991B1B]">
              Cần thợ hoặc kỹ sư khảo sát trước khi đặt cọc:{" "}
            </span>
            Checklist có dấu hiệu nặng ở hạng mục kết cấu hoặc thấm/WC — chi phí thực tế dễ biến động mạnh.
          </p>
        </div>
      ) : null}

      {/* 2. Clear 3-Tab Focus Navigation (One clear task per view, zero visual overload) */}
      <div
        role="tablist"
        aria-label="Các phần của báo cáo"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EAEFF2] border border-[#DCE2E6]"
      >
        {(
          [
            ["overview", "Chi phí", "1. Chi phí & ưu tiên"],
            [
              "ai",
              extraEstimate ? "Hỏi AI (+)" : "Hỏi AI",
              extraEstimate ? "2. Hỏi AI (+bổ sung)" : "2. Hỏi AI & tính thêm",
            ],
            ["negotiate", "Thương lượng", "3. Thương lượng"],
          ] as const
        ).map(([id, mobileLabel, desktopLabel]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(id);
                track("result_tab_switch", { tab: id });
              }}
              className={`min-h-[42px] px-2 sm:px-4 rounded-lg text-[13px] sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                active
                  ? "bg-white text-[#0E4D45] font-semibold shadow-xs"
                  : "text-[#4A5560] hover:text-[#11181C]"
              }`}
            >
              <span className="sm:hidden">{mobileLabel}</span>
              <span className="hidden sm:inline">{desktopLabel}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COST BREAKDOWN + PRIORITY (Default focused reading view) */}
      {activeTab === "overview" ? (
        <div className="space-y-5">
          <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-6">
            {/* Group Bars */}
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold text-[#11181C]">
                  Tiền sửa phân bổ vào đâu?
                </h2>
                <span className="text-xs text-[#687582]">Đơn vị: triệu đồng</span>
              </div>

              <div className="space-y-3.5">
                {result.groupTotals
                  .slice()
                  .sort((a, b) => b.p75 - a.p75)
                  .map((g) => {
                    const pctBar = Math.max(8, Math.round((g.p75 / maxGroupP75) * 100));
                    return (
                      <div key={g.group} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-4 text-sm">
                          <span className="font-medium text-[#11181C]">
                            {GROUP_LABEL[g.group as ItemGroup]}
                          </span>
                          <span className="font-mono font-semibold text-[#11181C] whitespace-nowrap tabular-nums">
                            {formatTrieu(g.p25)} – {formatTrieu(g.p75)} tr
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F1F4F6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0E4D45]"
                            style={{ width: `${pctBar}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Priority Split (only rendered when there are concrete checklist lines) */}
            {split.before.length > 0 || split.defer.length > 0 ? (
              <div className="pt-5 border-t border-[#E2E6EA] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#0E4D45]">
                    Nên làm trước khi dọn vào
                  </h3>
                  {split.before.length === 0 ? (
                    <p className="text-sm text-[#687582]">Chưa có hạng mục nào cần xử lý gấp.</p>
                  ) : (
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {split.before.map((l) => (
                        <li
                          key={l.id}
                          className="py-2 flex items-baseline justify-between gap-3 text-sm"
                        >
                          <span className="text-[#11181C]">{l.label}</span>
                          <span className="font-mono font-medium text-[#11181C] whitespace-nowrap tabular-nums">
                            {formatTrieu(l.p25)}–{formatTrieu(l.p75)} tr
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {split.defer.length > 0 ? (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#4A5560]">Có thể hoãn lại sau</h3>
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {split.defer.map((l) => (
                        <li
                          key={l.id}
                          className="py-2 flex items-baseline justify-between gap-3 text-sm"
                        >
                          <span className="text-[#4A5560]">{l.label}</span>
                          <span className="font-mono text-[#4A5560] whitespace-nowrap tabular-nums">
                            {formatTrieu(l.p25)}–{formatTrieu(l.p75)} tr
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Concise Situation Note (only when user filled buyer context) */}
            {hasSituation(answers) ? (
              <div className="pt-5 border-t border-[#E2E6EA]">
                <p className="text-sm text-[#11181C] leading-relaxed">
                  <span className="font-semibold text-[#0E4D45]">Gợi ý theo hoàn cảnh: </span>
                  {sitTip}
                </p>
              </div>
            ) : null}

            {/* Single Quiet Disclosure for Methodology, Scope & Verified Sources */}
            <div className="pt-4 border-t border-[#E2E6EA] space-y-4">
              <button
                type="button"
                aria-expanded={refOpen}
                onClick={() => setRefOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D45] hover:text-[#0A3A34] cursor-pointer"
              >
                <span>
                  {refOpen
                    ? "Thu gọn chi tiết từng mục, phạm vi & nguồn đơn giá"
                    : `Xem chi tiết từng hạng mục, phạm vi đã gồm & ${result.citations.length} nguồn đơn giá (${result.location.rateCityLabel})`}
                </span>
                {refOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {refOpen ? (
                <div className="space-y-5 text-sm text-[#4A5560]">
                  {/* Line-by-line breakdown */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#11181C]">Chi tiết từng hạng mục</p>
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {result.lines.map((l) => (
                        <li
                          key={l.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <span className="text-[#11181C]">{l.label}</span>
                          <span className="font-mono text-[#4A5560] whitespace-nowrap tabular-nums">
                            {formatTrieu(l.p25)} – {formatTrieu(l.p75)} tr
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Scope Included vs Excluded */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs sm:text-sm">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#0E4D45]">Đã gồm trong khoảng ước</p>
                      <ul className="space-y-1 list-disc pl-4">
                        <li>Nhân công &amp; vật tư phổ thông theo checklist</li>
                        <li>Phá dỡ liên quan &amp; vận chuyển xà bần cơ bản</li>
                        <li>Dự phòng phát sinh &amp; điều phối (12–18%)</li>
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#11181C]">Chưa gồm</p>
                      <ul className="space-y-1 list-disc pl-4">
                        <li>Nội thất rời, tủ bếp đóng mới, vật tư cao cấp</li>
                        <li>Nâng nền, xây mới, cơi nới, xin phép xây dựng</li>
                        <li>VAT (nếu tách riêng) &amp; kiểm định độc lập</li>
                      </ul>
                    </div>
                  </div>

                  {/* Verified Reference Sources */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#11181C]">
                      Nguồn bảng giá tham khảo tại {result.location.rateCityLabel}
                    </p>
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {result.citations.map((src) => (
                        <li key={src.url}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="py-2.5 flex items-center justify-between gap-3 hover:text-[#0E4D45] transition-colors group"
                          >
                            <div className="min-w-0">
                              <span className="text-xs sm:text-sm font-medium text-[#11181C] group-hover:text-[#0E4D45]">
                                {src.name}
                              </span>
                              <span className="text-xs text-[#687582]"> · {src.note}</span>
                            </div>
                            <ExternalLink
                              className="w-3.5 h-3.5 text-[#687582] group-hover:text-[#0E4D45] shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          {/* Natural Next-Step Bridge to Tab 2 */}
          <div className="rounded-xl bg-white border border-[#E2E6EA] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0E4D45] shrink-0 mt-1" />
              <p className="text-sm text-[#4A5560]">
                <span className="font-semibold text-[#11181C]">Có hạng mục ngoài checklist?</span>{" "}
                Như nâng nền tầng trệt, làm tủ bếp, đập tường hay muốn gửi ảnh cho AI soi rủi ro.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("ai")}
              className="min-h-[40px] px-4 rounded-lg border border-[#0E4D45] text-[#0E4D45] hover:bg-[#EAF3F1] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Mở hỏi AI &amp; tính thêm</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* TAB 2: AI ADVISOR & OFF-CHECKLIST RE-ESTIMATE (Kept mounted to preserve state across tabs) */}
      <div className={activeTab === "ai" ? "block" : "hidden"}>
        <AiConsultCard
          answers={answers}
          result={result}
          onToast={setToast}
          onExtraEstimateChange={setExtraEstimate}
        />
      </div>

      {/* TAB 3: NEGOTIATION SCRIPTS, QUOTE COMPARE & LEGAL CHECK */}
      {activeTab === "negotiate" ? (
        <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#11181C]">
              Chuẩn bị trao đổi với thợ hoặc chủ nhà
            </h2>
            <p className="text-sm text-[#4A5560]">
              Chọn nhanh tình huống để sao chép mẫu câu theo khoảng dự trù{" "}
              <span className="font-mono font-semibold text-[#11181C] tabular-nums">
                {formatTrieu(displayMinVnd)}–{formatTrieu(displayMaxVnd)} triệu
              </span>
              .
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PROMPTS.map((p) => {
                const active = prompt === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setPrompt(p);
                      setScriptCopied(false);
                      if (p === "Xem căn khác") onFresh();
                    }}
                    className={`min-h-[42px] px-3 py-1.5 rounded-lg border text-center text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                        : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9] hover:text-[#11181C]"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            {prompt !== "Xem căn khác" ? (
              <div className="rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-4 space-y-3">
                <p className="text-sm text-[#11181C] leading-relaxed">“{activeScript}”</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActionOpen(true)}
                    className="text-xs sm:text-sm font-medium text-[#687582] hover:text-[#11181C] underline underline-offset-2 cursor-pointer"
                  >
                    Ghi nhận quyết định của bạn
                  </button>
                  <button
                    type="button"
                    onClick={copyScript}
                    className="min-h-[38px] px-3.5 rounded-lg border border-[#CBD2D9] bg-white hover:bg-[#F1F4F6] text-xs sm:text-sm font-medium text-[#11181C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {scriptCopied ? (
                      <Check className="w-3.5 h-3.5 text-[#0E4D45]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{scriptCopied ? "Đã chép câu" : "Chép mẫu câu"}</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="pt-5 border-t border-[#E2E6EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#11181C]">Đã nhận báo giá từ đội thợ?</p>
              <p className="text-xs sm:text-sm text-[#4A5560]">
                Nhập số tiền thợ báo để đối chiếu xem đang cao hay thấp hơn khoảng ước tính.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuoteOpen(true)}
              className="min-h-[42px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              <span>So với báo giá thợ</span>
            </button>
          </div>

          <div className="pt-5 border-t border-[#E2E6EA]">
            <p className="text-xs sm:text-sm text-[#4A5560] leading-relaxed">
              <span className="font-semibold text-[#11181C]">Nhắc pháp lý trước khi đặt cọc: </span>
              Luôn tự đối chiếu sổ gốc, thông tin chủ sở hữu, tình trạng thế chấp và quy hoạch tại cơ quan/văn phòng công chứng — công cụ này chỉ ước tính chi phí sửa chữa, không thay tư vấn pháp lý.
            </p>
          </div>
        </section>
      ) : null}

      {quoteOpen ? (
        <QuoteCompareModal
          result={result}
          onClose={() => setQuoteOpen(false)}
          onToast={setToast}
        />
      ) : null}

      {actionOpen ? (
        <DrawerModal
          title="Bạn đã dùng kết quả này để…"
          subtitle="Ghi nhận ngắn giúp bạn theo dõi quyết định xem nhà của mình."
          onClose={() => setActionOpen(false)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  ["negotiate", "Thương lượng"],
                  ["postpone", "Hoãn cọc"],
                  ["deposit", "Đặt cọc"],
                  ["none", "Chưa quyết"],
                  ["other", "Khác"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={action === id}
                  onClick={() => setAction(id)}
                  className={`min-h-[42px] px-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    action === id
                      ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                      : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="adetail" className="block text-sm font-semibold text-[#11181C] mb-1.5">
                Mô tả ngắn{" "}
                <span className="font-normal text-[#687582]">
                  {action === "negotiate" || action === "postpone"
                    ? "(bắt buộc, ít nhất 10 ký tự)"
                    : "(không bắt buộc)"}
                </span>
              </label>
              <textarea
                id="adetail"
                rows={3}
                value={actionDetail}
                onChange={(e) => setActionDetail(e.target.value)}
                placeholder="Ví dụ: Đã gửi khoảng ước tính cho chủ nhà qua Zalo và xin giảm 80 triệu"
                className="w-full p-3 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] text-base sm:text-sm text-[#11181C] placeholder:text-[#9AA5B1]"
              />
            </div>

            {actionErr ? (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {actionErr}
              </p>
            ) : null}

            <button
              type="button"
              disabled={!action}
              onClick={submitAction}
              className="w-full min-h-[44px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Ghi nhận
            </button>
          </div>
        </DrawerModal>
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#11181C] text-white text-sm shadow-lg max-w-[90vw] text-center"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
