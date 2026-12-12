import type { EstimateResult } from "./estimate";
import { formatTrieu } from "./estimate";

export type QuoteUnit = "dong" | "trieu";
export type QuoteBand = "below" | "inside" | "above" | "far_above";

export type QuoteCompareInput = {
  raw: string;
  unit: QuoteUnit;
  rangeP25Vnd: number;
  rangeP75Vnd: number;
  lines: EstimateResult["lines"];
};

export type QuoteCompareResult = {
  quoteVnd: number;
  midVnd: number;
  gapVnd: number;
  pctOfMid: number;
  band: QuoteBand;
  markerPct: number;
  p25MarkerPct: number;
  p75MarkerPct: number;
  error: string | null;
  warning: string | null;
  drivers: { label: string; p25: number; p75: number }[];
  questions: string[];
  suggestion: string;
  summary: string;
};

const MIN_QUOTE_VND = 1_000_000;
const FAR_ABOVE_RATIO = 1.75;

export function digitsOnly(raw: string): string {
  return String(raw).replace(/[^\d]/g, "");
}

export function sanitizeQuoteInput(raw: string, unit: QuoteUnit): string {
  if (unit === "dong") return digitsOnly(raw);
  const cleaned = String(raw).replace(/[^\d.,]/g, "");
  // Keep at most one decimal separator (comma or dot) when typing triệu
  const match = cleaned.match(/^(\d+)([.,](\d{0,2})?)?/);
  return match ? match[0] : "";
}

export function parseQuoteToVnd(raw: string, unit: QuoteUnit): number | null {
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  if (unit === "trieu") {
    // Support both integer ("120"), Vietnamese decimal ("6,5" / "6.5"), and thousand-grouped ("1.200")
    const decimalMatch = trimmed.match(/^(\d+)[.,](\d{1,2})$/);
    if (decimalMatch) {
      const n = Number(`${decimalMatch[1]}.${decimalMatch[2]}`);
      if (!Number.isFinite(n) || n <= 0) return null;
      return Math.round(n * 1_000_000);
    }
    const digits = digitsOnly(trimmed);
    if (!digits) return null;
    const n = Number(digits);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 1_000_000);
  }

  const digits = digitsOnly(trimmed);
  if (!digits) return null;
  const n = Number(digits);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

export function formatDong(vnd: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(vnd));
}

export function formatInputDisplay(rawInput: string, unit: QuoteUnit = "dong"): string {
  if (!rawInput) return "";
  if (unit === "trieu" && /[.,]/.test(rawInput)) {
    return rawInput;
  }
  const digits = digitsOnly(rawInput);
  if (!digits) return "";
  const n = Number(digits);
  if (!Number.isFinite(n)) return rawInput;
  return new Intl.NumberFormat("vi-VN").format(n);
}

