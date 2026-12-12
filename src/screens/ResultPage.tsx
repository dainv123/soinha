import { useEffect, useMemo, useState } from "react";
import {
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
} from "lucide-react";
import { GROUP_LABEL, type ItemGroup } from "../data/catalog";
import { AiConsultCard } from "../components/AiConsultCard";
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

  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [actionOpen, setActionOpen] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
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

  const activeScript = prompt.includes("Thương lượng")
    ? `Phần sửa chữa hiện trạng ước khoảng ${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} triệu, em muốn thương lượng lại giá cho khớp hiện trạng căn nhà.`
    : prompt.includes("khảo sát")
      ? `Nhờ anh/chị khảo sát giúp hiện trạng căn này; em chấm sơ bộ khoảng ${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} triệu, muốn đối chiếu thực tế trước khi chốt.`
      : `Giữ mốc tham khảo ${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} triệu; chỉ đặt cọc khi đã đối chiếu sổ gốc và có báo giá khảo sát cụ thể.`;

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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 pb-16 space-y-5 lg:space-y-6">
      {/* Incomplete Warning */}
      {!complete ? (
        <div
          role="status"
          className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
        >
          Độ tin cậy còn thấp — còn {remaining} hạng mục chưa chọn. Nút sao chép link chia sẻ chỉ bật khi hoàn thành từ 80% checklist.
        </div>
      ) : null}

      {/* Dominant Focal Anchor: Executive Estimate Banner */}
      <section className="rounded-2xl bg-[#0E4D45] text-white p-6 sm:p-8 lg:p-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-xs sm:text-sm text-white/75 flex flex-wrap items-center gap-2">
              <span>Khoảng sửa chữa ước tính</span>
              <span aria-hidden="true">·</span>
              <span>{result.location.rateCityLabel}</span>
              {answers.areaM2 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{answers.areaM2} m²</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span>{houseLabel}</span>
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[3rem] font-semibold tracking-tight leading-tight tabular-nums">
              {formatTrieu(result.p25Vnd)} – {formatTrieu(result.p75Vnd)} triệu đồng
            </h1>

            {answers.note.trim() ? (
              <p className="text-sm font-medium text-white/90">
                {answers.note}
                {dLabel ? ` · ${dLabel}` : ""}
              </p>
            ) : dLabel ? (
              <p className="text-sm text-white/85">
                {dLabel} · {result.location.accessLabel}
              </p>
            ) : null}

            <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-2xl pt-2 border-t border-white/15">
              Khoảng tham khảo theo hiện trạng bạn chọn và đơn giá tại{" "}
              {result.location.rateCityLabel} — giá thực tế tùy đội thợ, vật tư và khảo sát hiện trường.
            </p>
          </div>

          {/* Primary + Secondary Actions directly inside Hero */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!complete}
              onClick={onCopy}
              className="w-full min-h-[46px] px-5 rounded-lg bg-white hover:bg-[#F1F4F6] disabled:bg-white/40 disabled:text-white/70 disabled:cursor-not-allowed text-[#0E4D45] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Đã sao chép link kết quả" : "Sao chép link kết quả"}</span>
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={exportingPng}
                onClick={() => void handleDownloadImage()}
                className="min-h-[42px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 disabled:opacity-60 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{exportingPng ? "Đang tạo…" : "Ảnh gửi Zalo"}</span>
              </button>

              <button
                type="button"
                onClick={() => setQuoteOpen(true)}
                className="min-h-[42px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>So báo giá</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="min-h-[42px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                {saved ? (
                  <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{saved ? "Đã lưu" : "Lưu căn"}</span>
              </button>

              <button
                type="button"
                onClick={onEdit}
                className="min-h-[42px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>Sửa lại</span>
              </button>
            </div>
          </div>
        </div>

        {fallbackUrl ? (
          <div className="mt-5 pt-4 border-t border-white/15">
            <label htmlFor="share-url" className="block text-xs text-white/80 mb-1.5">
              Sao chép thủ công đường dẫn kết quả:
            </label>
            <textarea
              id="share-url"
              readOnly
              rows={2}
              value={fallbackUrl}
              onFocus={(e) => e.target.select()}
              className="w-full rounded-lg bg-white/10 border border-white/20 p-2.5 text-xs font-mono text-white"
            />
          </div>
        ) : null}
      </section>

      {/* Inline Alert Strips (no extra boxed cards) */}
      {result.flags.structural || result.proInspectIds.length > 0 ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-3.5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#7F1D1D] leading-relaxed">
            <span className="font-semibold text-[#991B1B]">
              Cần thợ hoặc kỹ sư khảo sát trước khi đặt cọc:{" "}
            </span>
            Checklist có dấu hiệu nặng ở hạng mục kết cấu hoặc thấm/WC — chi phí thực tế có thể biến động mạnh nếu cần xử lý sâu.
          </div>
        </div>
      ) : null}

      {result.usedMaintenanceBuffer ? (
        <div className="rounded-xl border border-[#E2E6EA] bg-white px-5 py-3.5 text-sm text-[#4A5560]">
          Không thấy hạng mục hư hỏng lớn nào trên checklist — hệ thống đang hiển thị khoản đệm bảo trì nhỏ để bạn vẫn có mốc dự phòng tham khảo.
        </div>
      ) : null}

      {/* 4 Clean Consolidated Sections in Balanced 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: (1) Cost Breakdown & Scope  +  (2) AI Consultation */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Consolidated Cost Breakdown + Scope + Location Impact */}
          <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#11181C]">
                Chi tiết chi phí &amp; phạm vi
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

            {/* Integrated Included vs Excluded Scope */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#E2E6EA] text-xs">
              <div className="rounded-lg bg-[#F7F8F9] p-3.5 space-y-1">
                <p className="font-semibold text-[#0E4D45]">Đã gồm trong khoảng ước</p>
                <ul className="space-y-1 text-[#4A5560] list-disc pl-4">
                  <li>Nhân công &amp; vật tư phổ thông theo checklist</li>
                  <li>Phá dỡ liên quan &amp; vận chuyển xà bần cơ bản</li>
                  <li>Dự phòng phát sinh &amp; điều phối (12–18%)</li>
                </ul>
              </div>
              <div className="rounded-lg bg-[#F7F8F9] p-3.5 space-y-1">
                <p className="font-semibold text-[#11181C]">Chưa gồm</p>
                <ul className="space-y-1 text-[#4A5560] list-disc pl-4">
                  <li>Nội thất rời, tủ bếp đóng mới, vật tư cao cấp</li>
                  <li>Xây mới, cơi nới, giàn giáo cao tầng, xin phép</li>
                  <li>VAT (nếu thợ tách riêng) &amp; kiểm định độc lập</li>
                </ul>
              </div>
            </div>

            {/* Compact location & line-item methodology toggle */}
            <div className="pt-3 border-t border-[#E2E6EA] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  aria-expanded={whyOpen}
                  onClick={() => setWhyOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D45] hover:text-[#0A3A34] cursor-pointer"
                >
                  <span>Xem từng hạng mục &amp; cách tính</span>
                  {whyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {result.location.accessFactor !== 1 ? (
                  <span className="text-xs text-[#687582]">
                    Điều kiện tiếp cận: ×{result.location.accessFactor.toLocaleString("vi-VN")}
                  </span>
                ) : null}
              </div>

              {whyOpen ? (
                <div className="space-y-3 text-xs sm:text-sm text-[#4A5560]">
                  <p className="leading-relaxed">
                    Dùng đơn giá hiệu chỉnh từ {result.citations.length} bảng giá thợ công khai tại{" "}
                    {result.location.rateCityLabel}, quy đổi đúng đơn vị (tường sơn ×2,2 sàn, bộ cửa, bộ thiết bị WC, mái/nứt cục bộ)
                    {result.location.accessFactor !== 1
                      ? ` và hệ số tiếp cận ×${result.location.accessFactor.toLocaleString("vi-VN")}`
                      : ""}
                    .
                  </p>
                  {result.location.notes.length > 0 ? (
                    <p className="text-xs text-[#687582]">{result.location.notes[0]}</p>
                  ) : null}
                  <ul className="divide-y divide-[#E2E6EA] border border-[#E2E6EA] rounded-lg bg-[#F7F8F9]">
                    {result.lines.map((l) => (
                      <li
                        key={l.id}
                        className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[#11181C]">{l.label}</span>
                        <span className="font-mono text-[#4A5560] whitespace-nowrap tabular-nums">
                          {formatTrieu(l.p25)} – {formatTrieu(l.p75)} tr
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>

          {/* Card 2: AI Second-Opinion Advisor */}
          <AiConsultCard answers={answers} result={result} onToast={setToast} />
        </div>

        {/* Right Column: (3) Priority & Next Steps  +  (4) Verified Sources & Legal */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Card 3: Consolidated Priority Split + Situation Advice + Next-Step Scripts */}
          <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#11181C]">
              Ưu tiên &amp; bước tiếp theo
            </h2>

            {hasSituation(answers) ? (
              <div className="rounded-lg bg-[#EAF3F1]/70 border border-[#0E4D45]/15 px-3.5 py-3 text-xs sm:text-sm text-[#11181C] leading-relaxed">
                <span className="font-semibold text-[#0E4D45]">Theo hoàn cảnh của bạn: </span>
                {sitTip}
              </div>
            ) : null}

            {split.before.length > 0 || split.defer.length > 0 ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#0E4D45] mb-2">
                    Nên làm trước khi dọn vào
                  </h3>
                  {split.before.length === 0 ? (
                    <p className="text-xs sm:text-sm text-[#687582]">
                      Chưa có hạng mục nào cần xử lý gấp.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {split.before.map((l) => (
                        <li
                          key={l.id}
                          className="py-2 flex items-baseline justify-between gap-3 text-xs sm:text-sm"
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
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#687582] mb-2">
                      Có thể hoãn lại sau
                    </h3>
                    <ul className="divide-y divide-[#E2E6EA] border-t border-b border-[#E2E6EA]">
                      {split.defer.map((l) => (
                        <li
                          key={l.id}
                          className="py-2 flex items-baseline justify-between gap-3 text-xs sm:text-sm"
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

            {/* Compact Scripts & Decision Trigger */}
            <div className="pt-4 border-t border-[#E2E6EA] space-y-3">
              <p className="text-xs font-semibold text-[#11181C]">Mẫu câu gửi thợ / chủ nhà</p>
              <div className="grid grid-cols-2 gap-2">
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
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${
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
                <div className="rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-3.5 space-y-2.5">
                  <p className="text-xs sm:text-sm text-[#11181C] leading-relaxed">
                    “{activeScript}”
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActionOpen(true)}
                      className="text-xs font-medium text-[#687582] hover:text-[#11181C] underline underline-offset-2 cursor-pointer"
                    >
                      Ghi nhận tôi đã làm gì
                    </button>
                    <button
                      type="button"
                      onClick={copyScript}
                      className="min-h-[34px] px-3 rounded-md border border-[#CBD2D9] bg-white hover:bg-[#F1F4F6] text-xs font-medium text-[#11181C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {scriptCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#0E4D45]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{scriptCopied ? "Đã chép" : "Chép câu"}</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          {/* Card 4: Verified Reference Sources + Legal Reminder */}
          <section className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#11181C]">
                Nguồn đơn giá ({result.location.rateCityLabel}) &amp; lưu ý
              </h2>
              <p className="text-xs text-[#687582] leading-relaxed">
                Đối chiếu từ bảng giá công khai tại {result.location.rateCityLabel} — chỉ dùng tham khảo, không thay báo giá thi công.
              </p>
            </div>

            <ul className="divide-y divide-[#E2E6EA] border border-[#E2E6EA] rounded-lg bg-[#F7F8F9]">
              {result.citations.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#EAF3F1]/60 transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[#11181C] group-hover:text-[#0E4D45] truncate">
                        {src.name}
                      </p>
                      <p className="text-[11px] text-[#687582] truncate">{src.note}</p>
                    </div>
                    <ExternalLink
                      className="w-3.5 h-3.5 text-[#687582] group-hover:text-[#0E4D45] shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>

            <p className="pt-3 border-t border-[#E2E6EA] text-xs text-[#687582] leading-relaxed">
              <span className="font-semibold text-[#11181C]">Nhắc pháp lý: </span>
              Trước khi đặt cọc, tự đối chiếu sổ gốc, thông tin chủ sở hữu, tình trạng thế chấp và quy hoạch tại cơ quan/văn phòng công chứng — công cụ này không thay tư vấn pháp lý.
            </p>
          </section>
        </aside>
      </div>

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
                className="w-full p-3 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] text-sm text-[#11181C] placeholder:text-[#9AA5B1]"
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
