/** Unit rates from cited Hanoi & Ho Chi Minh City renovation tables. */
export type HouseType = "apartment" | "townhouse";

export type City = "hn" | "hcm";

/** User-facing severity. `skip` = Chưa rõ (counts as answered). Hidden items use engine `na`. */
export type Severity = "none" | "light" | "heavy" | "skip" | "na";

export type QtyKind = "area" | "wc" | "none";

export type ItemGroup = "structure_leak" | "electric_water" | "finish" | "wet";

export type ItemId =
  | "1"
  | "4"
  | "6"
  | "8"
  | "9"
  | "13"
  | "14"
  | "17"
  | "18"
  | "19"
  | "20"
  | "21";

export const CITATION = {
  hn: "https://www.xaydunghaiphat.com/bao-gia-sua-chua-nha-tron-goi-bang-gia-cai-tao-nha-moi-nhat-ha-noi-ne4805.html",
  hcm: "https://ngoinhahoanhao.vn/bao-gia-cai-tao-nha-pho-cu-tphcm/",
} as const;

export const SEVERITY_FACTOR: Record<"none" | "light" | "heavy" | "skip", number> = {
  none: 0,
  light: 0.4,
  heavy: 1,
  skip: 0,
};

export const WC_M2 = 4;

export type CityRate = { p25: number; p75: number };

export type CatalogItem = {
  id: ItemId;
  group: ItemGroup;
  label: string;
  qty: QtyKind;
  money: boolean;
  hideIfApartment?: boolean;
  structuralFlag?: boolean;
  rates: Record<City, CityRate>;
};

const hnCrack: CityRate = { p25: 350_000, p75: 450_000 };
const hcmCrack: CityRate = { p25: 280_000, p75: 450_000 };
const hnWcLeak: CityRate = { p25: 450_000, p75: 650_000 };
const hcmWcLeak: CityRate = { p25: 280_000, p75: 450_000 };
const hnWallLeak: CityRate = { p25: 120_000, p75: 180_000 };
const hcmWallLeak: CityRate = { p25: 180_000, p75: 320_000 };
const hnElec: CityRate = { p25: 120_000, p75: 220_000 };
const hcmElec: CityRate = { p25: 160_000, p75: 240_000 };
const hnWater: CityRate = { p25: 80_000, p75: 160_000 };
const hcmWater: CityRate = { p25: 160_000, p75: 240_000 };
const hnPaint: CityRate = { p25: 70_000, p75: 130_000 };
const hcmPaint: CityRate = { p25: 75_000, p75: 115_000 };
const hnCeil: CityRate = { p25: 150_000, p75: 230_000 };
const hcmCeil: CityRate = { p25: 175_000, p75: 230_000 };
const hnTile: CityRate = { p25: 100_000, p75: 180_000 };
const hcmTile: CityRate = { p25: 220_000, p75: 320_000 };
const hnDoor: CityRate = { p25: 80_000, p75: 140_000 };
const hcmDoor: CityRate = { p25: 90_000, p75: 160_000 };

export const ITEMS: CatalogItem[] = [
  { id: "1", group: "structure_leak", label: "Nứt chéo / nghiêng / sàn võng", qty: "area", money: true, structuralFlag: true, rates: { hn: hnCrack, hcm: hcmCrack } },
  { id: "6", group: "structure_leak", label: "Trần loang / chân tường ẩm", qty: "area", money: true, rates: { hn: hnWallLeak, hcm: hcmWallLeak } },
  { id: "8", group: "structure_leak", label: "Mái dột / sân thượng thấm", qty: "area", money: true, hideIfApartment: true, rates: { hn: hnWcLeak, hcm: hcmWcLeak } },
  { id: "9", group: "electric_water", label: "Tủ điện / aptomat / ổ cắm", qty: "area", money: true, rates: { hn: hnElec, hcm: hcmElec } },
  { id: "13", group: "electric_water", label: "Áp lực nước yếu", qty: "wc", money: true, rates: { hn: hnWater, hcm: hcmWater } },
  { id: "14", group: "electric_water", label: "Thoát nước chậm / nghi rò", qty: "wc", money: true, rates: { hn: hnWater, hcm: hcmWater } },
  { id: "17", group: "finish", label: "Sơn bong / tường xấu", qty: "area", money: true, rates: { hn: hnPaint, hcm: hcmPaint } },
  { id: "18", group: "finish", label: "Trần ố / võng (thẩm mỹ)", qty: "area", money: true, rates: { hn: hnCeil, hcm: hcmCeil } },
  { id: "19", group: "finish", label: "Gạch / sàn bong", qty: "area", money: true, rates: { hn: hnTile, hcm: hcmTile } },
  { id: "20", group: "wet", label: "Cửa mối / hỏng", qty: "area", money: true, rates: { hn: hnDoor, hcm: hcmDoor } },
  { id: "4", group: "wet", label: "Thấm WC xuống dưới", qty: "wc", money: true, rates: { hn: hnWcLeak, hcm: hcmWcLeak } },
  { id: "21", group: "wet", label: "Thiết bị WC / bếp hỏng", qty: "wc", money: true, rates: { hn: hnTile, hcm: hcmTile } },
];

export const GROUP_ORDER: ItemGroup[] = ["structure_leak", "electric_water", "finish", "wet"];

export const GROUP_LABEL: Record<ItemGroup, string> = {
  structure_leak: "Kết cấu & thấm",
  electric_water: "Điện & nước",
  finish: "Hoàn thiện",
  wet: "Bếp & WC",
};

export const GROUP_DESCRIPTION: Record<ItemGroup, string> = {
  structure_leak: "Các dấu hiệu ảnh hưởng đến độ bền công trình và chi phí chống thấm lớn nhất.",
  electric_water: "Hệ thống vận hành ngầm tường — thường tốn kém nếu phải đục lại sau khi vào ở.",
  finish: "Bề mặt tường, trần và sàn — dễ nhìn thấy nhất và có thể lên kế hoạch sửa theo giai đoạn.",
  wet: "Khu vực ẩm ướt và hệ cửa — dễ phát sinh rò rỉ hoặc mối mọt ở nhà cũ.",
};

export const MAINTENANCE_BUFFER_FACTOR = 0.15;
