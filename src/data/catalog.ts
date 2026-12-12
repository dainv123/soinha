/** Calibrated unit rates from 9 independent Hanoi & HCMC renovation contractor price tables (12/2026). */
export type HouseType = "apartment" | "townhouse";

export type City = "hn" | "hcm";

/** User-facing severity. `skip` = Chưa rõ (counts as answered). Hidden items use engine `na`. */
export type Severity = "none" | "light" | "heavy" | "skip" | "na";

export type QtyKind =
  | "area"
  | "wall_area"
  | "wall_damp_area"
  | "crack_area"
  | "roof_area"
  | "wc_plumbing"
  | "wc_waterproof"
  | "wc_set"
  | "door_set"
  | "none";

export type ItemGroup =
  | "structure_leak"
  | "electric_water"
  | "finish"
  | "wet"
  | "site_overhead";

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

export type ResultLineId = ItemId | "demo_rubble" | "contingency";

export type CitationSource = {
  name: string;
  note: string;
  url: string;
};

/** Live HTTP-200 verified contractor price tables by city (audited 12/2026). */
export const CITATIONS: Record<City, CitationSource[]> = {
  hn: [
    {
      name: "Thái Sơn Hải / Xây dựng Hải Phát",
      note: "Bảng giá hạng mục lẻ Hà Nội",
      url: "https://www.xaydunghaiphat.com/bao-gia-sua-chua-nha-tron-goi-bang-gia-cai-tao-nha-moi-nhat-ha-noi-ne4805.html",
    },
    {
      name: "KrongPa",
      note: "Bảng giá sửa chữa Hà Nội (gồm VAT)",
      url: "https://krongpa.com/bang-gia/",
    },
    {
      name: "Xây dựng Tịnh Anh",
      note: "Chi tiết hạng mục cải tạo Hà Nội",
      url: "https://xaydungtinhanh.com/bao-gia-sua-nha-2026-chi-tiet-tung-hang-muc-toi-uu-chi-phi/",
    },
    {
      name: "Xây dựng Dylic",
      note: "Đơn giá nhân công & vật tư Hà Nội",
      url: "https://xaydungdylic.com/bao-gia/bang-bao-gia-sua-chua-cai-tao-nha-o-ha-noi-moi-nhat-quy-4-nam-2026-2010.html",
    },
    {
      name: "Hoàng Gia Ric",
      note: "Tổng hợp đơn giá sửa nhà HN / TP.HCM",
      url: "https://hoanggiaric.net/cam-nang-nha-dep/bao-gia-sua-nha-tron-goi-moi-nhat-2025/",
    },
  ],
  hcm: [
    {
      name: "Ngôi Nhà Hoàn Hảo",
      note: "Bảng giá cải tạo nhà phố TP.HCM",
      url: "https://ngoinhahoanhao.vn/bao-gia-cai-tao-nha-pho-cu-tphcm/",
    },
    {
      name: "Lê Nguyễn Group",
      note: "Báo giá hạng mục sửa nhà TP.HCM",
      url: "https://xaydunglenguyen.com/sua-nha-tron-goi-tphcm",
    },
    {
      name: "Hoàng Gia Ric",
      note: "Tổng hợp đơn giá sửa nhà HN / TP.HCM",
      url: "https://hoanggiaric.net/cam-nang-nha-dep/bao-gia-sua-nha-tron-goi-moi-nhat-2025/",
    },
  ],
};

export const CITATION: Record<City, string> = {
  hn: CITATIONS.hn[0].url,
  hcm: CITATIONS.hcm[0].url,
};

export const SEVERITY_FACTOR: Record<"none" | "light" | "heavy" | "skip", number> = {
  none: 0,
  light: 0.4,
  heavy: 1,
  skip: 0,
};

/** Physical conversion factors grounded in Vietnam residential renovation norms. */
export const WALL_TO_FLOOR_RATIO = 2.2;
export const WC_PLUMBING_M2 = 12;
export const WC_WATERPROOF_M2 = 10;

export type CityRate = { p25: number; p75: number };

export type CatalogItem = {
  id: ItemId;
  group: Exclude<ItemGroup, "site_overhead">;
  label: string;
  qty: QtyKind;
  money: boolean;
  hideIfApartment?: boolean;
  structuralFlag?: boolean;
  demolitionTrigger?: boolean;
  rates: Record<City, CityRate>;
};

// Calibrated Hanoi rates (VND) from market scan (p25 / p75)
const hnCrack: CityRate = { p25: 300_000, p75: 425_000 }; // /m² xử lý nứt cục bộ
const hnWallLeak: CityRate = { p25: 100_000, p75: 220_000 }; // /m² chống thấm tường
const hnRoofLeak: CityRate = { p25: 120_000, p75: 280_000 }; // /m² chống thấm mái/sân thượng
const hnWcLeak: CityRate = { p25: 180_000, p75: 350_000 }; // /m² chống thấm sàn & chân tường WC
const hnElec: CityRate = { p25: 135_000, p75: 265_000 }; // /m² sàn sửa điện một phần
const hnWater: CityRate = { p25: 75_000, p75: 170_000 }; // /m² quy đổi tuyến cấp thoát nước
const hnPaint: CityRate = { p25: 70_000, p75: 120_000 }; // /m² tường sơn bả hoàn thiện
const hnCeil: CityRate = { p25: 170_000, p75: 300_000 }; // /m² trần thạch cao
// Lát gạch: nhân công + keo (120–220k) + vật tư gạch phổ thông (160–260k)
const hnTile: CityRate = { p25: 280_000, p75: 480_000 }; // /m² sàn
const hnDoorSet: CityRate = { p25: 3_000_000, p75: 6_000_000 }; // /bộ cửa
const hnWcSet: CityRate = { p25: 2_250_000, p75: 7_000_000 }; // /bộ thiết bị WC phổ thông

