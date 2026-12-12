/** Lightweight client-side analytics hook (no external network leakage). */
export function track(event: string, payload?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const key = "home_cost_events_v1";
    const raw = sessionStorage.getItem(key);
    const list: { event: string; payload?: Record<string, unknown>; at: number }[] = raw
      ? JSON.parse(raw)
      : [];
    list.push({ event, payload, at: Date.now() });
    sessionStorage.setItem(key, JSON.stringify(list.slice(-50)));
  } catch {
    // ignore storage errors
  }
}
