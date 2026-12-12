import type { City, HouseType, ItemId, Severity } from "../data/catalog";
import { isSupportedCity, type AccessKind } from "../data/locations";
import {
  applyNaForHidden,
  isCompleter,
  parseFloor,
  parseWc,
  parseYear,
  type Answers,
} from "./formRules";

export type SharePayload = {
  v: 3;
  houseType: HouseType;
  city: City;
  districtId: string;
  access: AccessKind;
  areaM2: number;
  note: string;
  wcCount: number;
  floorCount: number;
  yearBuilt: number | null;
  alleyUnder3m: boolean;
  severityByItemId: Partial<Record<ItemId, Severity>>;
  purpose: Answers["purpose"];
  budgetBand: Answers["budgetBand"];
  timeline: Answers["timeline"];
  dealStage: Answers["dealStage"];
};

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(q: string): string {
  const pad = q.length % 4 === 0 ? "" : "=".repeat(4 - (q.length % 4));
  const b64 = q.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function answersToPayload(answers: Answers): SharePayload | null {
  if (!isCompleter(answers) || !answers.houseType || !answers.city) return null;
  const areaM2 = Number(answers.areaM2.replace(",", "."));
  const wcCount = parseWc(answers.wcCount) ?? 1;
  const floorCount = parseFloor(answers.floorCount) ?? 1;
  const parsedYear = parseYear(answers.yearBuilt);
  const yearBuilt = typeof parsedYear === "number" ? parsedYear : null;
  return {
    v: 3,
    houseType: answers.houseType,
    city: answers.city,
    districtId: answers.districtId,
    access: answers.access,
    areaM2,
    note: answers.note.slice(0, 80),
    wcCount,
    floorCount,
    yearBuilt,
    alleyUnder3m: answers.houseType === "apartment" ? false : answers.access === "alley",
    severityByItemId: { ...answers.severityByItemId },
    purpose: answers.purpose,
    budgetBand: answers.budgetBand,
    timeline: answers.timeline,
    dealStage: answers.dealStage,
  };
}

export function encodeShare(answers: Answers): string | null {
  const payload = answersToPayload(answers);
  if (!payload) return null;
  return toBase64Url(JSON.stringify(payload));
}

export function decodeShare(q: string): Answers | null {
  try {
    const raw = JSON.parse(fromBase64Url(q)) as Partial<SharePayload> & {
      v?: number;
      houseType?: HouseType;
      city?: City;
      alleyUnder3m?: boolean;
      severityByItemId?: Partial<Record<ItemId, Severity>>;
      areaM2?: number;
      note?: string;
      wcCount?: number;
      floorCount?: number;
      yearBuilt?: number | null;
    };
    const version = Number(raw.v);
    if ((version !== 2 && version !== 3) || !raw.houseType || !raw.city) return null;
    if (!isSupportedCity(raw.city)) return null;
    const access: AccessKind =
      version === 3 && raw.access
        ? raw.access
        : raw.alleyUnder3m
          ? "alley"
          : "unknown";
    return applyNaForHidden({
      houseType: raw.houseType,
      city: raw.city,
      districtId: raw.districtId || "",
      access,
      areaM2: String(raw.areaM2 ?? ""),
      note: raw.note || "",
      wcCount: String(raw.wcCount || 1),
      floorCount: String(raw.floorCount || 1),
      yearBuilt: raw.yearBuilt == null ? "" : String(raw.yearBuilt),
      alleyUnder3m: !!raw.alleyUnder3m || access === "alley",
      severityByItemId: { ...(raw.severityByItemId ?? {}) },
      purpose: raw.purpose || "",
      budgetBand: raw.budgetBand || "",
      timeline: raw.timeline || "",
      dealStage: raw.dealStage || "",
    });
  } catch {
    return null;
  }
}

export function shareUrl(origin: string, pathname: string, answers: Answers): string | null {
  const q = encodeShare(answers);
  if (!q) return null;
  const base = pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return `${origin}${base || ""}/?q=${q}`;
}
