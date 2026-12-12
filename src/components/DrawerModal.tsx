import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

type DrawerModalProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
};

export function DrawerModal({ title, subtitle, onClose, children }: DrawerModalProps) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#11181C]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[90vh] bg-white rounded-t-2xl sm:rounded-xl border border-[#E2E6EA] shadow-xl flex flex-col overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#CBD2D9]" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#E2E6EA]">
          <div className="min-w-0">
            <h2
              id="drawer-modal-title"
              className="font-display text-lg sm:text-xl font-semibold text-[#11181C] leading-snug"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="text-sm text-[#4A5560] mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="min-w-[40px] min-h-[40px] -mr-2 -mt-1 rounded-lg flex items-center justify-center text-[#4A5560] hover:text-[#11181C] hover:bg-[#F1F4F6] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">{children}</div>
      </div>
    </div>
  );
}
