import { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { contextReady, metadataErrors, withAccess, type Answers } from "../engine/formRules";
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
  const [showExtraSpecs, setShowExtraSpecs] = useState(
    answers.wcCount !== "1" || answers.floorCount !== "1" || answers.yearBuilt.trim() !== "",
  );

  const errors = metadataErrors(answers);
  const ready = contextReady(answers);
  const areaNum = Number(String(answers.areaM2).replace(",", "."));
  const areaWarn = Number.isFinite(areaNum) && ((areaNum > 0 && areaNum < 10) || areaNum > 500);
  const districts = isSupportedCity(answers.city) ? DISTRICTS[answers.city] : [];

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

  function handleSubmit() {
    track("context_submit", {
      city: answers.city || null,
      houseType: answers.houseType || null,
      districtId: answers.districtId || null,
      access: answers.access || null,
      purpose: answers.purpose || null,
    });
    onContinue();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 lg:pb-14">
      {/* Page Header */}
      <div className="mb-8">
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
          <span className="font-medium text-[#0E4D45]">Bước 1 trên 2 · Nhà đang xem</span>
        </div>

        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-[#11181C]">
          Thông tin căn nhà
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#4A5560] max-w-2xl leading-relaxed">
          Chọn nơi ở, điều kiện vận chuyển và diện tích ước tính để áp đúng bảng đơn giá tham khảo Hà Nội hoặc TP.HCM.
        </p>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Primary Form Column */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-7 space-y-7">
          {/* City */}
          <section>
            <div className="flex items-baseline justify-between gap-2 mb-3">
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
              className="grid grid-cols-2 gap-3"
            >
              {CITY_OPTIONS.map(({ id, label }) => {
                const active = answers.city === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCity(id)}
                    className={`min-h-[48px] px-4 rounded-lg border text-sm font-medium text-left transition-colors cursor-pointer flex items-center justify-between ${
                      active
                        ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                        : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                    }`}
                  >
                    <span>{label}</span>
                    <span className="text-xs font-normal text-[#687582]">
                      {id === "hn" ? "Đơn giá HN" : "Đơn giá HCM"}
                    </span>
                  </button>
                );
              })}
            </div>
            {attempted && errors.city ? (
              <p id="city-err" role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                {errors.city}
              </p>
            ) : null}
          </section>

          {/* District */}
          {districts.length > 0 ? (
            <section className="pt-6 border-t border-[#E2E6EA]">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <label id="district-label" className="text-sm font-semibold text-[#11181C]">
                  Quận / khu vực gần đúng
                </label>
                <span className="text-xs text-[#687582]">Bắt buộc</span>
              </div>
              <div
                role="group"
                aria-labelledby="district-label"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {districts.map((d) => {
                  const active = answers.districtId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDistrict(d.id)}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-lg border text-sm text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                          : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
              {attempted && errors.districtId ? (
                <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                  {errors.districtId}
                </p>
              ) : null}
              <p className="mt-2.5 text-xs text-[#687582] leading-relaxed">
                Quận chỉ giúp gợi ý điều kiện vận chuyển / giờ thi công — không tự ý thay đổi bảng đơn giá theo từng quận.
              </p>
            </section>
          ) : null}

          {/* Access Condition */}
          <section className="pt-6 border-t border-[#E2E6EA]">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <label id="access-label" className="text-sm font-semibold text-[#11181C]">
                Điều kiện vận chuyển &amp; giờ thi công
              </label>
              <span className="text-xs text-[#687582]">Bắt buộc</span>
            </div>
            <div
              role="group"
              aria-labelledby="access-label"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {ACCESS_OPTIONS.map((opt) => {
                const active = answers.access === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange(withAccess(answers, opt.id as AccessKind))}
                    className={`min-h-[76px] p-3.5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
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
                    <span className="text-xs text-[#4A5560] leading-relaxed">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
            {attempted && errors.access ? (
              <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                {errors.access}
              </p>
            ) : null}
          </section>

          {/* House Type + Area */}
          <section className="pt-6 border-t border-[#E2E6EA] space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <label id="type-label" className="text-sm font-semibold text-[#11181C]">
                  Loại nhà
                </label>
                <span className="text-xs text-[#687582]">Bắt buộc</span>
              </div>
              <div role="group" aria-labelledby="type-label" className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["townhouse", "Nhà phố / thổ cư", "12 hạng mục"],
                    ["apartment", "Chung cư", "11 hạng mục (bỏ mái)"],
                  ] as const
                ).map(([id, label, sub]) => {
                  const active = answers.houseType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChange({ ...answers, houseType: id as HouseType })}
                      className={`min-h-[54px] px-4 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45]"
                          : "border-[#E2E6EA] bg-white text-[#11181C] hover:border-[#CBD2D9] hover:bg-[#F7F8F9]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="block text-xs text-[#687582] mt-0.5">{sub}</span>
                    </button>
                  );
                })}
              </div>
              {attempted && errors.houseType ? (
                <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                  {errors.houseType}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="area" className="block text-sm font-semibold text-[#11181C] mb-1.5">
                  Diện tích sử dụng ước tính (m²)
                </label>
                <input
                  id="area"
                  inputMode="decimal"
                  placeholder="Ví dụ: 65"
                  value={answers.areaM2}
                  onChange={(e) => onChange({ ...answers, areaM2: e.target.value })}
                  aria-invalid={attempted && !!errors.areaM2}
                  aria-describedby={
                    attempted && errors.areaM2 ? "area-err" : areaWarn ? "area-warn" : undefined
                  }
                  className={`w-full h-11 px-3.5 rounded-lg border text-sm font-mono tabular-nums bg-white text-[#11181C] placeholder:font-sans placeholder:text-[#9AA5B1] transition-colors ${
                    attempted && errors.areaM2
                      ? "border-[#B91C1C] bg-[#FEF2F2]/40"
                      : "border-[#CBD2D9] hover:border-[#9AA5B1] focus:border-[#0E4D45]"
                  }`}
                />
                {attempted && errors.areaM2 ? (
                  <p id="area-err" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {errors.areaM2}
                  </p>
                ) : null}
                {areaWarn && !errors.areaM2 ? (
                  <p id="area-warn" className="mt-1.5 text-xs text-[#B45309]">
                    Diện tích hơi bất thường. Nếu đúng thực tế bạn vẫn có thể tiếp tục.
                  </p>
                ) : null}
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
                  className="w-full h-11 px-3.5 rounded-lg border border-[#CBD2D9] hover:border-[#9AA5B1] focus:border-[#0E4D45] text-sm bg-white text-[#11181C] placeholder:text-[#9AA5B1] transition-colors"
                />
              </div>
            </div>

            {/* Collapsible Optional Structural Specs supported by estimate engine */}
            <div className="pt-2">
              <button
                type="button"
                aria-expanded={showExtraSpecs}
                onClick={() => setShowExtraSpecs((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D45] hover:text-[#0A3A34] cursor-pointer"
              >
                <span>Chi tiết kỹ thuật thêm (số WC, số tầng, năm xây)</span>
                {showExtraSpecs ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showExtraSpecs ? (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-lg bg-[#F7F8F9] border border-[#E2E6EA]">
                  <div>
                    <label htmlFor="wcCount" className="block text-xs font-semibold text-[#11181C] mb-1.5">
                      Số phòng WC (1–6)
                    </label>
                    <input
                      id="wcCount"
                      type="number"
                      min={1}
                      max={6}
                      value={answers.wcCount}
                      onChange={(e) => onChange({ ...answers, wcCount: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD2D9] bg-white text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="floorCount" className="block text-xs font-semibold text-[#11181C] mb-1.5">
                      {answers.houseType === "apartment" ? "Tầng căn hộ" : "Số tầng"}
                    </label>
                    <input
                      id="floorCount"
                      type="number"
                      min={1}
                      max={60}
                      value={answers.floorCount}
                      onChange={(e) => onChange({ ...answers, floorCount: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD2D9] bg-white text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="yearBuilt" className="block text-xs font-semibold text-[#11181C] mb-1.5">
                      Năm xây (nếu biết)
                    </label>
                    <input
                      id="yearBuilt"
                      inputMode="numeric"
                      placeholder="VD: 2005"
                      value={answers.yearBuilt}
                      onChange={(e) => onChange({ ...answers, yearBuilt: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-[#CBD2D9] bg-white text-sm font-mono tabular-nums placeholder:font-sans placeholder:text-[#9AA5B1]"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        {/* Right Column: Buyer Situation (Optional) + Summary Rail */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#11181C]">
                Hoàn cảnh của bạn
              </h2>
              <p className="text-xs sm:text-sm text-[#4A5560] mt-1 leading-relaxed">
                Tuỳ chọn — tối đa 4 câu. Giúp phân tách hạng mục cần làm trước khi dọn vào và gợi ý cách nói chuyện với chủ nhà / môi giới.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#11181C] mb-2">Mục đích mua</p>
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
                      className={`min-h-[40px] px-3 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
                <p className="text-xs font-semibold text-[#11181C] mb-2">Ngân sách còn lại sau mua</p>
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
                      className={`min-h-[40px] px-2.5 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
                <p className="text-xs font-semibold text-[#11181C] mb-2">Khi cần xong / dọn vào</p>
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
                      className={`min-h-[40px] px-3 rounded-lg border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
                <p className="text-xs font-semibold text-[#11181C] mb-2">Thế thương lượng</p>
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

          {/* Desktop Action & Live Summary Panel */}
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#687582]">Khu vực</span>
                <span className="font-medium text-[#11181C] text-right truncate">
                  {answers.city
                    ? `${cityLabel(answers.city)}${
                        answers.districtId ? ` · ${districtLabel(answers.city, answers.districtId)}` : ""
                      }`
                    : "Chưa chọn"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#687582]">Diện tích &amp; loại nhà</span>
                <span className="font-medium text-[#11181C] tabular-nums">
                  {answers.areaM2 ? `${answers.areaM2} m²` : "—"} ·{" "}
                  {answers.houseType === "townhouse"
                    ? "Nhà phố"
                    : answers.houseType === "apartment"
                      ? "Chung cư"
                      : "—"}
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
                Vui lòng điền đủ các mục bắt buộc ở khung bên trái để tiếp tục.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
