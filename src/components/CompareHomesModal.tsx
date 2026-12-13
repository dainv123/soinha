import { useMemo, useState } from "react";
import { AlertTriangle, Check, ExternalLink } from "lucide-react";
import { DrawerModal } from "./DrawerModal";
import { estimate, formatTrieu } from "../engine/estimate";
import {
  formatTyFromVnd,
  parseAskingPriceTy,
  type SavedHome,
} from "../engine/savedHomes";

export function CompareHomesModal({
  homes,
  onUpdateAskingPrice,
  onOpenHome,
  onClose,
}: {
  homes: SavedHome[];
  onUpdateAskingPrice: (id: string, askingPriceTy: number | undefined) => void;
  onOpenHome: (home: SavedHome) => void;
  onClose: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    homes.slice(0, 3).map((h) => h.id),
  );
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const h of homes) {
      map[h.id] = h.askingPriceTy ? String(h.askingPriceTy).replace(".", ",") : "";
    }
    return map;
  });

  function toggleHome(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length <= 2 ? prev : prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  const compared = useMemo(() => {
    return homes
      .filter((h) => selectedIds.includes(h.id))
      .map((home) => {
        const res = estimate(home.answers);
        const heavyCount = Object.values(home.answers.severityByItemId).filter(
          (s) => s === "heavy",
        ).length;
        const lightCount = Object.values(home.answers.severityByItemId).filter(
          (s) => s === "light",
        ).length;
        const askingVnd = home.askingPriceTy ? Math.round(home.askingPriceTy * 1_000_000_000) : null;
        const totalLowVnd = askingVnd !== null ? askingVnd + res.p25Vnd : null;
        const totalHighVnd = askingVnd !== null ? askingVnd + res.p75Vnd : null;
        const midTotalVnd =
          totalLowVnd !== null && totalHighVnd !== null ? (totalLowVnd + totalHighVnd) / 2 : null;
        return {
          home,
          res,
          heavyCount,
          lightCount,
          askingVnd,
          totalLowVnd,
          totalHighVnd,
          midTotalVnd,
        };
      });
  }, [homes, selectedIds]);

  const lowestRepairMid = useMemo(() => {
    if (compared.length < 2) return null;
    let bestId = compared[0].home.id;
    let bestVal = (compared[0].res.p25Vnd + compared[0].res.p75Vnd) / 2;
    for (const c of compared.slice(1)) {
      const val = (c.res.p25Vnd + c.res.p75Vnd) / 2;
      if (val < bestVal) {
        bestVal = val;
        bestId = c.home.id;
      }
    }
    return bestId;
  }, [compared]);

  const lowestAllInId = useMemo(() => {
    const withPrice = compared.filter((c) => c.midTotalVnd !== null);
    if (withPrice.length < 2) return null;
    let best = withPrice[0];
    for (const c of withPrice.slice(1)) {
      if ((c.midTotalVnd ?? Infinity) < (best.midTotalVnd ?? Infinity)) {
        best = c;
      }
    }
    return best.home.id;
  }, [compared]);

  return (
    <DrawerModal
      title="So sánh các căn đã lưu"
      subtitle="Nhập thêm giá rao bán (tỷ đồng) để xem tổng tiền thực bỏ ra = Giá mua + Ước tính sửa chữa."
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Home selector strip if > 2 saved homes */}
        {homes.length > 2 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#11181C]">
              Chọn căn muốn đặt cạnh nhau (tối đa 4 căn)
            </p>
            <div className="flex flex-wrap gap-2">
              {homes.map((h) => {
                const active = selectedIds.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleHome(h.id)}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? "border-[#0E4D45] bg-[#EAF3F1] text-[#0E4D45] font-semibold"
                        : "border-[#E2E6EA] bg-white text-[#4A5560] hover:border-[#CBD2D9]"
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5 shrink-0" /> : null}
                    <span className="truncate max-w-[180px]">{h.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Side-by-side comparison cards */}
        <div className="space-y-3">
          {compared.map((item) => {
            const isBestAllIn = lowestAllInId === item.home.id;
            const isLowestRepair = !lowestAllInId && lowestRepairMid === item.home.id;
            return (
              <div
                key={item.home.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  isBestAllIn || isLowestRepair
                    ? "border-[#0E4D45] bg-[#EAF3F1]/35"
                    : "border-[#E2E6EA] bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#11181C] truncate">
                        {item.home.title}
                      </h3>
                      {isBestAllIn ? (
                        <span className="text-[11px] font-semibold text-[#0E4D45] bg-[#EAF3F1] border border-[#0E4D45]/25 px-2 py-0.5 rounded-md whitespace-nowrap">
                          Tổng tiền thấp nhất
                        </span>
                      ) : isLowestRepair ? (
                        <span className="text-[11px] font-semibold text-[#0E4D45] bg-[#EAF3F1] border border-[#0E4D45]/25 px-2 py-0.5 rounded-md whitespace-nowrap">
                          Sửa nhẹ nhất
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#687582] mt-0.5">{item.home.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHome(item.home);
                    }}
                    className="text-xs font-medium text-[#0E4D45] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>Mở báo cáo</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-2.5">
                    <p className="text-[#687582]">Ước tính sửa</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#0E4D45] tabular-nums">
                      {formatTrieu(item.res.p25Vnd)} – {formatTrieu(item.res.p75Vnd)} tr
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-2.5">
                    <p className="text-[#687582]">Hiện trạng</p>
                    <p className="mt-0.5 font-medium text-[#11181C] tabular-nums">
                      {item.heavyCount} nặng · {item.lightCount} nhẹ
                    </p>
                  </div>

                  <div className="col-span-2 sm:col-span-1 rounded-lg bg-[#F7F8F9] border border-[#E2E6EA] p-2.5">
                    <label
                      htmlFor={`ask-${item.home.id}`}
                      className="block text-[#687582] mb-1"
                    >
                      Giá rao bán (tỷ đ)
                    </label>
                    <input
                      id={`ask-${item.home.id}`}
                      inputMode="decimal"
                      placeholder="VD: 4,2"
                      value={draftPrices[item.home.id] ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftPrices((prev) => ({ ...prev, [item.home.id]: val }));
                        onUpdateAskingPrice(item.home.id, parseAskingPriceTy(val));
                      }}
                      className="w-full h-10 sm:h-8 px-2.5 rounded border border-[#CBD2D9] focus:border-[#0E4D45] bg-white font-mono text-base sm:text-xs text-[#11181C] tabular-nums"
                    />
                  </div>
                </div>

                {/* Total All-In Row */}
                {item.totalLowVnd !== null && item.totalHighVnd !== null ? (
                  <div className="pt-2.5 border-t border-[#E2E6EA] flex items-baseline justify-between gap-3 text-xs sm:text-sm">
                    <span className="text-[#4A5560] font-medium">
                      Tổng thực dự kiến (Mua + Sửa):
                    </span>
                    <span className="font-mono font-semibold text-[#11181C] tabular-nums whitespace-nowrap">
                      {formatTyFromVnd(item.totalLowVnd)} – {formatTyFromVnd(item.totalHighVnd)} tỷ đ
                    </span>
                  </div>
                ) : null}

                {item.res.flags.structural ? (
                  <div className="flex items-center gap-1.5 text-xs text-[#991B1B]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Có dấu hiệu kết cấu nặng — nên khảo sát kỹ trước khi chốt</span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-[#687582] leading-relaxed">
          Mẹo: nhập giá rao bán (ví dụ 4,2 cho 4,2 tỷ) cho ít nhất 2 căn để hệ thống tự cộng và đánh dấu căn có tổng tiền thực (Mua + Sửa) thấp nhất.
        </p>
      </div>
    </DrawerModal>
  );
}
