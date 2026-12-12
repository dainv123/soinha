import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCheck, HelpCircle, ShieldAlert } from "lucide-react";
import { GROUP_LABEL, type ItemId, type Severity } from "../data/catalog";
import { SEVERITY_GUIDE } from "../data/severityGuide";
import { ItemIcon } from "../components/ItemIcon";
import { answeredPct, groupsFor, type Answers } from "../engine/formRules";
import { estimate, formatTrieu } from "../engine/estimate";
import { cityLabel, districtLabel } from "../data/locations";
import { track } from "../analytics/track";

const SEV: {
  id: Exclude<Severity, "na">;
  label: string;
  activeClass: string;
}[] = [
  {
    id: "none",
    label: "Ổn",
    activeClass: "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold",
  },
  {
    id: "light",
    label: "Nhẹ",
    activeClass: "border-[#B45309] bg-[#FFFBEB] text-[#92400E] font-semibold",
  },
  {
    id: "heavy",
    label: "Nặng",
    activeClass: "border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] font-semibold",
  },
  {
    id: "skip",
    label: "Chưa rõ",
    activeClass: "border-[#475569] bg-[#F1F5F9] text-[#1E293B] font-semibold",
  },
];

const GUIDE_CARDS: {
  id: "none" | "light" | "heavy";
  label: string;
  titleTone: string;
  activeBorder: string;
}[] = [
  {
    id: "none",
    label: "Ổn",
    titleTone: "text-[#0E4D45]",
    activeBorder: "border-[#0E4D45] bg-[#EAF3F1]/60",
  },
  {
    id: "light",
    label: "Nhẹ",
    titleTone: "text-[#B45309]",
    activeBorder: "border-[#B45309] bg-[#FFFBEB]",
  },
  {
    id: "heavy",
    label: "Nặng",
    titleTone: "text-[#B91C1C]",
    activeBorder: "border-[#B91C1C] bg-[#FEF2F2]",
  },
];

function isItemDone(sev: Severity | undefined): boolean {
  return sev === "none" || sev === "light" || sev === "heavy" || sev === "skip";
}

