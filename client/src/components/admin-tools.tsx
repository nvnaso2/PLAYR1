import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Brain,
  Eye,
  Flame,
  Hammer,
  MessageCircle,
  Smartphone,
  Tags,
  Target,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { nativeFetch } from "@/lib/queryClient";
import { useShootingCohortAdminNotificationCounts } from "@/lib/shooting-cohort-api";

type AdminTool = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: "cohort" | "inbox";
};

const workAreas: Array<{ title: string; description: string; tools: AdminTool[] }> = [
  {
    title: "Admin operations",
    description: "Manage accounts, notifications, and player support.",
    tools: [
      { label: "User Management", description: "Manage accounts, access, and subscriptions.", href: "/admin?tab=users", icon: Users },
      { label: "Notification Lab", description: "Preview notification copy and send device tests.", href: "/admin/notification-lab", icon: Smartphone },
      { label: "Player Inbox", description: "Read and reply to player help messages.", href: "/admin/support-messages", icon: MessageCircle, badge: "inbox" },
      { label: "Shooting Cohort", description: "Applications, member profiles, and coaching workflows.", href: "/admin/shooting-cohort", icon: Target, badge: "cohort" },
    ],
  },
  {
    title: "Training and standards",
    description: "Open the training catalog and maintain PLAYR1 standards.",
    tools: [
      { label: "Training Dashboard", description: "Manage drills, workouts, courses, and training setup.", href: "/admin?tab=training", icon: Hammer },
      { label: "Training Configuration", description: "Edit metrics and picklists used across training.", href: "/admin?tab=configuration", icon: Tags },
      { label: "Drill Tags", description: "Manage skill tags used across drills and training.", href: "/admin/drill-tags", icon: Tags },
      { label: "Brand Principles", description: "Review the product voice and visual principles.", href: "/admin/brand-principles", icon: Brain },
    ],
  },
];

const activeBuildAreas: Array<{ title: string; description: string; tools: AdminTool[] }> = [
  {
    title: "Player experiences",
    description: "Open the live tools and player-facing experiences under development.",
    tools: [
      { label: "Shooting Tracker", description: "Test the player-facing shot tracking experience.", href: "/shooting-tracker", icon: Video },
      { label: "Community", description: "Browse the player community experience.", href: "/community", icon: Users },
      { label: "Community 3 Pointers", description: "Review and manage community shooting posts.", href: "/admin/community-3-pointers", icon: Flame },
    ],
  },
  {
    title: "Preview and challenges",
    description: "Inspect onboarding and the live three-point challenge flow.",
    tools: [
      { label: "3 Point Challenge", description: "Open the challenge with its admin return path.", href: "/streak-challenges/fifty-in-a-row?returnTo=%2Fadmin%3Ftab%3Dbuilds", icon: Trophy },
      { label: "Onboarding Preview", description: "Preview the player onboarding journey.", href: "/admin/onboarding-preview", icon: Eye },
    ],
  },
];

function WorkAreaGrid({
  areas,
  cohortCount,
  inboxCount,
}: {
  areas: Array<{ title: string; description: string; tools: AdminTool[] }>;
  cohortCount: number;
  inboxCount: number;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {areas.map((area, areaIndex) => (
        <section key={area.title} className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 sm:p-5" aria-labelledby={`tools-area-${areaIndex}`}>
          <div className="mb-4 border-b border-zinc-800/80 pb-3">
            <h3 id={`tools-area-${areaIndex}`} className="text-sm font-bold text-zinc-100">{area.title}</h3>
            <p className="mt-1 text-xs leading-5 text-zinc-500">{area.description}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {area.tools.map((tool) => {
              const Icon = tool.icon;
              const count = tool.badge === "cohort" ? cohortCount : tool.badge === "inbox" ? inboxCount : 0;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex min-h-[82px] items-start gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3 transition-colors hover:border-orange-400/35 hover:bg-orange-500/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  data-testid={`admin-tool-${tool.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-400/15 bg-orange-500/[0.07] text-orange-300 transition-colors group-hover:border-orange-300/30 group-hover:bg-orange-500/10">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                      <span className="truncate">{tool.label}</span>
                      {count > 0 && (
                        <Badge
                          variant={tool.badge === "inbox" ? "destructive" : "secondary"}
                          className="h-5 min-w-5 shrink-0 justify-center px-1.5 font-mono text-[10px]"
                          aria-label={`${count} outstanding ${tool.badge === "cohort" ? "cohort notifications" : "unread player messages"}`}
                          data-testid={tool.badge === "cohort" ? "badge-tools-cohort-notifications" : "badge-tools-player-inbox"}
                        >
                          {count > 99 ? "99+" : count}
                        </Badge>
                      )}
                    </span>
                    <span className="mt-1 block text-[11px] leading-4 text-zinc-500">{tool.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function useAdminToolCounts() {
  const { user } = useAuth();
  const { data: cohortNotifications } = useShootingCohortAdminNotificationCounts(!!user);
  const cohortCount = (cohortNotifications?.applications ?? 0)
    + (cohortNotifications?.filmReview ?? 0)
    + (cohortNotifications?.customRequests ?? 0);
  const { data: inboxUnread } = useQuery<{ available: boolean; unreadCount: number }>({
    queryKey: ["/api/admin/support-messages/unread", user?.id],
    queryFn: async () => {
      const response = await nativeFetch("/api/admin/support-messages/unread", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load player inbox notifications");
      return response.json();
    },
    enabled: !!user,
    staleTime: 0,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const inboxCount = inboxUnread?.unreadCount ?? 0;

  return { cohortCount, inboxCount };
}

export function AdminTools() {
  const { cohortCount, inboxCount } = useAdminToolCounts();

  return (
    <section className="space-y-6" aria-labelledby="admin-tools-heading" data-testid="admin-tools">
      <header className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-300">Admin workspace</p>
        <h2 id="admin-tools-heading" className="mt-1 text-2xl font-black tracking-tight text-zinc-100">Admin Home</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Operations and shortcuts for the PLAYR1 platform.</p>
      </header>
      <WorkAreaGrid areas={workAreas} cohortCount={cohortCount} inboxCount={inboxCount} />
    </section>
  );
}

export function AdminActiveBuilds() {
  return (
    <section className="space-y-6" aria-labelledby="admin-builds-heading" data-testid="admin-active-builds">
      <header className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-300">PLAYR1 projects</p>
        <h2 id="admin-builds-heading" className="mt-1 text-2xl font-black tracking-tight text-zinc-100">Active Builds</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Open the current player experiences and development previews.</p>
      </header>
      <WorkAreaGrid areas={activeBuildAreas} cohortCount={0} inboxCount={0} />
    </section>
  );
}
