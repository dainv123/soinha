import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { contextReady, metadataErrors, parseYear, withAccess, type Answers } from "../engine/formRules";
import { track } from "../analytics/track";
import type { City, HouseType } from "../data/catalog";
import {
  ACCESS_OPTIONS,
  CITY_OPTIONS,
  DISTRICTS,
  cityLabel,
  districtLabel,
  isSupportedCity,
  type AccessKind,
} from "../data/locations";

function buildYearEras(currentYear: number) {
  return [
    {
      id: "over45",
      label: "Trên 45 năm",
      hint: `Trước ${currentYear - 45} · +12%`,
      value: String(Math.max(1950, currentYear - 50)),
      match: (age: number) => age > 45,
    },
    {
      id: "26_45",
      label: "25–45 năm",
      hint: `${currentYear - 45}–${currentYear - 26} · +6%`,
      value: String(currentYear - 35),
      match: (age: number) => age > 25 && age <= 45,
    },
    {
      id: "11_25",
      label: "10–25 năm",
      hint: `${currentYear - 25}–${currentYear - 11} · +2%`,
      value: String(currentYear - 17),
      match: (age: number) => age > 10 && age <= 25,
    },
    {
      id: "under10",
      label: "Dưới 10 năm",
      hint: `Từ ${currentYear - 10} · Chuẩn`,
      value: String(currentYear - 5),
      match: (age: number) => age <= 10,
    },
  ] as const;
}

const WC_CHOICES = ["1", "2", "3", "4", "5", "6"] as const;

