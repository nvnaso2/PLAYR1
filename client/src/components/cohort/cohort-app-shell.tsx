import { type ReactNode } from "react";
import { BottomTabBar } from "@/components/bottom-tab-bar";

export type CohortTab = "workouts" | "progress" | "hub" | "messaging" | "profile";

type CohortAppShellProps = {
  activeTab: CohortTab;
  onTabChange: (tab: CohortTab) => void;
  unreadCount: number;
  children: ReactNode;
};

export function CohortAppShell({
  activeTab,
  onTabChange,
  unreadCount,
  children,
}: CohortAppShellProps) {
  const safeUnreadCount = Number.isFinite(unreadCount) ? Math.max(0, unreadCount) : 0;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#080808] text-white" data-testid="cohort-app-shell">
      <main className="relative z-0 min-h-0 flex-1 overflow-hidden">
        {children}
      </main>

      <BottomTabBar
        cohort={{
          activeTab,
          onTabChange,
          unreadCount: safeUnreadCount,
        }}
      />
    </div>
  );
}

export default CohortAppShell;
