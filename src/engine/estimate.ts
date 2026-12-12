import {
  CITATION,
  ITEMS,
  MAINTENANCE_BUFFER_FACTOR,
  SEVERITY_FACTOR,
  WC_M2,
  type City,
  type ItemGroup,
  type ItemId,
  type Severity,
} from "../data/catalog";
import { accessCoeff, cityLabel, districtLabel } from "../data/locations";
import { parseArea, parseFloor, parseWc, parseYear, type Answers } from "./formRules";

const CAP_RATIO = 2.5;

export type LineRange = { id: ItemId; group: ItemGroup; label: string; p25: number; p75: number };

export type Confidence = "low" | "medium" | "high";

export type LocationEffect = {
  rateCityLabel: string;
  accessLabel: string;
  accessFactor: number;
  notes: string[];
};

export type EstimateResult = {
  p25Vnd: number;
  p75Vnd: number;
  ratioBeforeCap: number;
  capped: boolean;
  citationUrl: string;
  confidence: Confidence;
  flags: { structural: boolean; uncertain: boolean; legal: boolean };
  lines: LineRange[];
  groupTotals: { group: ItemGroup; p25: number; p75: number }[];
  usedMaintenanceBuffer: boolean;
  proInspectIds: ItemId[];
  location: LocationEffect;
};

function yearCoeff(year: number | "empty"): number {
  if (year === "empty") return 1;
  if (year < 1980) return 1.12;
  if (year <= 1999) return 1.06;
  if (year <= 2015) return 1.02;
  return 1;
}

function floorCoeff(answers: Answers, itemId: ItemId): number {
  const floor = parseFloor(answers.floorCount) ?? 1;
  if (answers.houseType === "apartment" && floor >= 8) {
    if (["9", "13", "14", "17", "18", "19", "20", "21"].includes(itemId)) return 1.04;
  }
  return 1;
}

function qtyFor(itemId: ItemId, answers: Answers): number {
  const item = ITEMS.find((row) => row.id === itemId);
  if (!item) return 0;
  const area = parseArea(answers.areaM2) ?? 0;
  const wc = parseWc(answers.wcCount) ?? 1;
  switch (item.qty) {
    case "area":
      return area;
    case "wc":
      return wc * WC_M2;
    case "none":
      return 0;
    default: {
      const _never: never = item.qty;
      return _never;
    }
  }
}

function moneySeverity(sev: Severity | undefined): "none" | "light" | "heavy" | "skip" | null {
  if (sev === "none" || sev === "light" || sev === "heavy" || sev === "skip") return sev;
  return null;
}

function accessLabel(answers: Answers): string {
  switch (answers.access) {
    case "easy":
      return "Dễ tiếp cận";
    case "alley":
      return "Hẻm hẹp / khó xe (ước tăng khoảng 10%)";
    case "restricted":
      return "Hạn chế giờ xe / nội quy (ước tăng khoảng 6%)";
    case "unknown":
      return "Chưa rõ điều kiện tiếp cận";
    case "":
      return "Chưa chọn";
    default: {
      const _n: never = answers.access;
      return _n;
    }
  }
}

