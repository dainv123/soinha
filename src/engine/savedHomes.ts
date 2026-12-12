import type { Answers } from "./formRules";
import { estimate } from "./estimate";
import { cityLabel, districtLabel } from "../data/locations";

export type SavedHome = {
  id: string;
  savedAt: string;
  title: string;
  subtitle: string;
  p25Vnd: number;
  p75Vnd: number;
  /** Optional asking price in tỷ đồng (e.g. 4.2 = 4,2 tỷ) for total purchase + repair comparison. */
  askingPriceTy?: number;
  answers: Answers;
};

const STORAGE_KEY = "home_cost_saved_homes_v1";
const MAX_SAVED = 8;

function persistSavedHomes(list: SavedHome[]): SavedHome[] {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
  return list;
}

export function loadSavedHomes(): SavedHome[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedHome[]) : [];
  } catch {
    return [];
  }
}

export function saveHomeEstimate(answers: Answers, askingPriceTy?: number): SavedHome[] {
  const res = estimate(answers);
  const dLabel = districtLabel(answers.city, answers.districtId);
  const cLabel = cityLabel(answers.city);
  const typeLabel = answers.houseType === "apartment" ? "Chung cư" : "Nhà phố";
  const title = answers.note.trim() || `${typeLabel} · ${dLabel || cLabel}`;
  const subtitle = [
    cLabel,
    answers.areaM2 ? `${answers.areaM2} m²` : null,
    typeLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  const entry: SavedHome = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
    title,
    subtitle,
    p25Vnd: res.p25Vnd,
    p75Vnd: res.p75Vnd,
    ...(typeof askingPriceTy === "number" && Number.isFinite(askingPriceTy) && askingPriceTy > 0
      ? { askingPriceTy }
      : {}),
    answers: {
      ...answers,
      severityByItemId: { ...answers.severityByItemId },
    },
  };

  const prev = loadSavedHomes();
  const next = [entry, ...prev].slice(0, MAX_SAVED);
  return persistSavedHomes(next);
}

export function updateSavedHomeAskingPrice(
  id: string,
  askingPriceTy: number | undefined,
): SavedHome[] {
  const next = loadSavedHomes().map((home) => {
    if (home.id !== id) return home;
    if (typeof askingPriceTy === "number" && Number.isFinite(askingPriceTy) && askingPriceTy > 0) {
      return { ...home, askingPriceTy };
    }
    const copy = { ...home };
    delete copy.askingPriceTy;
    return copy;
  });
  return persistSavedHomes(next);
}

export function deleteSavedHome(id: string): SavedHome[] {
  const next = loadSavedHomes().filter((h) => h.id !== id);
  return persistSavedHomes(next);
}

export function parseAskingPriceTy(raw: string): number | undefined {
  const cleaned = raw.replace(",", ".").replace(/[^\d.]/g, "").trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 0 || n > 500) return undefined;
  return Math.round(n * 100) / 100;
}

export function formatTyFromVnd(vnd: number): string {
  const ty = vnd / 1_000_000_000;
  return ty.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
