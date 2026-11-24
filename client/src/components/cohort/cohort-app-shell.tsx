import { type ReactNode } from "react";
import { BarChart3, CircleUserRound, House, MessageCircle, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export type CohortTab = "workouts" | "progress" | "hub" | "messaging" | "profile";

type CohortAppShellProps = {
  activeTab: CohortTab;
  onTabChange: (tab: CohortTab) => void;
  unreadCount: number;
  children: ReactNode;
  title?: string;
};

const tabs = [
  { id: "workouts", label: "Workouts", icon: Target },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "hub", label: "Hub", icon: House },
  { id: "messaging", label: "Messaging", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: CircleUserRound },
] as const satisfies ReadonlyArray<{
  id: CohortTab;
  label: string;
  icon: typeof Target;
}>;

export function CohortAppShell({
  activeTab,
  onTabChange,
  unreadCount,
  children,
  title = "Shooting Cohort",
}: CohortAppShellProps) {
  const safeUnreadCount = Number.isFinite(unreadCount) ? Math.max(0, unreadCount) : 0;

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[#11100e] text-[#f4f0e8]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_top,rgba(194,91,55,0.13),transparent_68%)]"
      />

      <header className="relative z-10 flex min-h-[4.25rem] shrink-0 items-center justify-between border-b border-[#ffffff12] px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d87b54]/30 bg-[#d87b54]/10 text-[#e58b63]">
            <Target className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[9px] font-semibold uppercase tracking-[0.24em] text-[#b9a68f]">
              PLAYR1 <span className="px-1 text-[#c86b49]">/</span> SHOOTING COHORT
            </p>
            <h1 className="truncate text-sm font-semibold tracking-[-0.02em] text-[#f4f0e8] sm:text-base">
              {title}
            </h1>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#a99a88] sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#d77b54]" />
          Built around your game
        </div>
      </header>

      <main className="relative z-0 min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-4">
        {children}
      </main>

      <nav
        aria-label="Shooting Cohort navigation"
        className="relative z-20 shrink-0 border-t border-[#ffffff12] bg-[#151412]/95 px-1 backdrop-blur-xl supports-[backdrop-filter]:bg-[#151412]/85"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 7px)" }}
      >
        <div className="mx-auto grid h-[4.35rem] max-w-2xl grid-cols-5 items-end">
          {tabs.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;
            const isHub = id === "hub";
            const showBadge = id === "messaging" && safeUnreadCount > 0;

            return (
              <button
                key={id}
                type="button"
                aria-current={selected ? "page" : undefined}
                aria-label={showBadge ? `${label}, ${safeUnreadCount} unread` : label}
                onClick={() => onTabChange(id)}
                className={cn(
                  "group relative flex h-full min-w-0 flex-col items-center justify-end gap-1.5 px-1 pb-2 pt-2 outline-none transition-colors duration-150",
                  "focus-visible:z-10 focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-[#e58b63] focus-visible:ring-offset-2 focus-visible:ring-offset-[#151412]",
                  selected ? "text-[#e58b63]" : "text-[#817b72] hover:text-[#ddd3c5]",
                )}
                data-testid={`cohort-tab-${id}`}
              >
                <span
                  className={cn(
                    "relative flex h-6 items-center justify-center transition-transform duration-150 group-active:scale-95",
                    isHub && "-mt-5 h-11 w-11 rounded-[17px] border shadow-[0_8px_24px_rgba(0,0,0,0.28)]",
                    isHub && selected
                      ? "border-[#ed9a72] bg-[#d57953] text-[#21130e]"
                      : isHub
                        ? "border-[#d57953]/50 bg-[#29201b] text-[#e58b63]"
                        : "",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(isHub ? "h-[20px] w-[20px]" : "h-[20px] w-[20px]")}
                    strokeWidth={selected ? 2.15 : 1.8}
                  />
                  {showBadge && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-[9px] -top-[7px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-[#151412] bg-[#d94c48] px-1 text-[9px] font-bold leading-none text-white"
                      data-testid="cohort-messaging-unread-badge"
                    >
                      {safeUnreadCount > 99 ? "99+" : safeUnreadCount}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "max-w-full truncate text-[9px] font-semibold leading-none tracking-[0.015em] sm:text-[10px]",
                    isHub && "mt-0.5",
                    selected ? "text-[#e58b63]" : "text-[#817b72]",
                  )}
                >
                  {label}
                </span>
                {selected && !isHub && (
                  <span className="absolute bottom-[3px] h-[2px] w-4 rounded-full bg-[#d57953]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default CohortAppShell;
