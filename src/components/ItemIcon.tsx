import type { ItemId, Severity } from "../data/catalog";

const ALT_TEXT: Record<ItemId, string> = {
  "1": "Minh họa nứt tường chéo và sàn võng",
  "6": "Minh họa trần loang và chân tường ẩm",
  "8": "Minh họa mái dột và sân thượng thấm",
  "9": "Minh họa tủ điện và aptomat",
  "13": "Minh họa áp lực nước yếu",
  "14": "Minh họa thoát nước chậm và rò rỉ",
  "17": "Minh họa sơn bong tróc tường",
  "18": "Minh họa trần ố và võng",
  "19": "Minh họa gạch và sàn bong",
  "20": "Minh họa cửa mối mọt hỏng",
  "4": "Minh họa thấm nhà vệ sinh xuống dưới",
  "21": "Minh họa thiết bị bếp và nhà vệ sinh",
};

export function ItemIcon({ id, severity }: { id: ItemId; severity?: Severity }) {
  const tone =
    severity === "heavy"
      ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
      : severity === "light"
        ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
        : severity === "none"
          ? "bg-[#EAF3F1] text-[#0E4D45] border-[#B7D7D0]"
          : "bg-[#F1F4F6] text-[#4A5560] border-[#E2E6EA]";

  return (
    <div
      className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${tone}`}
      role="img"
      aria-label={ALT_TEXT[id]}
    >
      <svg
        viewBox="0 0 32 32"
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {id === "1" && (
          <>
            <path d="M5 26H27" />
            <path d="M8 23L14 13L18 17L24 6" />
          </>
        )}
        {id === "6" && (
          <>
            <rect x="6" y="5" width="20" height="22" rx="1.5" />
            <path d="M12 5C12 12 20 12 20 19" />
            <circle cx="20" cy="23" r="1.5" fill="currentColor" stroke="none" />
          </>
        )}
        {id === "8" && (
          <>
            <path d="M4 15L16 6L28 15" />
            <path d="M8 15V26H24V15" />
            <path d="M16 14V21" />
            <path d="M13 19L16 22L19 19" />
          </>
        )}
        {id === "9" && (
          <>
            <rect x="6" y="5" width="20" height="22" rx="2" />
            <path d="M17 10L13 17H18L15 23" />
          </>
        )}
        {id === "13" && (
          <>
            <path d="M6 12H18C20.5 12 22 13.5 22 16V17" />
            <path d="M12 8H18" />
            <path d="M15 8V12" />
            <path d="M22 21V25" />
            <path d="M18 22V24" />
          </>
        )}
        {id === "14" && (
          <>
            <path d="M5 10H27" />
            <path d="M10 10V20C10 23 13 25 16 25C19 25 22 23 22 20V16" />
            <path d="M16 14V19" />
          </>
        )}
        {id === "17" && (
          <>
            <rect x="6" y="6" width="16" height="7" rx="1.5" />
            <path d="M22 9.5H25V16H14V26" />
          </>
        )}
        {id === "18" && (
          <>
            <path d="M4 10H28" />
            <path d="M6 15C11 19 21 19 26 15" />
            <path d="M16 19V25" />
          </>
        )}
        {id === "19" && (
          <>
            <path d="M4 19L16 12L28 19L16 26L4 19Z" />
            <path d="M10 15.5L22 22.5" />
            <path d="M22 15.5L10 22.5" />
          </>
        )}
        {id === "20" && (
          <>
            <rect x="8" y="4" width="16" height="24" rx="1" />
            <circle cx="20" cy="16" r="1.2" fill="currentColor" stroke="none" />
            <path d="M6 28H26" />
          </>
        )}
        {id === "4" && (
          <>
            <path d="M6 13H26" />
            <path d="M10 13V17C10 20 12.5 22 16 22C19.5 22 22 20 22 17V13" />
            <path d="M13 25L12 28" />
            <path d="M19 25L20 28" />
          </>
        )}
        {id === "21" && (
          <>
            <rect x="5" y="13" width="22" height="13" rx="1.5" />
            <path d="M11 13V9C11 7.5 12.5 6 14 6H16" />
            <path d="M16 13V26" />
          </>
        )}
      </svg>
    </div>
  );
}
