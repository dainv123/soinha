import posthog from "posthog-js";

type QueuedEvent = {
  event: string;
  payload?: Record<string, unknown>;
};

let initialized = false;
let initStarted = false;
const pendingQueue: QueuedEvent[] = [];

function startPosthog(apiKey: string, apiHost: string) {
  if (initialized || !apiKey) return;
  const uiHost = apiHost.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com";
  posthog.init(apiKey, {
    api_host: "/api/ph",
    ui_host: uiHost,
    person_profiles: "always",
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: true,
    session_recording: {
      maskAllInputs: false,
      maskInputOptions: {
        password: true,
      },
    },
  });
  initialized = true;

  while (pendingQueue.length > 0) {
    const next = pendingQueue.shift();
    if (next) {
      posthog.capture(next.event, next.payload);
    }
  }
}

/**
 * Initializes PostHog analytics using either build-time VITE_POSTHOG_KEY
 * or runtime config from /api/public-config (Cloudflare Workers / Express env).
 * Safe no-op if no PostHog key is configured.
 */
export function initAnalytics(): void {
  if (typeof window === "undefined" || initStarted) return;
  initStarted = true;

  const buildKey = (import.meta.env.VITE_POSTHOG_KEY as string | undefined)?.trim() || "";
  const buildHost =
    (import.meta.env.VITE_POSTHOG_HOST as string | undefined)?.trim() ||
    "https://us.i.posthog.com";

  if (buildKey) {
    startPosthog(buildKey, buildHost);
    return;
  }

  void fetch("/api/public-config", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { posthogKey?: string; posthogHost?: string } | null) => {
      const key = data?.posthogKey?.trim() || "";
      const host = data?.posthogHost?.trim() || "https://us.i.posthog.com";
      if (key) {
        startPosthog(key, host);
      } else {
        // Clear pending queue when analytics is not configured
        pendingQueue.length = 0;
      }
    })
    .catch(() => {
      pendingQueue.length = 0;
    });
}

/** Records a client-side feature event locally and forwards it to PostHog when enabled. */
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

  if (initialized) {
    posthog.capture(event, payload);
  } else if (initStarted && pendingQueue.length < 40) {
    pendingQueue.push({ event, payload });
  }
}
