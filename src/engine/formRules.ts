import { GROUP_ORDER, ITEMS, type City, type HouseType, type ItemId, type Severity } from "../data/catalog";
import { isSupportedCity, type AccessKind } from "../data/locations";

export type Answers = {
  houseType: HouseType | "";
  city: City | "";
  districtId: string;
  access: AccessKind;
  areaM2: string;
  note: string;
  wcCount: string;
  floorCount: string;
  alleyUnder3m: boolean;
  yearBuilt: string;
  severityByItemId: Partial<Record<ItemId, Severity>>;
  purpose: "" | "live" | "rent" | "resell";
  budgetBand: "" | "tight" | "ok" | "flex" | "unknown";
  timeline: "" | "asap" | "months" | "flexible" | "unknown";
  dealStage: "" | "negotiating" | "deposited" | "undecided";
};

export const emptyAnswers = (): Answers => ({
  houseType: "",
  city: "",
  districtId: "",
  access: "",
  areaM2: "",
  note: "",
  wcCount: "1",
  floorCount: "1",
  alleyUnder3m: false,
  yearBuilt: "",
  severityByItemId: {},
  purpose: "",
  budgetBand: "",
  timeline: "",
  dealStage: "",
});

export function itemVisible(item: (typeof ITEMS)[number], houseType: HouseType | ""): boolean {
  if (!houseType) return !item.hideIfApartment;
  if (houseType === "apartment") return !item.hideIfApartment;
  return true;
}

export function visibleItems(houseType: HouseType | ""): typeof ITEMS {
  return ITEMS.filter((item) => itemVisible(item, houseType));
}

export function applyNaForHidden(answers: Answers): Answers {
  const next = { ...answers, severityByItemId: { ...answers.severityByItemId } };
  for (const item of ITEMS) {
    if (itemVisible(item, answers.houseType)) {
      if (next.severityByItemId[item.id] === "na") delete next.severityByItemId[item.id];
    } else {
      next.severityByItemId[item.id] = "na";
    }
  }
  return next;
}

export function onHouseTypeChange(answers: Answers, houseType: HouseType): Answers {
  return applyNaForHidden({
    ...answers,
    houseType,
    alleyUnder3m: houseType === "apartment" ? false : answers.access === "alley",
  });
}

export function withAccess(answers: Answers, access: AccessKind): Answers {
  return {
    ...answers,
    access,
    alleyUnder3m: answers.houseType === "townhouse" && access === "alley",
  };
}

export type FieldErrors = Partial<
  Record<"houseType" | "city" | "areaM2" | "districtId" | "access", string>
>;

const AREA_MAX = 500;

export function parseArea(raw: string): number | null {
  const n = Number(String(raw).replace(",", ".").trim());
  if (!Number.isFinite(n) || n <= 0 || n > AREA_MAX) return null;
  return n;
}

export function parseWc(raw: string): number | null {
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < 1 || n > 6) return null;
  return n;
}

export function parseFloor(raw: string): number | null {
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

export function parseYear(
  raw: string,
  referenceYear: number = new Date().getFullYear(),
): number | "empty" | null {
  const t = raw.trim();
  if (t === "") return "empty";
  const n = Number(t);
  if (!Number.isInteger(n) || n < 1950 || n > referenceYear) return null;
  return n;
}

export function metadataErrors(answers: Answers): FieldErrors {
  const errors: FieldErrors = {};
  if (!answers.houseType) errors.houseType = "Hãy chọn loại nhà đang xem.";
  if (!answers.city) errors.city = "Hãy chọn thành phố của căn nhà.";
  if (isSupportedCity(answers.city) && !answers.districtId) {
    errors.districtId = "Chọn quận / khu vực gần đúng.";
  }
  if (!answers.access) {
    errors.access = "Chọn điều kiện tiếp cận / vận chuyển.";
  }
  if (parseArea(answers.areaM2) === null) {
    errors.areaM2 =
      answers.areaM2.trim() === ""
        ? "Điền diện tích sử dụng ước tính (m²)."
        : "Diện tích cần lớn hơn 0 và không quá 500 m².";
  }
  return errors;
}

export function contextReady(answers: Answers): boolean {
  return Object.keys(metadataErrors(answers)).length === 0;
}

function isAnswered(sev: Severity | undefined): boolean {
  return sev === "none" || sev === "light" || sev === "heavy" || sev === "skip";
}

export function unansweredItemIds(answers: Answers): ItemId[] {
  return visibleItems(answers.houseType)
    .filter((item) => !isAnswered(answers.severityByItemId[item.id]))
    .map((item) => item.id);
}

export function remainingCount(answers: Answers): number {
  return unansweredItemIds(answers).length;
}

export function answeredPct(answers: Answers): number {
  const visible = visibleItems(answers.houseType);
  if (visible.length === 0) return 0;
  const done = visible.length - unansweredItemIds(answers).length;
  return Math.round((done / visible.length) * 100);
}

export function isCompleter(answers: Answers): boolean {
  if (!contextReady(answers)) return false;
  return answeredPct(answers) >= 80;
}

export function groupsFor(houseType: HouseType | "") {
  const visible = visibleItems(houseType);
  return GROUP_ORDER.map((g) => ({
    g,
    items: visible.filter((i) => i.group === g),
  })).filter((row) => row.items.length > 0);
}