// Calibrated HCMC rates (VND) from market scan (p25 / p75)
const hcmCrack: CityRate = { p25: 290_000, p75: 490_000 };
const hcmWallLeak: CityRate = { p25: 105_000, p75: 220_000 };
const hcmRoofLeak: CityRate = { p25: 140_000, p75: 300_000 };
const hcmWcLeak: CityRate = { p25: 220_000, p75: 420_000 };
const hcmElec: CityRate = { p25: 160_000, p75: 300_000 };
const hcmWater: CityRate = { p25: 87_500, p75: 195_000 };
const hcmPaint: CityRate = { p25: 77_500, p75: 152_500 };
const hcmCeil: CityRate = { p25: 165_000, p75: 265_000 };
// Lát gạch: nhân công + keo (130–240k) + vật tư gạch phổ thông (170–280k)
const hcmTile: CityRate = { p25: 300_000, p75: 520_000 };
const hcmDoorSet: CityRate = { p25: 2_900_000, p75: 6_500_000 };
const hcmWcSet: CityRate = { p25: 2_350_000, p75: 8_250_000 };

/** Site demolition & rubble haulage rates from market scan. */
export const DEMOLITION_RATE: Record<City, CityRate> = {
  hn: { p25: 50_000, p75: 120_000 }, // /m² phá dỡ gạch/trần
  hcm: { p25: 60_000, p75: 150_000 },
};

export const RUBBLE_TRIP_RATE: Record<City, CityRate> = {
  hn: { p25: 750_000, p75: 1_450_000 }, // /chuyến xà bần
  hcm: { p25: 900_000, p75: 1_800_000 },
};

/** Contingency + light coordination buffer on active repair scope (12% low – 18% high). */
export const CONTINGENCY_RATE = {
  p25: 0.12,
  p75: 0.18,
} as const;

export const ITEMS: CatalogItem[] = [
  {
    id: "1",
    group: "structure_leak",
    label: "Nứt chéo / nghiêng / sàn võng",
    qty: "crack_area",
    money: true,
    structuralFlag: true,
    demolitionTrigger: true,
    rates: { hn: hnCrack, hcm: hcmCrack },
  },
  {
    id: "6",
    group: "structure_leak",
    label: "Trần loang / chân tường ẩm",
    qty: "wall_damp_area",
    money: true,
    rates: { hn: hnWallLeak, hcm: hcmWallLeak },
  },
  {
    id: "8",
    group: "structure_leak",
    label: "Mái dột / sân thượng thấm",
    qty: "roof_area",
    money: true,
    hideIfApartment: true,
    demolitionTrigger: true,
    rates: { hn: hnRoofLeak, hcm: hcmRoofLeak },
  },
  {
    id: "9",
    group: "electric_water",
    label: "Tủ điện / aptomat / ổ cắm",
    qty: "area",
    money: true,
    rates: { hn: hnElec, hcm: hcmElec },
  },
  {
    id: "13",
    group: "electric_water",
    label: "Áp lực nước yếu",
    qty: "wc_plumbing",
    money: true,
    rates: { hn: hnWater, hcm: hcmWater },
  },
  {
    id: "14",
    group: "electric_water",
    label: "Thoát nước chậm / nghi rò",
    qty: "wc_plumbing",
    money: true,
    rates: { hn: hnWater, hcm: hcmWater },
  },
  {
    id: "17",
    group: "finish",
    label: "Sơn bong / tường xấu",
    qty: "wall_area",
    money: true,
    rates: { hn: hnPaint, hcm: hcmPaint },
  },
  {
    id: "18",
    group: "finish",
    label: "Trần ố / võng (thẩm mỹ)",
    qty: "area",
    money: true,
    demolitionTrigger: true,
    rates: { hn: hnCeil, hcm: hcmCeil },
  },
  {
    id: "19",
    group: "finish",
    label: "Gạch / sàn bong",
    qty: "area",
    money: true,
    demolitionTrigger: true,
    rates: { hn: hnTile, hcm: hcmTile },
  },
  {
    id: "20",
    group: "wet",
    label: "Cửa mối / hỏng",
    qty: "door_set",
    money: true,
    demolitionTrigger: true,
    rates: { hn: hnDoorSet, hcm: hcmDoorSet },
  },
  {
    id: "4",
    group: "wet",
    label: "Thấm WC xuống dưới",
    qty: "wc_waterproof",
    money: true,
    demolitionTrigger: true,
    rates: { hn: hnWcLeak, hcm: hcmWcLeak },
  },
  {
    id: "21",
    group: "wet",
    label: "Thiết bị WC / bếp hỏng",
    qty: "wc_set",
    money: true,
    rates: { hn: hnWcSet, hcm: hcmWcSet },
  },
];

export const GROUP_ORDER: Exclude<ItemGroup, "site_overhead">[] = [
  "structure_leak",
  "electric_water",
  "finish",
  "wet",
];

export const GROUP_LABEL: Record<ItemGroup, string> = {
  structure_leak: "Kết cấu & thấm",
  electric_water: "Điện & nước",
  finish: "Hoàn thiện",
  wet: "Bếp & WC",
  site_overhead: "Phá dỡ, xà bần & dự phòng",
};

export const MAINTENANCE_BUFFER_FACTOR = 0.08;
