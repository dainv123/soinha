import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { DrawerModal } from "./DrawerModal";
import { formatTrieu, type EstimateResult } from "../engine/estimate";
import {
  compareQuote,
  formatDong,
  formatInputDisplay,
  parseQuoteToVnd,
  sanitizeQuoteInput,
  type QuoteBand,
  type QuoteUnit,
} from "../engine/quoteCompare";
import { track } from "../analytics/track";

const BAND_META: Record<
  QuoteBand,
  { label: string; toneClass: string; markerClass: string }
> = {
  below: {
    label: "Thấp hơn khoảng ước",
    toneClass: "text-[#0E4D45]",
    markerClass: "bg-[#0E4D45]",
  },
  inside: {
    label: "Nằm trong khoảng ước",
    toneClass: "text-[#0E4D45]",
    markerClass: "bg-[#0E4D45]",
  },
  above: {
    label: "Cao hơn khoảng ước",
    toneClass: "text-[#B45309]",
    markerClass: "bg-[#B45309]",
  },
  far_above: {
    label: "Cao hơn nhiều so với khoảng ước",
    toneClass: "text-[#B91C1C]",
    markerClass: "bg-[#B91C1C]",
  },
};

type LineQuote = { id: string; amount: string };

export function QuoteCompareModal({
  result,
  onClose,
  onToast,
}: {
  result: EstimateResult;
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const [unit, setUnit] = useState<QuoteUnit>("trieu");
  const [rawDigits, setRawDigits] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showLineInputs, setShowLineInputs] = useState(false);
  const [lineQuotes, setLineQuotes] = useState<LineQuote[]>([]);

  const topLines = [...result.lines].sort((a, b) => b.p75 - a.p75).slice(0, 4);
  const displayValue = formatInputDisplay(rawDigits, unit);
  const previewVnd = parseQuoteToVnd(rawDigits, unit);

  const comparison = submitted
    ? compareQuote({
        raw: rawDigits,
        unit,
        rangeP25Vnd: result.p25Vnd,
        rangeP75Vnd: result.p75Vnd,
        lines: result.lines,
      })
    : null;

  function onRawChange(val: string) {
    setRawDigits(sanitizeQuoteInput(val, unit));
    setSubmitted(false);
    setCopied(false);
  }

  function onCompare() {
    setSubmitted(true);
    setCopied(false);
    const res = compareQuote({
      raw: rawDigits,
      unit,
      rangeP25Vnd: result.p25Vnd,
      rangeP75Vnd: result.p75Vnd,
      lines: result.lines,
    });
    if (!res.error) {
      track("contractor_quote_entered", {
        unit,
        band: res.band,
        pctOfMid: res.pctOfMid,
      });
    }
  }

  function ensureLineRows() {
    if (lineQuotes.length === 0) {
      setLineQuotes(topLines.map((l) => ({ id: l.id, amount: "" })));
    }
  }

  async function copySummary() {
    if (!comparison || comparison.error) return;
    const extra =
      lineQuotes.some((l) => parseQuoteToVnd(l.amount, unit) !== null)
        ? "\nChi tiết nhập thêm:\n" +
          lineQuotes
            .map((l) => ({ line: l, v: parseQuoteToVnd(l.amount, unit) }))
            .filter((x): x is { line: LineQuote; v: number } => x.v !== null)
            .map(({ line: l, v }) => {
              const label = topLines.find((t) => t.id === l.id)?.label ?? l.id;
              return `- ${label}: ${formatDong(v)} đ`;
            })
            .join("\n")
        : "";
    const text = comparison.summary + (note ? `\nGhi chú: ${note}` : "") + extra;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast("Đã sao chép tóm tắt so sánh báo giá");
    } catch {
      onToast("Không sao chép được tự động — hãy chọn trong ô tóm tắt");
    }
  }

  return (
    <DrawerModal
      title="So với báo giá thợ"
      subtitle={`Khoảng checklist hiện tại: ${formatTrieu(result.p25Vnd)} – ${formatTrieu(result.p75Vnd)} triệu đồng`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="quote" className="text-sm font-semibold text-[#11181C]">
              Tổng báo giá thợ
            </label>
            <div
              role="group"
              aria-label="Đơn vị nhập"
              className="inline-flex p-0.5 rounded-lg bg-[#F1F4F6] border border-[#E2E6EA]"
            >
              {(
                [
                  ["trieu", "Triệu đ"],
                  ["dong", "Đồng"],
                ] as const
              ).map(([u, label]) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => {
                    setUnit(u);
                    setRawDigits((prev) => sanitizeQuoteInput(prev, u));
                    setSubmitted(false);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    unit === u
                      ? "bg-white text-[#11181C] shadow-xs"
                      : "text-[#4A5560] hover:text-[#11181C]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <input
            id="quote"
            inputMode={unit === "trieu" ? "decimal" : "numeric"}
            value={displayValue}
            onChange={(e) => onRawChange(e.target.value)}
            placeholder={unit === "trieu" ? "Ví dụ: 120 hoặc 6,5" : "Ví dụ: 120.000.000"}
            aria-describedby="quote-hint"
            className="w-full h-12 sm:h-11 px-3.5 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] bg-white text-base font-mono tabular-nums text-[#11181C] placeholder:font-sans placeholder:text-[#9AA5B1]"
          />
          <p id="quote-hint" className="mt-1.5 text-xs text-[#687582]">
            {previewVnd && Number.isFinite(previewVnd) && previewVnd > 0
              ? `Đang hiểu là ${formatDong(previewVnd)} đồng`
              : unit === "trieu"
                ? "Nhập số triệu (ví dụ 120 hoặc 6,5 triệu)."
                : "Nhập số đồng; có thể gõ có hoặc không dấu chấm ngăn cách."}
          </p>
        </div>

        <div>
          <label htmlFor="qnote" className="block text-sm font-semibold text-[#11181C] mb-1.5">
            Ghi chú báo giá <span className="font-normal text-[#687582]">(tuỳ chọn)</span>
          </label>
          <input
            id="qnote"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Đội thợ anh Hùng báo trọn gói chưa gồm tủ bếp"
            className="w-full h-12 sm:h-10 px-3.5 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] bg-white text-base sm:text-sm text-[#11181C] placeholder:text-[#9AA5B1]"
          />
        </div>

        <button
          type="button"
          disabled={!previewVnd || previewVnd <= 0}
          onClick={onCompare}
          className="w-full min-h-[44px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer"
        >
          So sánh với khoảng ước tính
        </button>

        {comparison?.error ? (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {comparison.error}
          </p>
        ) : null}
      </div>

      {comparison && !comparison.error ? (
        <div className="pt-5 border-t border-[#E2E6EA] space-y-5">
          {comparison.warning ? (
            <div
              role="status"
              className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] leading-relaxed"
            >
              {comparison.warning}
            </div>
          ) : null}

          {/* Visual Range Gauge */}
          <div className="rounded-xl border border-[#E2E6EA] bg-[#F7F8F9] p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={`text-sm font-semibold ${BAND_META[comparison.band].toneClass}`}>
                {BAND_META[comparison.band].label}
              </p>
              <span className="font-mono text-xs text-[#4A5560] tabular-nums">
                Lệch mức giữa {comparison.pctOfMid > 0 ? "+" : ""}
                {comparison.pctOfMid}%
              </span>
            </div>

            <p className="text-xs text-[#4A5560] font-mono tabular-nums">
              Báo giá: {formatDong(comparison.quoteVnd)} đ · Chênh{" "}
              {comparison.gapVnd > 0 ? "+" : ""}
              {formatDong(comparison.gapVnd)} đ
            </p>

            <div className="pt-2 pb-1">
              <div
                className="relative h-2.5 rounded-full bg-[#E2E6EA]"
                role="img"
                aria-label={`Thanh khoảng: thấp ${formatTrieu(result.p25Vnd)} triệu, cao ${formatTrieu(result.p75Vnd)} triệu, báo giá tại ${formatDong(comparison.quoteVnd)} đồng`}
              >
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-[#0E4D45]/30 border border-[#0E4D45]"
                  style={{
                    left: `${comparison.p25MarkerPct}%`,
                    width: `${Math.max(3, comparison.p75MarkerPct - comparison.p25MarkerPct)}%`,
                  }}
                />
                <div
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white shadow-sm ${BAND_META[comparison.band].markerClass}`}
                  style={{ left: `${comparison.markerPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#687582] tabular-nums">
                <span>Thấp {formatTrieu(result.p25Vnd)} tr</span>
                <span>Cao {formatTrieu(result.p75Vnd)} tr</span>
              </div>
            </div>
          </div>

          {/* Suggestion */}
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#11181C]">Nhận định (bạn tự quyết)</h3>
            <p className="text-sm text-[#4A5560] leading-relaxed">{comparison.suggestion}</p>
          </div>

          {/* Top Drivers */}
          {comparison.drivers.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#11181C]">
                Hạng mục dễ giải thích mức chênh
              </h3>
              <ul className="divide-y divide-[#E2E6EA] border border-[#E2E6EA] rounded-lg bg-white">
                {comparison.drivers.map((d) => (
                  <li
                    key={d.label}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <span className="text-[#11181C]">{d.label}</span>
                    <span className="font-mono text-[#4A5560] whitespace-nowrap tabular-nums">
                      {formatTrieu(d.p25)}–{formatTrieu(d.p75)} tr
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Questions for contractor */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#11181C]">Nên hỏi lại thợ trước khi chốt</h3>
            <ul className="space-y-1.5 text-sm text-[#4A5560] list-disc pl-5">
              {comparison.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>

          {/* Optional Line-by-line quote inputs */}
          <div className="pt-2 border-t border-[#E2E6EA]">
            <button
              type="button"
              aria-expanded={showLineInputs}
              onClick={() => {
                if (!showLineInputs) ensureLineRows();
                setShowLineInputs((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D45] hover:text-[#0A3A34] cursor-pointer"
            >
              <span>Nhập thêm báo giá từng hạng mục lớn (tuỳ chọn)</span>
              {showLineInputs ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showLineInputs ? (
              <div className="mt-3 space-y-3 bg-[#F7F8F9] p-3.5 rounded-lg border border-[#E2E6EA]">
                <p className="text-xs text-[#687582]">
                  Dùng cùng đơn vị đang chọn ({unit === "trieu" ? "Triệu" : "Đồng"}). Sẽ được ghép vào đoạn tóm tắt sao chép.
                </p>
                {topLines.map((line) => {
                  const row = lineQuotes.find((l) => l.id === line.id);
                  return (
                    <div key={line.id} className="space-y-1">
                      <label htmlFor={`lq-${line.id}`} className="block text-xs font-medium text-[#11181C]">
                        {line.label}{" "}
                        <span className="font-mono text-[#687582] tabular-nums">
                          (~{formatTrieu(line.p25)}–{formatTrieu(line.p75)} tr)
                        </span>
                      </label>
                      <input
                        id={`lq-${line.id}`}
                        inputMode={unit === "trieu" ? "decimal" : "numeric"}
                        value={row ? formatInputDisplay(row.amount, unit) : ""}
                        onChange={(e) => {
                          const amount = sanitizeQuoteInput(e.target.value, unit);
                          setLineQuotes((prev) => {
                            const base =
                              prev.length > 0
                                ? prev
                                : topLines.map((t) => ({ id: t.id, amount: "" }));
                            return base.map((l) => (l.id === line.id ? { ...l, amount } : l));
                          });
                        }}
                        placeholder={unit === "trieu" ? "Số triệu" : "Số đồng"}
                        className="w-full h-11 sm:h-9 px-3 rounded-md border border-[#CBD2D9] bg-white text-base sm:text-sm font-mono tabular-nums"
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Copyable Summary */}
          <div className="space-y-2 pt-2 border-t border-[#E2E6EA]">
            <label htmlFor="quote-summary" className="block text-xs font-semibold text-[#11181C]">
              Tóm tắt gửi môi giới / thợ
            </label>
            <textarea
              id="quote-summary"
              readOnly
              rows={5}
              value={comparison.summary + (note ? `\nGhi chú: ${note}` : "")}
              onFocus={(e) => e.target.select()}
              className="w-full p-3 rounded-lg border border-[#E2E6EA] bg-[#F7F8F9] text-xs font-mono text-[#11181C] leading-relaxed"
            />
            <button
              type="button"
              onClick={copySummary}
              className="w-full min-h-[44px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Đã sao chép tóm tắt" : "Sao chép tóm tắt"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </DrawerModal>
  );
}