export function ContextPage({
  answers,
  attempted,
  onBack,
  onChange,
  onContinue,
}: {
  answers: Answers;
  attempted: boolean;
  onBack: () => void;
  onChange: (next: Answers) => void;
  onContinue: () => void;
}) {
  const errors = metadataErrors(answers);
  const ready = contextReady(answers);
  const areaNum = Number(String(answers.areaM2).replace(",", "."));
  const areaWarn = Number.isFinite(areaNum) && ((areaNum > 0 && areaNum < 10) || areaNum > 500);
  const districts = isSupportedCity(answers.city) ? DISTRICTS[answers.city] : [];
  const currentYear = new Date().getFullYear();
  const yearEras = buildYearEras(currentYear);
  const parsedYear = parseYear(answers.yearBuilt, currentYear);
  const houseAge = typeof parsedYear === "number" ? Math.max(0, currentYear - parsedYear) : null;
  const activeEraId =
    houseAge !== null ? yearEras.find((e) => e.match(houseAge))?.id ?? "" : "";

  function setCity(city: City) {
    onChange({
      ...answers,
      city,
      districtId: "",
      access: answers.access,
    });
  }

  function setDistrict(districtId: string) {
    const d = districts.find((x) => x.id === districtId);
    let next = { ...answers, districtId };
    if (d?.accessHint && !answers.access) {
      next = withAccess(next, d.accessHint);
    }
    onChange(next);
  }

  function scrollToFirstMissingField(currentErrors: ReturnType<typeof metadataErrors>) {
    const fieldTargets: {
      key: keyof ReturnType<typeof metadataErrors>;
      sectionId: string;
      focusId: string;
    }[] = [
      { key: "city", sectionId: "field-city", focusId: "city-group" },
      { key: "districtId", sectionId: "field-district", focusId: "district-select" },
      { key: "access", sectionId: "field-access", focusId: "access-group" },
      { key: "houseType", sectionId: "field-houseType", focusId: "type-group" },
      { key: "areaM2", sectionId: "field-area", focusId: "area" },
    ];

    const firstMissing = fieldTargets.find((item) => Boolean(currentErrors[item.key]));
    if (!firstMissing) return;

    requestAnimationFrame(() => {
      const sectionEl = document.getElementById(firstMissing.sectionId);
      sectionEl?.scrollIntoView({ behavior: "smooth", block: "center" });

      const focusEl = document.getElementById(firstMissing.focusId);
      if (focusEl instanceof HTMLElement) {
        focusEl.focus({ preventScroll: true });
      }
    });
  }

  function handleSubmit() {
    track("context_submit", {
      city: answers.city || null,
      houseType: answers.houseType || null,
      districtId: answers.districtId || null,
      access: answers.access || null,
      purpose: answers.purpose || null,
    });
    const currentErrors = metadataErrors(answers);
    onContinue();
    if (Object.keys(currentErrors).length > 0) {
      scrollToFirstMissingField(currentErrors);
    }
  }

  const currentDistrictLabel = districtLabel(answers.city, answers.districtId);
  const districtInList = districts.some((d) => d.id === answers.districtId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 lg:pb-14">
      {/* Page Header */}
      <div className="mb-7">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-[#4A5560]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-[#4A5560] hover:text-[#11181C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Trang đầu</span>
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#0E4D45]">Bước 1/2 · Nhà đang xem</span>
        </div>

        <h1 className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold text-[#11181C]">
          Thông tin căn nhà
        </h1>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Primary Form Column */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-6">
          {/* City + District row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <section id="field-city" className="scroll-mt-24">
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <label id="city-label" className="text-sm font-semibold text-[#11181C]">
                  Thành phố
                </label>
                <span className="text-xs text-[#687582]">Bắt buộc</span>
              </div>
              <div
                id="city-group"
                role="group"
                tabIndex={-1}
                aria-labelledby="city-label"
                className="grid grid-cols-2 gap-2.5"
              >
                {CITY_OPTIONS.map(({ id, label }) => {
                  const active = answers.city === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCity(id)}
                      className={`min-h-[44px] px-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {attempted && errors.city ? (
                <p id="city-err" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.city}
                </p>
              ) : null}
            </section>

            {/* District Dropdown */}
            <section id="field-district" className="scroll-mt-24">
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <label htmlFor="district-select" className="text-sm font-semibold text-[#11181C]">
                  Quận / huyện
                </label>
                <span className="text-xs text-[#687582]">Bắt buộc</span>
              </div>
              <div className="relative">
                <select
                  id="district-select"
                  disabled={!answers.city}
                  value={answers.districtId}
                  onChange={(e) => setDistrict(e.target.value)}
                  aria-invalid={attempted && !!errors.districtId}
                  className={`w-full h-12 sm:h-11 pl-3.5 pr-9 rounded-lg border text-base sm:text-sm appearance-none bg-white transition-colors cursor-pointer disabled:bg-[#F7F8F9] disabled:text-[#9AA5B1] disabled:cursor-not-allowed ${
                    attempted && errors.districtId
                      ? "border-[#B91C1C] bg-[#FEF2F2]/40 text-[#11181C]"
                      : "border-[#CBD2D9] hover:border-[#9AA5B1] focus:border-[#0E4D45] text-[#11181C]"
                  }`}
                >
                  <option value="">
                    {answers.city ? "Chọn quận / huyện…" : "Chọn thành phố trước"}
                  </option>
                  {!districtInList && answers.districtId && currentDistrictLabel ? (
                    <option value={answers.districtId}>{currentDistrictLabel}</option>
                  ) : null}
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[#687582] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
              {attempted && errors.districtId ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.districtId}
                </p>
              ) : null}
            </section>
          </div>

          {/* Access Condition */}
          <section id="field-access" className="pt-5 border-t border-[#E2E6EA] scroll-mt-24">
            <div className="flex items-baseline justify-between gap-2 mb-2.5">
              <label id="access-label" className="text-sm font-semibold text-[#11181C]">
                Điều kiện vận chuyển &amp; thi công
              </label>
              <span className="text-xs text-[#687582]">Bắt buộc</span>
            </div>
            <div
              id="access-group"
              role="group"
              tabIndex={-1}
              aria-labelledby="access-label"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {ACCESS_OPTIONS.map((opt) => {
                const active = answers.access === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange(withAccess(answers, opt.id as AccessKind))}
                    className={`min-h-[64px] px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                      active
                        ? "border-[#0E4D45] bg-[#EAF3F1]"
                        : "border-[#E2E6EA] bg-white hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-semibold leading-snug ${
                          active ? "text-[#0E4D45]" : "text-[#11181C]"
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#687582] whitespace-nowrap shrink-0 tabular-nums">
                        {opt.factorNote}
                      </span>
                    </div>
                    <span className="text-xs text-[#4A5560]">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
            {attempted && errors.access ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                {errors.access}
              </p>
            ) : null}
          </section>

          {/* House Type + Area + WC + Apartment Floor */}
          <section className="pt-5 border-t border-[#E2E6EA] space-y-5">
            <div id="field-houseType" className="scroll-mt-24">
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <label id="type-label" className="text-sm font-semibold text-[#11181C]">
                  Loại nhà
                </label>
                <span className="text-xs text-[#687582]">Bắt buộc</span>
              </div>
              <div
                id="type-group"
                role="group"
                tabIndex={-1}
                aria-labelledby="type-label"
                className="grid grid-cols-2 gap-2.5"
              >
                {(
                  [
                    ["townhouse", "Nhà phố / thổ cư", "12 hạng mục"],
                    ["apartment", "Chung cư", "11 hạng mục"],
                  ] as const
                ).map(([id, label, sub]) => {
                  const active = answers.houseType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange({ ...answers, houseType: id as HouseType })}
                      className={`min-h-[50px] px-3.5 py-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-center sm:justify-between gap-2 ${
                        active
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45]"
                          : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                      }`}
                    >
                      <span className="text-sm font-semibold">{label}</span>
                      <span className="text-xs text-[#687582] whitespace-nowrap hidden sm:inline">
                        {sub}
                      </span>
                    </button>
                  );
                })}
              </div>
              {attempted && errors.houseType ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.houseType}
                </p>
              ) : null}
            </div>

            {/* Area + WC Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div id="field-area" className="scroll-mt-24">
                <label htmlFor="area" className="block text-sm font-semibold text-[#11181C] mb-1.5">
                  {answers.houseType === "townhouse"
                    ? "Tổng diện tích sàn (m²)"
                    : "Diện tích sử dụng (m²)"}
                </label>
                <input
                  id="area"
                  inputMode="decimal"
                  placeholder={answers.houseType === "townhouse" ? "VD: 120" : "VD: 65"}
                  value={answers.areaM2}
                  onChange={(e) => onChange({ ...answers, areaM2: e.target.value })}
                  aria-invalid={attempted && !!errors.areaM2}
                  aria-describedby={
                    attempted && errors.areaM2 ? "area-err" : areaWarn ? "area-warn" : "area-tip"
                  }
                  className={`w-full h-12 sm:h-11 px-3.5 rounded-lg border text-base sm:text-sm font-mono tabular-nums bg-white text-[#11181C] placeholder:font-sans placeholder:text-[#9AA5B1] transition-colors ${
                    attempted && errors.areaM2
                      ? "border-[#B91C1C] bg-[#FEF2F2]/40"
                      : "border-[#CBD2D9] hover:border-[#9AA5B1] focus:border-[#0E4D45]"
                  }`}
                />
                {attempted && errors.areaM2 ? (
                  <p id="area-err" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {errors.areaM2}
                  </p>
                ) : areaWarn ? (
                  <p id="area-warn" className="mt-1.5 text-xs text-[#B45309]">
                    Diện tích hơi bất thường — nếu đúng thực tế bạn vẫn có thể tiếp tục.
                  </p>
                ) : answers.houseType === "townhouse" ? (
                  <p id="area-tip" className="mt-1.5 text-xs text-[#687582]">
                    Cộng các tầng (VD: đất 40 m² × 3 tầng = 120 m²).
                  </p>
                ) : null}
              </div>

              <div>
                <p id="wc-label" className="text-sm font-semibold text-[#11181C] mb-1.5">
                  Số phòng WC
                </p>
                <div
                  role="group"
                  aria-labelledby="wc-label"
                  className="grid grid-cols-6 gap-1.5"
                >
                  {WC_CHOICES.map((num) => {
                    const active = (answers.wcCount || "1") === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange({ ...answers, wcCount: num })}
                        className={`h-11 rounded-lg border font-mono text-sm tabular-nums transition-colors cursor-pointer ${
                          active
                            ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                            : "border-[#CBD2D9] bg-white text-[#11181C] hover:bg-[#F7F8F9]"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-[#687582]">
                  Tính vào mục điện nước, thấm &amp; thiết bị WC.
                </p>
              </div>
            </div>

            {/* Apartment Floor (only relevant for apartment >= 8) + Year Built Era */}
            <div className="space-y-4 pt-1">
              {answers.houseType === "apartment" ? (
                <div className="sm:max-w-[240px]">
                  <label htmlFor="floorCount" className="block text-sm font-semibold text-[#11181C] mb-1.5">
                    Tầng căn hộ <span className="font-normal text-[#687582]">(tuỳ chọn)</span>
                  </label>
                  <input
                    id="floorCount"
                    type="number"
                    min={1}
                    max={60}
                    value={answers.floorCount}
                    onChange={(e) => onChange({ ...answers, floorCount: e.target.value })}
                    className="w-full h-12 sm:h-10 px-3.5 rounded-lg border border-[#CBD2D9] focus:border-[#0E4D45] bg-white text-base sm:text-sm font-mono tabular-nums"
                  />
                  <p className="mt-1 text-xs text-[#687582]">Tầng ≥ 8 cộng +4% chi phí vận chuyển.</p>
                </div>
              ) : null}

              <div>
                <p id="year-label" className="text-sm font-semibold text-[#11181C] mb-2">
                  Tuổi nhà ước chừng <span className="font-normal text-[#687582]">(tuỳ chọn)</span>
                </p>
                <div
                  role="group"
                  aria-labelledby="year-label"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  {yearEras.map((era) => {
                    const active = activeEraId === era.id;
                    return (
                      <button
                        key={era.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChange({ ...answers, yearBuilt: active ? "" : era.value })
                        }
                        className={`min-h-[48px] px-2.5 py-1.5 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                          active
                            ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                            : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                        }`}
                      >
                        <span className="text-xs sm:text-sm leading-tight whitespace-nowrap">
                          {era.label}
                        </span>
                        <span className="font-mono text-[10px] font-normal text-[#687582] tabular-nums whitespace-nowrap">
                          {era.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="note" className="block text-sm font-semibold text-[#11181C] mb-1.5">
                  Ghi chú căn <span className="font-normal text-[#687582]">(tuỳ chọn)</span>
                </label>
                <input
                  id="note"
                  value={answers.note}
                  maxLength={80}
                  placeholder="Ví dụ: Nhà hẻm 4m Quận 3"
                  onChange={(e) => onChange({ ...answers, note: e.target.value })}
                  className="w-full h-12 sm:h-10 px-3.5 rounded-lg border border-[#CBD2D9] hover:border-[#9AA5B1] focus:border-[#0E4D45] text-base sm:text-sm bg-white text-[#11181C] placeholder:text-[#9AA5B1] transition-colors"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Buyer Situation (Optional) + Summary Rail */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#11181C]">
                Hoàn cảnh của bạn
              </h2>
              <span className="text-xs text-[#687582]">Tuỳ chọn</span>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#11181C] mb-1.5">Mục đích</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["live", "Để ở"],
                      ["rent", "Cho thuê"],
                      ["resell", "Bán lại"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={answers.purpose === id}
                      onClick={() =>
                        onChange({ ...answers, purpose: answers.purpose === id ? "" : id })
                      }
                      className={`min-h-[40px] px-2.5 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        answers.purpose === id
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9] hover:text-[#11181C]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#11181C] mb-1.5">Ngân sách sửa còn lại</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ["tight", "Eo hẹp"],
                      ["ok", "Vừa đủ"],
                      ["flex", "Linh hoạt"],
                      ["unknown", "Chưa rõ"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={answers.budgetBand === id}
                      onClick={() =>
                        onChange({ ...answers, budgetBand: answers.budgetBand === id ? "" : id })
                      }
                      className={`min-h-[40px] px-2 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        answers.budgetBand === id
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9] hover:text-[#11181C]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#11181C] mb-1.5">Khi cần xong</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["asap", "Sớm (vài tuần)"],
                      ["months", "Vài tháng"],
                      ["flexible", "Linh hoạt"],
                      ["unknown", "Chưa rõ"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={answers.timeline === id}
                      onClick={() =>
                        onChange({ ...answers, timeline: answers.timeline === id ? "" : id })
                      }
                      className={`min-h-[40px] px-2.5 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        answers.timeline === id
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9] hover:text-[#11181C]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#11181C] mb-1.5">Thế thương lượng</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["negotiating", "Còn thương lượng"],
                      ["deposited", "Đã đặt cọc"],
                      ["undecided", "Chưa quyết"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={answers.dealStage === id}
                      onClick={() =>
                        onChange({ ...answers, dealStage: answers.dealStage === id ? "" : id })
                      }
                      className={`min-h-[40px] px-2 rounded-lg border text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                        answers.dealStage === id
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9] hover:text-[#11181C]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action & Live Summary Panel */}
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#687582]">Khu vực</span>
                <span className="font-medium text-[#11181C] text-right truncate">
                  {answers.city
                    ? `${cityLabel(answers.city)}${
                        currentDistrictLabel ? ` · ${currentDistrictLabel}` : ""
                      }`
                    : "Chưa chọn"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#687582]">Thông số</span>
                <span className="font-medium text-[#11181C] tabular-nums">
                  {answers.areaM2 ? `${answers.areaM2} m²` : "—"} · {answers.wcCount || "1"} WC
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className="w-full min-h-[48px] px-5 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-sm sm:text-base font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.99]"
            >
              <span>Tiếp tục kiểm tra hiện trạng</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {!ready && attempted ? (
              <p className="text-xs text-[#B91C1C] text-center">
                Vui lòng điền các trường bắt buộc được đánh dấu.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
