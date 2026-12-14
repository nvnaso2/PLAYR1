import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { nativeFetch } from "@/lib/queryClient";
import { BarChart3, BotMessageSquare, Dumbbell, Home, Users, UserCircle, CalendarDays, Hammer, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRole } from "@/hooks/use-role";
import { useAdmin } from "@/hooks/use-admin";
import { useAdminAppMode } from "@/components/admin-app-mode";
import { useAdminCohortAttention } from "@/hooks/use-admin-cohort-attention";
import { getAdminAppTabForLocation, withSearch } from "@/lib/admin-app-mode";

const playerTabs = [
  {
    id: "train",
    label: "Train",
    icon: Dumbbell,
    path: "/log",
    activePatterns: ["/log", "/programs", "/courses", "/workout-library"],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: BarChart3,
    path: "/dashboard",
    activePatterns: ["/dashboard", "/progress"],
  },
  {
    id: "hub",
    label: "Hub",
    icon: Home,
    path: "/hub",
    center: true,
    activePatterns: ["/hub"],
  },
  {
    id: "coach-p",
    label: "Coach P",
    icon: BotMessageSquare,
    path: "/coach-p",
    activePatterns: ["/coach-p"],
  },
  {
    id: "profile",
    label: "Profile",
    icon: UserCircle,
    path: "/profile-hub",
    activePatterns: ["/profile-hub", "/profile", "/subscription", "/career", "/development", "/archetypes", "/my-archetype", "/lead-magnets"],
  },
];

const trainerTabs = [
  {
    id: "schedule",
    label: "Schedule",
    icon: CalendarDays,
    path: "/trainer/schedule",
    activePatterns: ["/trainer/schedule"],
  },
  {
    id: "content",
    label: "Content",
    icon: Dumbbell,
    path: "/trainer/drills",
    activePatterns: ["/trainer/drills", "/trainer/programs", "/trainer/logs"],
  },
  {
    id: "trainer-hub",
    label: "Hub",
    icon: Home,
    path: "/trainer",
    center: true,
    activePatterns: ["/trainer"],
  },
  {
    id: "players",
    label: "Players",
    icon: Users,
    path: "/trainer/roster",
    activePatterns: ["/trainer/roster", "/trainer/chat", "/trainer/evaluations", "/trainer/progress"],
  },
  {
    id: "trainer-profile",
    label: "Profile",
    icon: UserCircle,
    path: "/trainer/profile",
    activePatterns: ["/trainer/profile"],
  },
];

const adminTabs = [
  {
    id: "admin-training",
    label: "Train",
    icon: Dumbbell,
    path: "/admin?tab=training",
    activePatterns: ["/admin", "/admin/drill-tags", "/admin/events"],
  },
  {
    id: "admin-analytics",
    label: "Analytics",
    icon: BarChart3,
    path: "/admin?tab=analytics",
    activePatterns: ["/admin"],
  },
  {
    id: "admin-home",
    label: "Hub",
    icon: Home,
    path: "/admin?tab=home",
    center: true,
    activePatterns: ["/admin"],
  },
  {
    id: "admin-builds",
    label: "Active Builds",
    icon: Hammer,
    path: "/admin?tab=builds",
    activePatterns: ["/admin", "/shooting-tracker", "/community", "/streak-challenges"],
  },
  {
    id: "admin-cohort",
    label: "Cohort",
    icon: Users,
    path: "/admin/shooting-cohort",
    activePatterns: ["/admin/shooting-cohort"],
  },
];

type TabConfig = {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
  activePatterns: readonly string[];
  center?: boolean;
};

