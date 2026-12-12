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
  answers: Answers;
};

const STORAGE_KEY = "home_cost_saved_homes_v1";
const MAX_SAVED = 8;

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

export function saveHomeEstimate(answers: Answers): SavedHome[] {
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
    answers: {
      ...answers,
      severityByItemId: { ...answers.severityByItemId },
    },
  };

  const prev = loadSavedHomes();
  const next = [entry, ...prev].slice(0, MAX_SAVED);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteSavedHome(id: string): SavedHome[] {
  const next = loadSavedHomes().filter((h) => h.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
