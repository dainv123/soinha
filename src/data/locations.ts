import type { City } from "./catalog";

export type AccessKind = "easy" | "alley" | "restricted" | "unknown" | "";

export type DistrictId = string;

export type District = {
  id: DistrictId;
  label: string;
  accessHint?: AccessKind;
};

export const CITY_OPTIONS: { id: City; label: string }[] = [
  { id: "hn", label: "Hà Nội" },
  { id: "hcm", label: "TP.HCM" },
];

export const SUPPORTED_CITIES: readonly City[] = ["hn", "hcm"];

export const DISTRICTS: Record<City, District[]> = {
  hn: [
    { id: "hn-hoan-kiem", label: "Quận Hoàn Kiếm", accessHint: "restricted" },
    { id: "hn-ba-dinh", label: "Quận Ba Đình", accessHint: "restricted" },
    { id: "hn-dong-da", label: "Quận Đống Đa", accessHint: "alley" },
    { id: "hn-hai-ba-trung", label: "Quận Hai Bà Trưng", accessHint: "alley" },
    { id: "hn-cau-giay", label: "Quận Cầu Giấy", accessHint: "alley" },
    { id: "hn-thanh-xuan", label: "Quận Thanh Xuân", accessHint: "alley" },
    { id: "hn-hoang-mai", label: "Quận Hoàng Mai", accessHint: "alley" },
    { id: "hn-tay-ho", label: "Quận Tây Hồ", accessHint: "easy" },
    { id: "hn-long-bien", label: "Quận Long Biên", accessHint: "easy" },
    { id: "hn-ha-dong", label: "Quận Hà Đông", accessHint: "easy" },
    { id: "hn-nam-tu-liem", label: "Quận Nam Từ Liêm", accessHint: "easy" },
    { id: "hn-bac-tu-liem", label: "Quận Bắc Từ Liêm", accessHint: "easy" },
    { id: "hn-gia-lam", label: "Huyện Gia Lâm", accessHint: "easy" },
    { id: "hn-dong-anh", label: "Huyện Đông Anh", accessHint: "easy" },
    { id: "hn-thanh-tri", label: "Huyện Thanh Trì", accessHint: "easy" },
    { id: "hn-hoai-duc", label: "Huyện Hoài Đức", accessHint: "easy" },
    { id: "hn-dan-phuong", label: "Huyện Đan Phượng", accessHint: "easy" },
    { id: "hn-son-tay", label: "Thị xã Sơn Tây", accessHint: "easy" },
    { id: "hn-out", label: "Huyện ngoại thành khác", accessHint: "easy" },
    { id: "hn-unk", label: "Chưa rõ / khu vực khác", accessHint: "unknown" },
  ],
  hcm: [
    { id: "hcm-q1", label: "Quận 1", accessHint: "restricted" },
    { id: "hcm-q3", label: "Quận 3", accessHint: "restricted" },
    { id: "hcm-q4", label: "Quận 4", accessHint: "alley" },
    { id: "hcm-q5", label: "Quận 5", accessHint: "restricted" },
    { id: "hcm-q6", label: "Quận 6", accessHint: "alley" },
    { id: "hcm-q7", label: "Quận 7", accessHint: "easy" },
    { id: "hcm-q8", label: "Quận 8", accessHint: "alley" },
    { id: "hcm-q10", label: "Quận 10", accessHint: "alley" },
    { id: "hcm-q11", label: "Quận 11", accessHint: "alley" },
    { id: "hcm-q12", label: "Quận 12", accessHint: "easy" },
    { id: "hcm-binh-thanh", label: "Quận Bình Thạnh", accessHint: "alley" },
    { id: "hcm-phu-nhuan", label: "Quận Phú Nhuận", accessHint: "restricted" },
    { id: "hcm-go-vap", label: "Quận Gò Vấp", accessHint: "alley" },
    { id: "hcm-tan-binh", label: "Quận Tân Bình", accessHint: "alley" },
    { id: "hcm-tan-phu", label: "Quận Tân Phú", accessHint: "alley" },
    { id: "hcm-binh-tan", label: "Quận Bình Tân", accessHint: "easy" },
    { id: "hcm-td", label: "TP. Thủ Đức", accessHint: "easy" },
    { id: "hcm-nha-be", label: "Huyện Nhà Bè", accessHint: "easy" },
    { id: "hcm-binh-chanh", label: "Huyện Bình Chánh", accessHint: "easy" },
    { id: "hcm-hoc-mon", label: "Huyện Hóc Môn", accessHint: "easy" },
    { id: "hcm-cu-chi", label: "Huyện Củ Chi", accessHint: "easy" },
    { id: "hcm-can-gio", label: "Huyện Cần Giờ", accessHint: "easy" },
    { id: "hcm-unk", label: "Chưa rõ / khu vực khác", accessHint: "unknown" },
  ],
};

/** Back-compat labels for previously encoded share URLs using clustered district IDs. */
const LEGACY_DISTRICT_LABELS: Record<string, string> = {
  "hn-hk": "Hoàn Kiếm / Ba Đình (trung tâm)",
  "hn-cg": "Cầu Giấy / Đống Đa / Thanh Xuân",
  "hn-hb": "Hai Bà Trưng / Hoàng Mai",
  "hn-lb": "Long Biên / Gia Lâm",
  "hcm-bt": "Bình Thạnh / Gò Vấp / Tân Bình",
  "hcm-out": "Huyện / khu vực khác",
};

export const ACCESS_OPTIONS: {
  id: Exclude<AccessKind, "">;
  label: string;
  hint: string;
  factorNote: string;
}[] = [
  {
    id: "easy",
    label: "Dễ tiếp cận",
    hint: "Mặt tiền hoặc hẻm rộng, xe tải vào được",
    factorNote: "Chuẩn",
  },
  {
    id: "alley",
    label: "Hẻm hẹp / khó xe",
    hint: "Phải trung chuyển vật tư, xà bần",
    factorNote: "+10%",
  },
  {
    id: "restricted",
    label: "Hạn chế giờ xe / nội quy",
    hint: "Trung tâm hoặc chung cư giới hạn giờ",
    factorNote: "+6%",
  },
  {
    id: "unknown",
    label: "Chưa rõ",
    hint: "Chưa xem đường vận chuyển",
    factorNote: "Chuẩn",
  },
];

export function isSupportedCity(city: string | undefined | null): city is City {
  return city === "hn" || city === "hcm";
}

export function cityLabel(city: City | ""): string {
  return CITY_OPTIONS.find((c) => c.id === city)?.label ?? "—";
}

export function districtLabel(city: City | "", districtId: string): string {
  if (!districtId) return "";
  if (isSupportedCity(city)) {
    const found = DISTRICTS[city].find((d) => d.id === districtId)?.label;
    if (found) return found;
  }
  return LEGACY_DISTRICT_LABELS[districtId] ?? "";
}

export function accessCoeff(access: AccessKind): number {
  switch (access) {
    case "alley":
      return 1.1;
    case "restricted":
      return 1.06;
    case "easy":
    case "unknown":
    case "":
      return 1;
    default: {
      const _n: never = access;
      return _n;
    }
  }
}
