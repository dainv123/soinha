import { Compass } from "lucide-react";

export type Screen = "landing" | "context" | "inspect" | "loading" | "result";

type TopBarProps = {
  screen: Screen;
  canOpenInspect: boolean;
  canOpenResult: boolean;
  onNavigate: (target: Exclude<Screen, "loading">) => void;
  onStartFresh: () => void;
};

export function TopBar({
  screen,
  canOpenInspect,
  canOpenResult,
  onNavigate,
  onStartFresh,
}: TopBarProps) {
  const navItems: {
    id: Exclude<Screen, "loading">;
    label: string;
    enabled: boolean;
  }[] = [
    { id: "landing", label: "Tổng quan", enabled: true },
    { id: "context", label: "Thông tin căn", enabled: true },
    { id: "inspect", label: "Kiểm tra", enabled: canOpenInspect },
    { id: "result", label: "Kết quả", enabled: canOpenResult },
  ];

  const activeScreen = screen === "loading" ? "result" : screen;

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E2E6EA]">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("landing")}
          className="flex items-center gap-2.5 text-[#11181C] font-display font-semibold text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 hover:text-[#0E4D45] transition-colors cursor-pointer"
        >
          <Compass className="w-5 h-5 text-[#0E4D45] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Ước tính sửa nhà</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Điều hướng các bước"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => item.enabled && onNavigate(item.id)}
                className={`relative py-4 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  isActive
                    ? "text-[#0E4D45] font-semibold"
                    : item.enabled
                      ? "text-[#4A5560] hover:text-[#11181C]"
                      : "text-[#9AA5B1]"
                }`}
              >
                {item.label}
                {isActive ? (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0E4D45]"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onStartFresh}
            className="h-9 px-4 rounded-lg bg-[#0E4D45] hover:bg-[#0A3A34] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer active:scale-[0.98]"
          >
            {screen === "landing" ? "Bắt đầu ước tính" : "Ước tính mới"}
          </button>
        </div>
      </div>
    </header>
  );
}