export function BottomTabBar({ previewMode = false }: { previewMode?: boolean }) {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const routeLocation = withSearch(location, search);
  const { user } = useAuth();
  const { activeView } = useRole();
  const { isAdmin } = useAdmin();
  const { isAdminMode: requestedAdminMode } = useAdminAppMode();
  const isAdminMode = isAdmin && requestedAdminMode;
  const isCohortRoute = location.split("?")[0] === "/shooting-cohort";
  const { data: supportUnread } = useQuery<{ available: boolean; unreadCount: number }>({
    queryKey: ["/api/support/unread", user?.id],
    queryFn: async () => {
      const response = await nativeFetch("/api/support/unread", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load message notifications");
      return response.json();
    },
    enabled: !previewMode && !!user && !isAdminMode,
    staleTime: 0,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const { hasAttention: hasAdminAttention, attentionCount: adminAttentionCount } =
    useAdminCohortAttention(!previewMode && !!user && isAdminMode);

  // Keep trainer navigation code available without exposing trainer mode in
  // the current player-facing app.
  const isTrainerView = false;
  const tabs: TabConfig[] = isAdminMode ? adminTabs : isTrainerView ? trainerTabs : playerTabs;

  function isTabActive(tab: TabConfig): boolean {
    if (previewMode && location.startsWith("/admin/onboarding-preview")) {
      const previewPage = new URLSearchParams(window.location.search).get("page");
      if (previewPage === "day5-profile" || previewPage === "day5-profile-edit") return tab.id === "profile";
      return tab.id === "hub";
    }
    if (isAdminMode && tab.id.startsWith("admin-")) {
      const activeAdminTab = getAdminAppTabForLocation(routeLocation);
      return activeAdminTab === tab.id.replace("admin-", "");
    }
    if (location.startsWith("/streak-challenges/")) {
      const returnTo = new URLSearchParams(window.location.search).get("returnTo");
      if (tab.id === "hub") return returnTo === "/hub";
      if (tab.id === "profile") return returnTo === "/profile-hub";
    }
    if (tab.id === "hub" || tab.id === "trainer-hub") {
      if (isTrainerView) return location === "/trainer";
      return location === "/" || location === "/hub" || (isCohortRoute && tab.id === "hub");
    }
    // "players" tab: active for /trainer but NOT /trainer/profile etc. handled by activePatterns
    return tab.activePatterns.some(
      (p) => location === p || location.startsWith(p + "/")
    );
  }

  return (
    <nav
      data-testid="bottom-tab-bar"
      aria-label={previewMode ? "Main app navigation preview" : "Main app navigation"}
      className="shrink-0 w-full z-50 flex items-end justify-around border-t border-zinc-800 bg-[#080808]"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 8px)" }}
    >
      {tabs.map((tab) => {
        const active = isTabActive(tab);
        const Icon = tab.icon;
        const showAdminAttention = isAdminMode
          ? tab.id === "admin-cohort" && hasAdminAttention
          : supportUnread?.unreadCount || 0;
        const unreadTabId = isAdminMode ? "admin-cohort" : "profile";
        const showUnread = isAdminMode
          ? showAdminAttention
          : tab.id === unreadTabId && (supportUnread?.unreadCount ?? 0) > 0;
        const selectTab = () => navigate(tab.path);

        if (tab.center) {
          return (
            <button
              key={tab.id}
              data-testid={`tab-${tab.id}`}
              onClick={selectTab}
              className="relative flex flex-1 flex-col items-center justify-end pb-2 pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
              aria-label={tab.label}
              aria-current={active ? "page" : undefined}
            >
              <div
                className={cn(
                  "w-14 h-14 -mt-7 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-200",
                  active
                    ? "bg-gradient-to-br from-orange-500 to-orange-600 shadow-orange-500/50 scale-105"
                    : "bg-gradient-to-br from-orange-500 to-orange-700 shadow-orange-600/30"
                )}
              >
                <Icon className="w-6 h-6 text-white" />
              </div>
              <span
                className={cn(
                  "text-[10px] font-medium mt-1 transition-colors",
                  active ? "text-orange-500 drop-shadow-[0_0_4px_rgba(249,115,22,0.32)]" : "text-zinc-500"
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={tab.id}
            data-testid={`tab-${tab.id}`}
              onClick={selectTab}
            className="flex flex-col items-center justify-end pt-3 pb-2 flex-1 gap-1 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
            aria-label={tab.label}
            aria-current={active ? "page" : undefined}
          >
            <div className="relative">
              <Icon
                className={cn(
                  "w-[22px] h-[22px] transition-colors",
                  active ? "text-orange-500 drop-shadow-[0_0_5px_rgba(249,115,22,0.32)]" : "text-zinc-500"
                )}
              />
              {showUnread && (
                <span
                  className={cn(
                    "absolute -right-2 -top-1 rounded-full border-2 border-zinc-950 bg-red-500",
                    isAdminMode ? "h-2.5 w-2.5" : "flex h-4 min-w-4 items-center justify-center px-1 text-[9px] font-bold leading-none text-white",
                  )}
                  aria-label={isAdminMode
                    ? `${adminAttentionCount} new Admin and Cohort items`
                    : `${supportUnread?.unreadCount ?? 0} new messages`}
                  data-testid={isAdminMode ? "badge-bottom-cohort-notifications" : "badge-bottom-profile-unread"}
                >
                  {!isAdminMode && ((supportUnread?.unreadCount ?? 0) > 99 ? "99+" : supportUnread?.unreadCount)}
                </span>
              )}
              {active && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-orange-500 shadow-[0_0_5px_rgba(249,115,22,0.48)]" />
              )}
            </div>
            <span
              className={cn(
                "text-[10px] font-medium transition-colors",
                active ? "text-orange-500 drop-shadow-[0_0_4px_rgba(249,115,22,0.32)]" : "text-zinc-500"
              )}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
