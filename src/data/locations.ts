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
    { id: "hn-hk", label: "Hoàn Kiếm / Ba Đình (trung tâm)", accessHint: "restricted" },
    { id: "hn-cg", label: "Cầu Giấy / Đống Đa / Thanh Xuân", accessHint: "alley" },
    { id: "hn-hb", label: "Hai Bà Trưng / Hoàng Mai", accessHint: "alley" },
    { id: "hn-lb", label: "Long Biên / Gia Lâm", accessHint: "easy" },
    { id: "hn-out", label: "Vùng ven / huyện khác", accessHint: "easy" },
    { id: "hn-unk", label: "Chưa rõ / khác", accessHint: "unknown" },
  ],
  hcm: [
    { id: "hcm-q1", label: "Quận 1", accessHint: "restricted" },
    { id: "hcm-q3", label: "Quận 3 / Phú Nhuận", accessHint: "restricted" },
    { id: "hcm-bt", label: "Bình Thạnh / Gò Vấp / Tân Bình", accessHint: "alley" },
    { id: "hcm-td", label: "TP. Thủ Đức", accessHint: "easy" },
    { id: "hcm-q7", label: "Quận 7 / Nhà Bè", accessHint: "easy" },
    { id: "hcm-out", label: "Huyện / khu vực khác", accessHint: "easy" },
    { id: "hcm-unk", label: "Chưa rõ / khác", accessHint: "unknown" },
  ],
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
    factorNote: "Không cộng thêm",
  },
  {
    id: "alley",
    label: "Hẻm hẹp / khó xe",
    hint: "Phải trung chuyển vật tư / xà bần",
    factorNote: "Ước tăng +10%",
  },
  {
    id: "restricted",
    label: "Hạn chế giờ xe / nội quy",
    hint: "Trung tâm hoặc chung cư hạn chế thi công",
    factorNote: "Ước tăng +6%",
  },
  {
    id: "unknown",
    label: "Chưa rõ",
    hint: "Chưa xem điều kiện vận chuyển",
    factorNote: "Giữ mức chuẩn",
  },
];

export function isSupportedCity(city: string | undefined | null): city is City {
  return city === "hn" || city === "hcm";
}

export function cityLabel(city: City | ""): string {
  return CITY_OPTIONS.find((c) => c.id === city)?.label ?? "—";
}

export function districtLabel(city: City | "", districtId: string): string {
  if (!isSupportedCity(city)) return "";
  return DISTRICTS[city].find((d) => d.id === districtId)?.label ?? "";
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