export function estimate(answers: Answers): EstimateResult {
  const rateCity = (answers.city === "hn" || answers.city === "hcm" ? answers.city : "hcm") as City;
  const aCoeff = accessCoeff(answers.access);
  const y = parseYear(answers.yearBuilt) ?? "empty";
  const lines: LineRange[] = [];
  let skipCount = 0;
  let answered = 0;
  const proInspectIds: ItemId[] = [];
  let structural = false;

  for (const item of ITEMS) {
    if (answers.houseType === "apartment" && item.hideIfApartment) continue;
    const sev = answers.severityByItemId[item.id];
    if (sev === "na" || sev === undefined) continue;
    if (sev === "none" || sev === "light" || sev === "heavy" || sev === "skip") answered += 1;
    if (sev === "skip") skipCount += 1;
    if (sev === "heavy" && item.structuralFlag) {
      structural = true;
      proInspectIds.push(item.id);
    }
    if (sev === "heavy" && (item.group === "structure_leak" || item.group === "wet")) {
      if (!proInspectIds.includes(item.id)) proInspectIds.push(item.id);
    }
    const ms = moneySeverity(sev);
    if (!ms || ms === "none" || ms === "skip") continue;
    if (!item.money) continue;
    const factor = SEVERITY_FACTOR[ms];
    const qty = qtyFor(item.id, answers);
    const rate = item.rates[rateCity];
    const light = yearCoeff(y) * aCoeff * floorCoeff(answers, item.id);
    let p25 = qty * rate.p25 * factor * light;
    let p75 = qty * rate.p75 * factor * light;
    if (structural && item.structuralFlag && ms === "heavy") {
      p75 *= 1.35;
    }
    lines.push({ id: item.id, group: item.group, label: item.label, p25, p75 });
  }

  let usedMaintenanceBuffer = false;
  if (lines.length === 0) {
    const area = parseArea(answers.areaM2) ?? 0;
    const paint = ITEMS.find((i) => i.id === "17")!;
    const rate = paint.rates[rateCity];
    const p25 = area * rate.p25 * MAINTENANCE_BUFFER_FACTOR * aCoeff;
    const p75 = area * rate.p75 * MAINTENANCE_BUFFER_FACTOR * aCoeff;
    lines.push({
      id: "17",
      group: "finish",
      label: "Đệm bảo trì nhỏ (không thấy hạng mục lớn)",
      p25,
      p75,
    });
    usedMaintenanceBuffer = true;
  }

  const mid = lines.reduce((s, l) => s + (l.p25 + l.p75) / 2, 0);
  const halfRms = Math.sqrt(
    lines.reduce((s, l) => {
      const half = (l.p75 - l.p25) / 2;
      return s + half * half;
    }, 0),
  );
  let p25 = mid - halfRms;
  let p75 = mid + halfRms;
  if (p25 < 0) p25 = 0;

  const ratioBeforeCap = p25 > 0 ? p75 / p25 : 0;
  let capped = false;
  if (p25 > 0 && p75 / p25 > CAP_RATIO) {
    p75 = p25 * CAP_RATIO;
    capped = true;
  }

  const groupMap = new Map<ItemGroup, { p25: number; p75: number }>();
  for (const line of lines) {
    const cur = groupMap.get(line.group) ?? { p25: 0, p75: 0 };
    cur.p25 += line.p25;
    cur.p75 += line.p75;
    groupMap.set(line.group, cur);
  }
  const groupTotals = [...groupMap.entries()].map(([group, v]) => ({ group, ...v }));

  const visibleCount = ITEMS.filter((i) => {
    if (answers.houseType === "apartment" && i.hideIfApartment) return false;
    return true;
  }).length;
  const pct = visibleCount === 0 ? 0 : Math.round((answered / visibleCount) * 100);

  let confidence: Confidence = "medium";
  if (pct < 80 || skipCount >= 3 || structural || answers.access === "unknown") {
    confidence = "low";
  } else if (pct >= 95 && skipCount === 0 && !structural) {
    confidence = "high";
  }

  const notes: string[] = [];
  const dLabel = districtLabel(answers.city, answers.districtId);
  if (dLabel) {
    notes.push(
      `Khu vực bạn chọn: ${dLabel}. Ước tính không đổi giá theo từng quận — chủ yếu theo thành phố và điều kiện vào nhà.`,
    );
  }
  if (aCoeff !== 1) {
    notes.push(
      `Đã điều chỉnh nhẹ theo điều kiện tiếp cận bạn chọn (×${aCoeff.toLocaleString("vi-VN")}).`,
    );
  }

  return {
    p25Vnd: Math.round(p25),
    p75Vnd: Math.round(p75),
    ratioBeforeCap,
    capped,
    citationUrl: CITATION[rateCity],
    confidence,
    flags: {
      structural,
      uncertain: skipCount > 0 || pct < 100 || answers.access === "unknown",
      legal: true,
    },
    lines,
    groupTotals,
    usedMaintenanceBuffer,
    proInspectIds,
    location: {
      rateCityLabel: cityLabel(rateCity),
      accessLabel: accessLabel(answers),
      accessFactor: aCoeff,
      notes,
    },
  };
}

export function formatTrieu(vnd: number): string {
  const tr = vnd / 1_000_000;
  if (tr < 10) {
    return tr.toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
      minimumFractionDigits: 0,
    });
  }
  return Math.round(tr).toLocaleString("vi-VN");
}
