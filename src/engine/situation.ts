import { ITEMS, type ItemGroup, type ItemId, type ResultLineId } from "../data/catalog";
import type { Answers } from "./formRules";
import type { EstimateResult, LineRange } from "./estimate";
import { formatTrieu } from "./estimate";

const GROUP_URGENCY: Record<
  Answers["purpose"] | "default",
  Partial<Record<ItemGroup, number>>
> = {
  live: { structure_leak: 40, electric_water: 30, wet: 20, finish: 10, site_overhead: 5 },
  rent: { wet: 35, electric_water: 30, structure_leak: 25, finish: 20, site_overhead: 5 },
  resell: { structure_leak: 35, finish: 30, wet: 20, electric_water: 15, site_overhead: 5 },
  "": { structure_leak: 35, electric_water: 25, wet: 25, finish: 15, site_overhead: 5 },
  default: { structure_leak: 35, electric_water: 25, wet: 25, finish: 15, site_overhead: 5 },
};

export function urgencyScore(itemId: ResultLineId, answers: Answers): number {
  const item = ITEMS.find((i) => i.id === itemId);
  if (!item) return 5;
  const map = GROUP_URGENCY[answers.purpose] ?? GROUP_URGENCY.default;
  let score = map[item.group] ?? 10;
  const sev = answers.severityByItemId[item.id as ItemId];
  if (sev === "heavy") score += 50;
  else if (sev === "light") score += 20;
  if (answers.timeline === "asap") score += 15;
  if (item.structuralFlag && sev === "heavy") score += 25;
  return score;
}

export function splitBeforeMoveIn(
  result: EstimateResult,
  answers: Answers,
): { before: LineRange[]; defer: LineRange[] } {
  const asap = answers.timeline === "asap" || answers.purpose === "live";
  const before: LineRange[] = [];
  const defer: LineRange[] = [];

  for (const line of result.lines) {
    // Keep site overhead (demolition/contingency) in breakdown, not duplicated as a separate move-in task
    if (line.group === "site_overhead") continue;
    const item = ITEMS.find((i) => i.id === line.id);
    const sev = item ? answers.severityByItemId[item.id] : undefined;
    const heavy = sev === "heavy";
    const structure =
      item?.group === "structure_leak" || item?.group === "electric_water" || item?.group === "wet";
    if (heavy || (asap && structure) || item?.structuralFlag) before.push(line);
    else defer.push(line);
  }

  before.sort((a, b) => urgencyScore(b.id, answers) - urgencyScore(a.id, answers));
  defer.sort((a, b) => urgencyScore(b.id, answers) - urgencyScore(a.id, answers));
  return { before, defer };
}

export function situationSuggestion(result: EstimateResult, answers: Answers): string {
  const mid = (result.p25Vnd + result.p75Vnd) / 2;
  const midTr = formatTrieu(mid);
  const range = `${formatTrieu(result.p25Vnd)}–${formatTrieu(result.p75Vnd)} triệu`;
  if (answers.dealStage === "deposited") {
    return `Bạn đã đặt cọc — ưu tiên khảo sát thợ cho hạng mục nặng trước khi chi thêm. Khoảng checklist ~${range} chỉ là mốc tham khảo.`;
  }
  if (answers.budgetBand === "tight") {
    return `Ngân sách còn lại eo hẹp so với khoảng ~${range} (mức giữa ~${midTr} tr). Nên thương lượng giảm giá nhà hoặc hoãn cọc đến khi có báo giá khảo sát — đừng ép sửa hết ngay.`;
  }
  if (answers.dealStage === "negotiating" && answers.budgetBand === "ok") {
    return `Còn thương lượng được và khoảng ~${range} nằm trong tầm “vừa đủ”. Có thể dùng số này nói chuyện mềm với chủ/MG; vẫn nên thuê khảo sát trước khi cọc.`;
  }
  if (answers.budgetBand === "flex") {
    return `Ngân sách linh hoạt hơn khoảng ~${range}. Vẫn ưu tiên xử lý thấm/điện/nước trước hoàn thiện thẩm mỹ nếu bạn sắp dọn vào.`;
  }
  if (answers.purpose === "resell") {
    return `Mục đích bán lại — tập trung hạng mục nhìn thấy / đàm phán được (thấm, điện nước, hoàn thiện lộ). Khoảng ~${range} là mốc thương lượng, không phải cam kết thi công.`;
  }
  return `Dùng khoảng ~${range} để hỏi thợ khảo sát hoặc thương lượng. Nếu sắp cọc, ưu tiên hạng mục nặng / kết cấu trước.`;
}

export function hasSituation(answers: Answers): boolean {
  return !!(answers.purpose || answers.budgetBand || answers.timeline || answers.dealStage);
}
