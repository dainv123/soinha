import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, RotateCcw, Scale, Trash2 } from "lucide-react";
import { track } from "../analytics/track";
import { formatTrieu } from "../engine/estimate";
import type { SavedHome } from "../engine/savedHomes";
import { CompareHomesModal } from "../components/CompareHomesModal";

const HERO_IMAGE = "/src/assets/images/hero_vietnam_renovation_1797070077456.jpg";

export function LandingPage({
  brokenLink,
  resumeOffer,
  savedHomes,
  onResume,
  onDiscardResume,
  onStart,
  onOpenSaved,
  onDeleteSaved,
  onUpdateSavedAskingPrice,
}: {
  brokenLink: boolean;
  resumeOffer: boolean;
  savedHomes: SavedHome[];
  onResume: () => void;
  onDiscardResume: () => void;
  onStart: () => void;
  onOpenSaved: (home: SavedHome) => void;
  onDeleteSaved: (id: string) => void;
  onUpdateSavedAskingPrice: (id: string, askingPriceTy: number | undefined) => void;
}) {
  const [openTrust, setOpenTrust] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    track("landing_view", {
      utm: new URLSearchParams(window.location.search).get("utm_source"),
    });
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 space-y-12 lg:space-y-16">
      {brokenLink ? (
        <div
          role="alert"
          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          Không mở được link kết quả. Bạn có thể bắt đầu ước tính mới hoặc nhờ người gửi kiểm tra lại đường dẫn.
        </div>
      ) : null}

      {resumeOffer ? (
        <div
          role="region"
          aria-label="Tiếp tục bản nháp"
          className="rounded-xl border border-[#B7D7D0] bg-[#EAF3F1]/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <p className="text-sm font-semibold text-[#0E4D45]">Bạn còn một bản kiểm tra chưa hoàn thành</p>
            <p className="text-sm text-[#355A54] mt-0.5">
              Bản nháp gần nhất vẫn được lưu tạm trên trình duyệt này để bạn chấm tiếp.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResume}
              className="min-h-[42px] px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Tiếp tục bản nháp
            </button>
            <button
              type="button"
              onClick={onDiscardResume}
              className="min-h-[42px] px-3.5 rounded-lg border border-[#B7D7D0] bg-white hover:bg-[#F7F8F9] text-[#0E4D45] text-sm font-medium whitespace-nowrap transition-colors cursor-pointer"
            >
              Bỏ nháp
            </button>
          </div>
        </div>
      ) : null}

      {/* Editorial 2-column Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-medium text-[#4A5560] flex flex-wrap items-center gap-2">
            <span>Hà Nội &amp; TP.HCM</span>
            <span aria-hidden="true">·</span>
            <span>Nhà phố &amp; chung cư cũ</span>
            <span aria-hidden="true">·</span>
            <span>Không cần tài khoản</span>
          </p>

          <h1
            id="main"
            tabIndex={-1}
            className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#11181C] leading-[1.18]"
          >
            Khoảng chi phí sửa nhà trước khi đặt cọc
          </h1>

          <p className="mt-4 text-base sm:text-[17px] text-[#4A5560] leading-relaxed max-w-xl">
            Chấm nhanh hiện trạng theo 12 hạng mục dễ phát sinh tiền nhất, nhận khoảng chi phí tham khảo theo đơn giá thực tế, đối chiếu với báo giá thợ và sao chép link gửi người thân hoặc môi giới.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                track("landing_cta_click");
                onStart();
              }}
              className="min-h-[48px] px-6 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-sm sm:text-base font-medium inline-flex items-center justify-center gap-2.5 whitespace-nowrap transition-colors cursor-pointer active:scale-[0.99]"
            >
              <span>Bắt đầu ước tính</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <span className="text-sm text-[#687582]">
              Thực hiện trong 3–6 phút · Lưu trực tiếp trên máy
            </span>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E2E6EA]">
            <button
              type="button"
              aria-expanded={openTrust}
              onClick={() => setOpenTrust((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E4D45] hover:text-[#0A3A34] transition-colors cursor-pointer"
            >
              <span>Không phải báo giá thợ · Không thay kiểm tra pháp lý</span>
              {openTrust ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>
            {openTrust ? (
              <p className="mt-3 text-sm text-[#4A5560] leading-relaxed">
                Số liệu trên công cụ là khoảng chi phí tham khảo tính từ mức hiện trạng bạn tự quan sát và bảng đơn giá sửa chữa công bố tại Hà Nội / TP.HCM. Kết quả giúp bạn chuẩn bị ngân sách và đặt câu hỏi đúng khi thương lượng — không thay khảo sát thực địa của thợ, kiểm định kết cấu hay đối chiếu sổ đỏ trước khi đặt cọc.
              </p>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full aspect-[4/3] lg:aspect-auto lg:h-full rounded-xl overflow-hidden border border-[#E2E6EA] bg-[#EEF1F3] relative">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Không gian nhà phố Việt Nam cải tạo hiện đại với bản vẽ mặt bằng và thước đo trên bàn gỗ"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#EAF3F1] text-[#0E4D45]">
                <p className="font-display text-xl font-semibold">Hồ sơ kiểm tra hiện trạng</p>
                <p className="text-sm text-[#355A54] mt-2 max-w-xs">
                  12 hạng mục trọng yếu cho nhà phố và chung cư cũ tại Hà Nội &amp; TP.HCM
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <section aria-labelledby="how-it-works-heading" className="pt-8 border-t border-[#E2E6EA]">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
          <h2 id="how-it-works-heading" className="font-display text-xl sm:text-2xl font-semibold text-[#11181C]">
            Quy trình 3 bước khi đi xem nhà
          </h2>
          <p className="text-sm text-[#687582]">
            Hoạt động cả khi mất sóng trong hẻm hoặc tầng hầm
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <div className="bg-white rounded-xl border border-[#E2E6EA] p-6">
            <p className="font-mono text-xs font-medium text-[#0E4D45] tabular-nums">01</p>
            <h3 className="mt-2 text-base font-semibold text-[#11181C]">
              Thông tin căn &amp; điều kiện vào nhà
            </h3>
            <p className="mt-2 text-sm text-[#4A5560] leading-relaxed">
              Chọn thành phố, diện tích và độ khó vận chuyển vật tư (hẻm nhỏ, giờ xe hoặc nội quy chung cư) cùng hoàn cảnh mua của bạn.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E2E6EA] p-6">
            <p className="font-mono text-xs font-medium text-[#0E4D45] tabular-nums">02</p>
            <h3 className="mt-2 text-base font-semibold text-[#11181C]">
              Chấm 4 nhóm hiện trạng thực tế
            </h3>
            <p className="mt-2 text-sm text-[#4A5560] leading-relaxed">
              Đi qua Kết cấu &amp; thấm, Điện &amp; nước, Hoàn thiện và Bếp &amp; WC với hướng dẫn phân biệt rõ mức Ổn, Nhẹ, Nặng.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E2E6EA] p-6">
            <p className="font-mono text-xs font-medium text-[#0E4D45] tabular-nums">03</p>
            <h3 className="mt-2 text-base font-semibold text-[#11181C]">
              Khoảng chi phí &amp; so báo giá thợ
            </h3>
            <p className="mt-2 text-sm text-[#4A5560] leading-relaxed">
              Nhận khoảng tiền P25–P75, danh sách hạng mục cần làm trước khi dọn vào, công cụ đối chiếu báo giá thợ và link chia sẻ Zalo.
            </p>
          </div>
        </div>
      </section>

      {/* Saved Homes Ledger (Local Device) */}
      {savedHomes.length > 0 ? (
        <section aria-labelledby="saved-homes-heading" className="pt-8 border-t border-[#E2E6EA]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-baseline gap-2.5">
              <h2 id="saved-homes-heading" className="font-display text-xl font-semibold text-[#11181C]">
                Các căn đã lưu trên thiết bị này
              </h2>
              <span className="text-xs text-[#687582] tabular-nums">
                ({savedHomes.length} căn)
              </span>
            </div>

            {savedHomes.length >= 2 ? (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="min-h-[38px] px-3.5 rounded-lg border border-[#0E4D45] bg-[#EAF3F1] hover:bg-[#DCECE8] text-[#0E4D45] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Scale className="w-4 h-4 shrink-0" />
                <span>So sánh các căn</span>
              </button>
            ) : null}
          </div>

          <div className="bg-white rounded-xl border border-[#E2E6EA] divide-y divide-[#E2E6EA] overflow-hidden">
            {savedHomes.map((home) => (
              <div
                key={home.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#F7F8F9] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenSaved(home)}
                  className="text-left flex-1 min-w-0 cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#11181C] truncate">{home.title}</p>
                  <p className="text-xs text-[#687582] mt-0.5 flex flex-wrap items-center gap-2">
                    <span>{home.subtitle}</span>
                    {home.askingPriceTy ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#11181C]">
                          Rao {home.askingPriceTy.toLocaleString("vi-VN")} tỷ
                        </span>
                      </>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(home.savedAt).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </span>
                  </p>
                </button>
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSaved(home)}
                    className="font-mono text-sm font-semibold text-[#0E4D45] tabular-nums whitespace-nowrap hover:underline cursor-pointer"
                  >
                    {formatTrieu(home.p25Vnd)} – {formatTrieu(home.p75Vnd)} triệu
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSaved(home.id)}
                    aria-label={`Xóa ${home.title}`}
                    className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#687582] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {compareOpen && savedHomes.length >= 2 ? (
        <CompareHomesModal
          homes={savedHomes}
          onUpdateAskingPrice={onUpdateSavedAskingPrice}
          onOpenHome={onOpenSaved}
          onClose={() => setCompareOpen(false)}
        />
      ) : null}
    </div>
  );
}
