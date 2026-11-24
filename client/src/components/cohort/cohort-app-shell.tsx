import { type ReactNode } from "react";
import { BarChart3, CircleUserRound, House, MessageCircle, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export type CohortTab = "workouts" | "progress" | "hub" | "messaging" | "profile";

type CohortAppShellProps = {
  activeTab: CohortTab;
  onTabChange: (tab: CohortTab) => void;
  unreadCount: number;
  children: ReactNode;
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
}: CohortAppShellProps) {
  const safeUnreadCount = Number.isFinite(unreadCount) ? Math.max(0, unreadCount) : 0;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#080808] text-white" data-testid="cohort-app-shell">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.11),transparent_68%)]"
      />

      <main className="relative z-0 min-h-0 flex-1 overflow-hidden">
        {children}
      </main>

      <nav
        aria-label="Shooting Cohort navigation"
        className="relative z-20 shrink-0 border-t border-white/10 bg-black px-1"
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
                  "focus-visible:z-10 focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                  selected ? "text-orange-400" : "text-zinc-500 hover:text-zinc-200",
                )}
                data-testid={`cohort-tab-${id}`}
              >
                <span
                  className={cn(
                      "relative flex h-6 items-center justify-center transition-transform duration-150 group-active:scale-95",
                    isHub && "-mt-5 h-11 w-11 rounded-[17px] border shadow-[0_8px_24px_rgba(0,0,0,0.45)]",
                    isHub && selected
                      ? "border-orange-300 bg-orange-500 text-black"
                      : isHub
                        ? "border-orange-500/50 bg-zinc-900 text-orange-400"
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
                    selected ? "text-orange-400" : "text-zinc-500",
                  )}
                >
                  {label}
                </span>
                {selected && !isHub && (
                  <span className="absolute bottom-[3px] h-[2px] w-4 rounded-full bg-orange-500" />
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