export function InspectPage({
  answers,
  groupIndex,
  onBack,
  onChange,
  onGroupIndex,
  onFinish,
}: {
  answers: Answers;
  groupIndex: number;
  onBack: () => void;
  onChange: (next: Answers) => void;
  onGroupIndex: (i: number) => void;
  onFinish: () => void;
}) {
  const groups = groupsFor(answers.houseType);
  const current = groups[groupIndex];
  const pct = answeredPct(answers);
  const [openGuideId, setOpenGuideId] = useState<ItemId | null>(null);

  const liveStats = useMemo(() => {
    let none = 0;
    let light = 0;
    let heavy = 0;
    let skip = 0;
    for (const grp of groups) {
      for (const item of grp.items) {
        const s = answers.severityByItemId[item.id];
        if (s === "none") none += 1;
        else if (s === "light") light += 1;
        else if (s === "heavy") heavy += 1;
        else if (s === "skip") skip += 1;
      }
    }
    const preview = light + heavy > 0 ? estimate(answers) : null;
    return { none, light, heavy, skip, preview };
  }, [answers, groups]);

  if (!current) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          Không có hạng mục phù hợp với loại nhà này. Vui lòng quay lại chọn lại loại nhà.
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-lg border border-[#CBD2D9] bg-white text-sm font-medium text-[#11181C] cursor-pointer"
        >
          Quay lại thông tin căn
        </button>
      </div>
    );
  }

  const currentDone = current.items.filter((i) =>
    isItemDone(answers.severityByItemId[i.id]),
  ).length;
  const currentComplete = currentDone === current.items.length;

  function setSev(id: ItemId, severity: Severity) {
    track("inspect_item_answer", { itemId: id, severity });
    onChange({
      ...answers,
      severityByItemId: { ...answers.severityByItemId, [id]: severity },
    });
  }

  function markGroupNone() {
    const next = { ...answers.severityByItemId };
    for (const item of current.items) next[item.id] = "none";
    onChange({ ...answers, severityByItemId: next });
  }

  function goNext() {
    if (!currentComplete) return;
    track("inspect_group_complete", { groupId: current.g });
    setOpenGuideId(null);
    if (groupIndex < groups.length - 1) {
      onGroupIndex(groupIndex + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    onFinish();
  }

  function goPrev() {
    setOpenGuideId(null);
    if (groupIndex === 0) {
      onBack();
      return;
    }
    onGroupIndex(groupIndex - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleGuide(id: ItemId) {
    setOpenGuideId((prev) => (prev === id ? null : id));
  }

  const items = current.items;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-28 lg:pb-14">
      {/* Breadcrumb + Progress */}
      <div className="mb-6 lg:mb-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#4A5560]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-[#4A5560] hover:text-[#11181C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Thông tin căn</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#0E4D45]">
              Bước 2/2 · Nhóm {groupIndex + 1}/{groups.length}
            </span>
          </div>
          <span
            aria-live="polite"
            className="font-mono text-xs sm:text-sm font-semibold text-[#0E4D45] tabular-nums"
          >
            {pct}%
          </span>
        </div>

        <div
          className="mt-2.5 h-1.5 w-full rounded-full bg-[#E2E6EA] overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Tiến độ checklist"
        >
          <div
            className="h-full bg-[#0E4D45] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Mobile Group Switcher */}
        <div className="mt-3.5 flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
          {groups.map((grp, idx) => {
            const done = grp.items.filter((i) => isItemDone(answers.severityByItemId[i.id])).length;
            const active = idx === groupIndex;
            return (
              <button
                key={grp.g}
                type="button"
                onClick={() => {
                  setOpenGuideId(null);
                  onGroupIndex(idx);
                }}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "border-[#0E4D45] bg-[#0E4D45] text-white"
                    : done === grp.items.length
                      ? "border-[#B7D7D0] bg-[#EAF3F1] text-[#0E4D45]"
                      : "border-[#E2E6EA] bg-white text-[#4A5560]"
                }`}
              >
                {idx + 1}. {GROUP_LABEL[grp.g]} ({done}/{grp.items.length})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Dossier Navigation Rail (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 space-y-5 sticky top-20">
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 space-y-4">
            <div>
              <p className="text-sm font-semibold text-[#11181C] truncate">
                {answers.note.trim() ||
                  `${answers.houseType === "apartment" ? "Chung cư" : "Nhà phố"} · ${cityLabel(answers.city)}`}
              </p>
              <p className="text-xs text-[#687582] mt-0.5">
                {districtLabel(answers.city, answers.districtId) || cityLabel(answers.city)} ·{" "}
                <span className="font-mono tabular-nums">{answers.areaM2} m²</span> ·{" "}
                <span className="font-mono tabular-nums">{answers.wcCount || "1"} WC</span>
              </p>
            </div>

            <div className="pt-3 border-t border-[#E2E6EA] space-y-1">
              {groups.map((grp, idx) => {
                const done = grp.items.filter((i) =>
                  isItemDone(answers.severityByItemId[i.id]),
                ).length;
                const full = done === grp.items.length;
                const active = idx === groupIndex;
                return (
                  <button
                    key={grp.g}
                    type="button"
                    onClick={() => {
                      setOpenGuideId(null);
                      onGroupIndex(idx);
                    }}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      active
                        ? "bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                        : "hover:bg-[#F7F8F9] text-[#4A5560]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono shrink-0 ${
                          full
                            ? "bg-[#0E4D45] text-white"
                            : active
                              ? "border border-[#0E4D45] text-[#0E4D45]"
                              : "border border-[#CBD2D9] text-[#687582]"
                        }`}
                      >
                        {full ? <Check className="w-3 h-3" strokeWidth={2.5} /> : idx + 1}
                      </span>
                      <span className="text-sm truncate">{GROUP_LABEL[grp.g]}</span>
                    </span>
                    <span className="font-mono text-xs text-[#687582] tabular-nums shrink-0">
                      {done}/{grp.items.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Live Findings Summary */}
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 space-y-3.5">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-[#F7F8F9] py-2 px-1">
                <p className="font-mono text-base font-semibold text-[#0E4D45] tabular-nums">
                  {liveStats.none}
                </p>
                <p className="text-[11px] text-[#4A5560]">Ổn</p>
              </div>
              <div className="rounded-lg bg-[#F7F8F9] py-2 px-1">
                <p className="font-mono text-base font-semibold text-[#B45309] tabular-nums">
                  {liveStats.light}
                </p>
                <p className="text-[11px] text-[#4A5560]">Nhẹ</p>
              </div>
              <div className="rounded-lg bg-[#F7F8F9] py-2 px-1">
                <p className="font-mono text-base font-semibold text-[#B91C1C] tabular-nums">
                  {liveStats.heavy}
                </p>
                <p className="text-[11px] text-[#4A5560]">Nặng</p>
              </div>
              <div className="rounded-lg bg-[#F7F8F9] py-2 px-1">
                <p className="font-mono text-base font-semibold text-[#475569] tabular-nums">
                  {liveStats.skip}
                </p>
                <p className="text-[11px] text-[#4A5560]">Chưa rõ</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E6EA] flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#687582]">Tạm tính</span>
              <span className="font-mono text-base font-semibold text-[#11181C] tabular-nums">
                {liveStats.preview
                  ? `${formatTrieu(liveStats.preview.p25Vnd)} – ${formatTrieu(liveStats.preview.p75Vnd)} tr`
                  : "—"}
              </span>
            </div>
          </div>
        </aside>

        {/* Right Checklist Column */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-xl border border-[#E2E6EA] overflow-hidden">
            {/* Compact Group Header */}
            <div className="px-5 sm:px-7 py-5 border-b border-[#E2E6EA] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#687582]">
                  Nhóm {groupIndex + 1}/{groups.length} · {currentDone}/{current.items.length} mục
                </p>
                <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-semibold text-[#11181C]">
                  {GROUP_LABEL[current.g]}
                </h1>
              </div>

              <button
                type="button"
                onClick={markGroupNone}
                className="min-h-[40px] px-3.5 rounded-lg border border-[#CBD2D9] bg-white hover:bg-[#F7F8F9] text-xs sm:text-sm font-medium text-[#11181C] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-4 h-4 text-[#0E4D45]" />
                <span>Cả nhóm: Ổn</span>
              </button>
            </div>

            {/* Items List */}
            <div className="divide-y divide-[#E2E6EA]">
              {items.map((item) => {
                const sev = answers.severityByItemId[item.id];
                const guide = SEVERITY_GUIDE[item.id];
                const open = openGuideId === item.id;

                return (
                  <div key={item.id} className="px-5 sm:px-7 py-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ItemIcon id={item.id} severity={sev} />
                        <h2
                          id={`item-${item.id}`}
                          className="font-sans text-base font-semibold text-[#11181C] leading-snug"
                        >
                          {item.label}
                        </h2>
                      </div>

                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`guide-${item.id}`}
                        onClick={() => toggleGuide(item.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          open
                            ? "bg-[#EAF3F1] text-[#0E4D45]"
                            : "text-[#687582] hover:text-[#0E4D45] hover:bg-[#F7F8F9]"
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{open ? "Đóng" : "Cách chấm"}</span>
                      </button>
                    </div>

                    {/* 3-Column Clickable Cue Cards Guide */}
                    {open ? (
                      <div
                        id={`guide-${item.id}`}
                        role="region"
                        aria-label={`Cách chấm: ${item.label}`}
                        className="rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {GUIDE_CARDS.map((card) => {
                            const selected = sev === card.id;
                            return (
                              <button
                                key={card.id}
                                type="button"
                                onClick={() => {
                                  setSev(item.id, card.id);
                                  setOpenGuideId(null);
                                }}
                                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                                  selected
                                    ? card.activeBorder
                                    : "border-[#E2E6EA] bg-white hover:border-[#CBD2D9]"
                                }`}
                              >
                                <span className={`text-xs font-semibold ${card.titleTone}`}>
                                  {card.label}
                                </span>
                                <span className="text-xs text-[#4A5560] leading-relaxed">
                                  {guide[card.id]}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-start gap-2 text-xs text-[#92400E]">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309]" />
                          <span>{guide.proCheck}</span>
                        </div>
                      </div>
                    ) : null}

                    {/* Clean Single-Line 4-Choice Severity Selector */}
                    <div
                      role="group"
                      aria-labelledby={`item-${item.id}`}
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                    >
                      {SEV.map((opt) => {
                        const active = sev === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSev(item.id, opt.id)}
                            className={`min-h-[44px] px-3 rounded-lg border text-sm text-center whitespace-nowrap transition-colors cursor-pointer active:scale-[0.98] ${
                              active
                                ? opt.activeClass
                                : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Footer Bar */}
            <div className="hidden lg:flex items-center justify-between gap-4 px-7 py-4 bg-[#F7F8F9] border-t border-[#E2E6EA]">
              <button
                type="button"
                onClick={goPrev}
                className="min-h-[44px] px-4 rounded-lg border border-[#CBD2D9] bg-white hover:bg-[#F1F4F6] text-sm font-medium text-[#11181C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{groupIndex === 0 ? "Thông tin căn" : "Nhóm trước"}</span>
              </button>

              <div className="flex items-center gap-4">
                {!currentComplete ? (
                  <p className="text-xs text-[#687582]">
                    Còn {current.items.length - currentDone} mục chưa chọn
                  </p>
                ) : null}
                <button
                  type="button"
                  disabled={!currentComplete}
                  onClick={goNext}
                  className="min-h-[44px] px-6 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>{groupIndex < groups.length - 1 ? "Nhóm tiếp theo" : "Xem kết quả"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Mobile Bottom Sticky Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E6EA] px-4 py-2.5">
        <div className="flex items-center gap-3 max-w-xl mx-auto">
          <button
            type="button"
            aria-label="Quay lại"
            onClick={goPrev}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#CBD2D9] bg-white flex items-center justify-center text-[#11181C] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={!currentComplete}
            onClick={goNext}
            className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] disabled:bg-[#9FB7B3] disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
          >
            <span>
              {currentComplete
                ? groupIndex < groups.length - 1
                  ? "Tiếp nhóm"
                  : "Xem kết quả"
                : `Còn ${current.items.length - currentDone} mục`}
            </span>
            {currentComplete ? <ArrowRight className="w-4 h-4" /> : null}
          </button>
        </div>
      </div>
    </div>
  );
}