function clamp01(n: number): number {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export function compareQuote(input: QuoteCompareInput): QuoteCompareResult {
  const quoteVnd = parseQuoteToVnd(input.raw, input.unit);
  const midVnd = (input.rangeP25Vnd + input.rangeP75Vnd) / 2;
  const empty: QuoteCompareResult = {
    quoteVnd: 0,
    midVnd,
    gapVnd: 0,
    pctOfMid: 0,
    band: "inside",
    markerPct: 50,
    p25MarkerPct: 25,
    p75MarkerPct: 75,
    error: null,
    warning: null,
    drivers: [],
    questions: [],
    suggestion: "",
    summary: "",
  };

  if (quoteVnd === null) {
    return { ...empty, error: "Nhập tổng báo giá thợ (số lớn hơn 0)." };
  }

  if (quoteVnd < MIN_QUOTE_VND) {
    return {
      ...empty,
      quoteVnd,
      error:
        input.unit === "dong"
          ? "Số này dưới 1 triệu đồng — kiểm tra lại đơn vị (đồng hay triệu)."
          : "Số triệu quá nhỏ. Ví dụ sửa nhà thường từ vài triệu trở lên.",
    };
  }

  const maxSane = Math.max(input.rangeP75Vnd * 12, 2_000_000_000);
  if (quoteVnd > maxSane) {
    return {
      ...empty,
      quoteVnd,
      error: `Số quá lớn so với khoảng ước (~${formatTrieu(input.rangeP25Vnd)}–${formatTrieu(input.rangeP75Vnd)} triệu). Kiểm tra lại đơn vị đồng/triệu.`,
    };
  }

  let warning: string | null = null;
  if (quoteVnd > input.rangeP75Vnd * 5) {
    warning =
      "Báo giá cao gấp nhiều lần khoảng checklist. Thường do đơn vị nhập sai hoặc báo giá gồm hạng mục ngoài checklist (xây mới, nội thất…).";
  } else if (
    input.unit === "dong" &&
    quoteVnd < input.rangeP25Vnd / 20 &&
    quoteVnd >= MIN_QUOTE_VND
  ) {
    warning =
      "Số khá thấp so với khoảng ước — có thể bạn đang nhập triệu nhưng chọn đơn vị đồng.";
  }

  const gapVnd = quoteVnd - midVnd;
  const pctOfMid = midVnd > 0 ? Math.round((gapVnd / midVnd) * 100) : 0;
  let band: QuoteBand = "inside";
  if (quoteVnd < input.rangeP25Vnd) band = "below";
  else if (quoteVnd > input.rangeP75Vnd * FAR_ABOVE_RATIO) band = "far_above";
  else if (quoteVnd > input.rangeP75Vnd) band = "above";

  const lo = Math.min(input.rangeP25Vnd, quoteVnd);
  const hi = Math.max(input.rangeP75Vnd, quoteVnd);
  const pad = (hi - lo) * 0.15 || input.rangeP75Vnd * 0.1;
  const scaleLo = Math.max(0, lo - pad);
  const scaleHi = hi + pad;
  const span = scaleHi - scaleLo || 1;
  const markerPct = clamp01((quoteVnd - scaleLo) / span) * 100;
  const p25MarkerPct = clamp01((input.rangeP25Vnd - scaleLo) / span) * 100;
  const p75MarkerPct = clamp01((input.rangeP75Vnd - scaleLo) / span) * 100;

  const drivers = [...input.lines]
    .sort((a, b) => b.p75 - a.p75)
    .slice(0, 3)
    .map((l) => ({ label: l.label, p25: l.p25, p75: l.p75 }));

  const questions = [
    "Báo giá đã gồm phá dỡ, xà bần, chống thấm chưa?",
    "Vật tư loại gì (trung bình / cao cấp) và có bảo hành không?",
    "Những hạng mục nào ngoài checklist (nội thất, xây thêm, điện nước mới toàn bộ)?",
    "Phát sinh thường gặp được tính thế nào?",
  ];

  let suggestion: string;
  switch (band) {
    case "below":
      suggestion =
        "Số thợ thấp hơn khoảng checklist — hỏi rõ phạm vi đã gồm gì trước khi chốt, tránh thiếu hạng mục.";
      break;
    case "inside":
      suggestion =
        "Nằm trong khoảng tham khảo từ checklist. Có thể thương lượng nhẹ phần vật tư / phát sinh; không kết luận thợ 'đắt' hay 'rẻ' chỉ vì một số.";
      break;
    case "above":
      suggestion =
        "Cao hơn khoảng checklist. Nên đối chiếu từng nhóm lớn (thấm, điện nước, hoàn thiện) và hỏi phần nào nằm ngoài ước tính.";
      break;
    case "far_above":
      suggestion =
        "Cao hơn rõ so với khoảng checklist. Nên xin báo giá chi tiết theo hạng mục, hoặc thuê khảo sát độc lập trước khi cọc — checklist thường chưa gồm nội thất hay xây mới.";
      break;
    default: {
      const _n: never = band;
      suggestion = _n;
    }
  }

  const bandLabel =
    band === "below"
      ? "Thấp hơn khoảng ước"
      : band === "inside"
        ? "Nằm trong khoảng ước"
        : band === "above"
          ? "Cao hơn khoảng ước"
          : "Cao hơn nhiều so với khoảng ước";

  const summary = [
    `So sánh báo giá thợ: ${formatDong(quoteVnd)} đ`,
    `Khoảng checklist: ${formatTrieu(input.rangeP25Vnd)}–${formatTrieu(input.rangeP75Vnd)} triệu đ`,
    `Kết luận: ${bandLabel} (lệch mức giữa ${pctOfMid > 0 ? "+" : ""}${pctOfMid}%, chênh ${formatDong(gapVnd)} đ).`,
    `Nhóm dễ giải thích chênh: ${drivers.map((d) => `${d.label} (~${formatTrieu(d.p25)}–${formatTrieu(d.p75)} tr)`).join("; ") || "—"}`,
    `Câu hỏi gợi ý: ${questions.slice(0, 2).join(" ")}`,
    "Lưu ý: khoảng checklist không phải báo giá thi công.",
  ].join("\n");

  return {
    quoteVnd,
    midVnd,
    gapVnd,
    pctOfMid,
    band,
    markerPct,
    p25MarkerPct,
    p75MarkerPct,
    error: null,
    warning,
    drivers,
    questions,
    suggestion,
    summary,
  };
}
