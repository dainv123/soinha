import { useEffect, useState } from "react";
import { TopBar, type Screen } from "./components/TopBar";
import { LandingPage } from "./screens/LandingPage";
import { ContextPage } from "./screens/ContextPage";
import { InspectPage } from "./screens/InspectPage";
import { ResultPage } from "./screens/ResultPage";
import {
  answeredPct,
  contextReady,
  emptyAnswers,
  isCompleter,
  onHouseTypeChange,
  type Answers,
} from "./engine/formRules";
import { decodeShare } from "./engine/share";
import { estimate, formatTrieu } from "./engine/estimate";
import {
  deleteSavedHome,
  loadSavedHomes,
  saveHomeEstimate,
  updateSavedHomeAskingPrice,
  type SavedHome,
} from "./engine/savedHomes";
import type { HouseType } from "./data/catalog";
import { track } from "./analytics/track";

const DRAFT_KEY = "home_cost_draft_v2";

type Draft = {
  screen: Screen;
  answers: Answers;
  groupIndex: number;
  contextAttempted: boolean;
};

function readQ(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("q");
  } catch {
    return null;
  }
}

function loadDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Draft;
    if (!parsed || !parsed.answers) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [brokenLink, setBrokenLink] = useState(false);
  const [contextAttempted, setContextAttempted] = useState(false);
  const [groupIndex, setGroupIndex] = useState(0);
  const [completeTracked, setCompleteTracked] = useState(false);
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [resumeOffer, setResumeOffer] = useState<Draft | null>(null);
  const [savedHomes, setSavedHomes] = useState<SavedHome[]>(() => loadSavedHomes());

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    const q = readQ();
    if (q) {
      const decoded = decodeShare(q);
      if (decoded) {
        setAnswers(decoded);
        setScreen("result");
        return;
      }
      setBrokenLink(true);
      setScreen("landing");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    const draft = loadDraft();
    if (draft && draft.screen !== "landing" && draft.screen !== "loading") {
      setResumeOffer(draft);
    }
  }, []);

  useEffect(() => {
    if (screen === "loading") return;
    saveDraft({ screen, answers, groupIndex, contextAttempted });
  }, [screen, answers, groupIndex, contextAttempted]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, groupIndex]);

  useEffect(() => {
    const canonicalHref = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement("meta");
      ogUrl.setAttribute("property", "og:url");
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalHref;

    const ogImg = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
    if (ogImg && ogImg.getAttribute("content")?.startsWith("/")) {
      ogImg.content = window.location.origin + ogImg.getAttribute("content");
    }

    const baseTitle = "Ước tính sửa nhà – Dự toán chi phí trước khi đặt cọc";
    if (screen === "context") {
      document.title = "Thông tin căn nhà · Ước tính sửa nhà";
    } else if (screen === "inspect") {
      document.title = "Kiểm tra hiện trạng · Ước tính sửa nhà";
    } else if (screen === "result") {
      const r = estimate(answers);
      document.title = `Ước tính ${formatTrieu(r.p25Vnd)}–${formatTrieu(r.p75Vnd)} triệu đ · Ước tính sửa nhà`;
    } else {
      document.title = baseTitle;
    }
  }, [screen, answers]);

  useEffect(() => {
    if (screen !== "result") return;
    if (!isCompleter(answers)) return;
    const result = estimate(answers);
    if (!completeTracked) {
      track("assessment_complete", {
        itemCount: Object.keys(answers.severityByItemId).length,
        pct: answeredPct(answers),
        city: answers.city,
      });
      setCompleteTracked(true);
    }
    track("result_view", {
      confidence: result.confidence,
      low: result.p25Vnd,
      high: result.p75Vnd,
    });
  }, [screen, answers, completeTracked]);

  function handleChange(next: Answers) {
    let merged = next;
    if (
      next.houseType !== answers.houseType &&
      (next.houseType === "apartment" || next.houseType === "townhouse")
    ) {
      merged = onHouseTypeChange(answers, next.houseType as HouseType);
      merged = {
        ...merged,
        ...next,
        severityByItemId: { ...merged.severityByItemId, ...next.severityByItemId },
        alleyUnder3m:
          next.houseType === "apartment" ? false : next.access === "alley" || next.alleyUnder3m,
      };
      merged = onHouseTypeChange(merged, next.houseType as HouseType);
    }
    setAnswers(merged);
  }

  function startFresh() {
    setBrokenLink(false);
    setContextAttempted(false);
    setGroupIndex(0);
    setCompleteTracked(false);
    setAnswers(emptyAnswers());
    setResumeOffer(null);
    sessionStorage.removeItem(DRAFT_KEY);
    window.history.replaceState({}, "", window.location.pathname);
    setScreen("context");
  }

  function resumeDraft(draft: Draft) {
    setAnswers(draft.answers);
    setGroupIndex(draft.groupIndex);
    setContextAttempted(draft.contextAttempted);
    setResumeOffer(null);
    setScreen(draft.screen === "loading" ? "inspect" : draft.screen);
  }

  function openSavedHome(home: SavedHome) {
    setBrokenLink(false);
    setResumeOffer(null);
    setAnswers(home.answers);
    setContextAttempted(true);
    setScreen("result");
  }

  const canOpenInspect = contextReady(answers);
  const canOpenResult = isCompleter(answers) || screen === "result";

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F9] text-[#11181C]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0E4D45] focus:text-white focus:rounded-lg"
      >
        Bỏ qua đến nội dung chính
      </a>

      <TopBar
        screen={screen}
        canOpenInspect={canOpenInspect}
        canOpenResult={canOpenResult}
        onNavigate={(target) => setScreen(target)}
        onStartFresh={startFresh}
      />

      {!online ? (
        <div
          role="status"
          className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-2 text-center text-xs sm:text-sm text-[#92400E]"
        >
          Bạn đang offline. Vẫn chấm checklist và tính khoảng tiền trên máy này; chia sẻ link cần kết nối mạng.
        </div>
      ) : null}

      <main id="main-content" className="flex-1">
        {screen === "landing" ? (
          <LandingPage
            brokenLink={brokenLink}
            resumeOffer={!!resumeOffer}
            savedHomes={savedHomes}
            onResume={() => resumeOffer && resumeDraft(resumeOffer)}
            onDiscardResume={() => {
              setResumeOffer(null);
              sessionStorage.removeItem(DRAFT_KEY);
            }}
            onStart={startFresh}
            onOpenSaved={openSavedHome}
            onDeleteSaved={(id) => setSavedHomes(deleteSavedHome(id))}
            onUpdateSavedAskingPrice={(id, priceTy) =>
              setSavedHomes(updateSavedHomeAskingPrice(id, priceTy))
            }
          />
        ) : screen === "context" ? (
          <ContextPage
            answers={answers}
            attempted={contextAttempted}
            onBack={() => setScreen("landing")}
            onChange={handleChange}
            onContinue={() => {
              setContextAttempted(true);
              if (!contextReady(answers)) {
                return;
              }
              setGroupIndex(0);
              setScreen("inspect");
            }}
          />
        ) : screen === "inspect" ? (
          <InspectPage
            answers={answers}
            groupIndex={groupIndex}
            onBack={() => setScreen("context")}
            onChange={setAnswers}
            onGroupIndex={setGroupIndex}
            onFinish={() => {
              setScreen("loading");
              window.setTimeout(() => setScreen("result"), 220);
            }}
          />
        ) : screen === "loading" ? (
          <div
            role="status"
            aria-live="polite"
            className="max-w-md mx-auto px-4 py-24 text-center space-y-2"
          >
            <p className="font-display text-2xl font-semibold text-[#11181C]">
              Đang tổng hợp khoảng chi phí…
            </p>
            <p className="text-sm text-[#4A5560]">
              Đối chiếu đơn giá tham khảo và điều kiện tiếp cận bạn vừa chọn.
            </p>
          </div>
        ) : (
          <ResultPage
            answers={answers}
            onEdit={() => {
              track("assessment_edit_reopen");
              setScreen("inspect");
            }}
            onFresh={() => {
              setAnswers(emptyAnswers());
              setCompleteTracked(false);
              setGroupIndex(0);
              setContextAttempted(false);
              sessionStorage.removeItem(DRAFT_KEY);
              window.history.replaceState({}, "", window.location.pathname);
              setScreen("landing");
            }}
            onSaveHome={() => setSavedHomes(saveHomeEstimate(answers))}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EA] bg-white py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#687582]">
          <p>Ước tính sửa nhà · Khoảng chi phí tham khảo cho người mua nhà cũ tại Hà Nội &amp; TP.HCM.</p>
          <p>Giá thực tế tùy đội thợ và vật tư. Không phải báo giá thi công hay tư vấn pháp lý.</p>
        </div>
      </footer>
    </div>
  );
}
