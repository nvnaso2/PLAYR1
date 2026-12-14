import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, CircleAlert, RefreshCw, Users, WalletCards } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { LiveWorldMap, type AppInstallLocation, type LiveLocation } from "@/components/admin/LiveWorldMap";
import { StatsCard } from "@/components/stats-card";
import { Skeleton } from "@/components/ui/skeleton";

type BusinessData = {
  users?: { total?: number; paid?: number };
  revenue?: { currentMrr?: number; thisMonth?: number };
};

type EngagementUser = {
  userId?: string | number;
  name?: string | null;
  email?: string | null;
  signedUpDaysAgo?: number | null;
};

type EngagementData = {
  users?: EngagementUser[];
  activeUserCount?: number;
};

type LiveData = {
  activeNow?: number;
  activeLocations?: LiveLocation[];
  activeLocationsNow?: LiveLocation[];
};

const numberFormat = new Intl.NumberFormat("en-US");
const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const HUB_DEVELOPMENT_PREVIEW = {
  business: {
    revenue: { thisMonth: 4780, currentMrr: 5520 },
    users: { total: 4850, paid: 478 },
  },
  engagement: {
    activeUserCount: 2460,
    users: [
      { userId: "preview-maya", name: "Maya Torres", email: "", signedUpDaysAgo: 1 },
      { userId: "preview-jalen", name: "Jalen Brooks", email: "", signedUpDaysAgo: 2 },
      { userId: "preview-imani", name: "Imani Reed", email: "", signedUpDaysAgo: 3 },
      { userId: "preview-noah", name: "Noah Williams", email: "", signedUpDaysAgo: 4 },
      { userId: "preview-zoe", name: "Zoe Carter", email: "", signedUpDaysAgo: 6 },
      { userId: "preview-cam", name: "Cam Foster", email: "", signedUpDaysAgo: 8 },
      { userId: "preview-riley", name: "Riley Chen", email: "", signedUpDaysAgo: 10 },
      { userId: "preview-aaliyah", name: "Aaliyah Morgan", email: "", signedUpDaysAgo: 12 },
      { userId: "preview-diego", name: "Diego Ramirez", email: "", signedUpDaysAgo: 14 },
    ],
  },
  activeNow: 190,
};

function formatMetric(value: number | undefined, format: "number" | "currency" = "number") {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return format === "currency" ? currencyFormat.format(value) : numberFormat.format(value);
}

function QueryErrorPanel({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-24 items-center justify-between gap-4 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-white">{title} didn’t load</p>
          <p className="mt-0.5 text-xs text-zinc-500">Check your connection, then try again.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-bold text-white transition-colors hover:border-orange-500/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

function MetricTile({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string;
  icon: typeof WalletCards;
  loading: boolean;
}) {
  return (
    <StatsCard
      title={label}
      value={loading ? "…" : value}
      icon={<Icon aria-hidden="true" />}
      compact
      iconAccent="white"
      iconBorder="orange"
    />
  );
}

function relativeSignup(daysAgo: number | null | undefined) {
  if (typeof daysAgo !== "number" || !Number.isFinite(daysAgo)) return "Signup date unavailable";
  if (daysAgo < 1) return "Joined today";
  if (daysAgo < 2) return "Joined yesterday";
  return `Joined ${Math.floor(daysAgo)} days ago`;
}

export function AdminHubDashboard() {
  const showDevelopmentPreview = import.meta.env.DEV;
  const businessQuery = useQuery<BusinessData>({
    queryKey: ["/api/admin/analytics/business"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/analytics/business");
      return res.json();
    },
  });
  const engagementQuery = useQuery<EngagementData>({
    queryKey: ["/api/admin/analytics/engagement"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/analytics/engagement");
      return res.json();
    },
  });
  const liveQuery = useQuery<LiveData>({
    queryKey: ["/api/admin/analytics/live"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/analytics/live");
      return res.json();
    },
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });
  const firstOpenLocationsQuery = useQuery<{ locations: AppInstallLocation[] }>({
    queryKey: ["/api/admin/analytics/first-open-locations"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/analytics/first-open-locations");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const recentSignups = useMemo(
    () => (engagementQuery.data?.users ?? [])
      .filter((user) => typeof user.signedUpDaysAgo === "number" && user.signedUpDaysAgo >= 0 && user.signedUpDaysAgo <= 30)
      .sort((a, b) => (a.signedUpDaysAgo ?? Infinity) - (b.signedUpDaysAgo ?? Infinity)),
    [engagementQuery.data?.users],
  );

  const liveLocations = liveQuery.data?.activeLocationsNow ?? liveQuery.data?.activeLocations ?? [];
  const displayBusiness = showDevelopmentPreview ? HUB_DEVELOPMENT_PREVIEW.business : businessQuery.data;
  const displayEngagement = showDevelopmentPreview ? HUB_DEVELOPMENT_PREVIEW.engagement : engagementQuery.data;
  const displayRecentSignups = displayEngagement?.users ?? recentSignups;
  const activeNow = showDevelopmentPreview ? HUB_DEVELOPMENT_PREVIEW.activeNow : liveQuery.data?.activeNow;

  return (
    <section className="space-y-3 text-white" aria-label="Admin dashboard" data-testid="admin-hub-dashboard">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Link href="/admin?tab=users" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-700 bg-black px-3 text-[10px] font-bold text-white transition-colors hover:border-orange-500/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 sm:text-xs">
            <Users className="h-3.5 w-3.5 text-orange-500" />
            User Management
          </Link>
        </div>
      </header>

      <section aria-label="Platform metrics" className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {!showDevelopmentPreview && businessQuery.isError ? (
            <div className="col-span-3 lg:col-span-4"><QueryErrorPanel title="Business metrics" onRetry={() => businessQuery.refetch()} /></div>
          ) : (
            <>
              <MetricTile label="Month revenue" value={formatMetric(displayBusiness?.revenue?.thisMonth, "currency")} icon={WalletCards} loading={businessQuery.isLoading && !showDevelopmentPreview} />
              <MetricTile label="MRR" value={formatMetric(displayBusiness?.revenue?.currentMrr, "currency")} icon={ArrowUpRight} loading={businessQuery.isLoading && !showDevelopmentPreview} />
              <MetricTile label="Total users" value={formatMetric(displayBusiness?.users?.total)} icon={Users} loading={businessQuery.isLoading && !showDevelopmentPreview} />
              <MetricTile label="Paid users" value={formatMetric(displayBusiness?.users?.paid)} icon={Activity} loading={businessQuery.isLoading && !showDevelopmentPreview} />
            </>
          )}
          {!showDevelopmentPreview && engagementQuery.isError && <div className="col-span-3 lg:col-span-2"><QueryErrorPanel title="Engagement metrics" onRetry={() => engagementQuery.refetch()} /></div>}
          {(showDevelopmentPreview || !engagementQuery.isError) && (
            <>
              <MetricTile label="Active · 28 days" value={formatMetric(displayEngagement?.activeUserCount)} icon={Activity} loading={engagementQuery.isLoading && !showDevelopmentPreview} />
              {!showDevelopmentPreview && liveQuery.isError ? (
                <div className="col-span-3 lg:col-span-2"><QueryErrorPanel title="Currently active" onRetry={() => liveQuery.refetch()} /></div>
              ) : (
                <MetricTile label="Currently active" value={formatMetric(activeNow)} icon={Activity} loading={liveQuery.isLoading && !showDevelopmentPreview} />
              )}
            </>
          )}
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.8fr)]">
          <div className="min-w-0">
            {liveQuery.isError ? (
              <div className="py-2">
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Live activity</h2>
                <QueryErrorPanel title="Live world map" onRetry={() => liveQuery.refetch()} />
              </div>
            ) : liveQuery.isLoading ? (
              <div className="py-2">
                <Skeleton className="h-4 w-32 bg-zinc-800" />
                <Skeleton className="mt-3 aspect-[1.55/1] w-full bg-[#101820]" />
              </div>
            ) : (
              <LiveWorldMap
                locations={liveLocations}
                compact
                appInstallLocations={firstOpenLocationsQuery.data?.locations ?? []}
                appInstallLocationsLoading={firstOpenLocationsQuery.isLoading}
                appInstallLocationsError={firstOpenLocationsQuery.isError}
              />
            )}
          </div>

          <section className="flex h-[min(420px,75dvh)] min-h-0 flex-col overflow-hidden" aria-label="Recent signups">
            <div className="flex shrink-0 items-center justify-between gap-3 py-2.5">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-white">Recent signups</h2>
                <p className="mt-0.5 text-[9px] text-zinc-500">Last 30 days</p>
              </div>
              <span className="rounded-full border border-zinc-700 bg-black px-2.5 py-1 font-mono text-xs font-bold text-zinc-200">
                 {engagementQuery.isLoading && !showDevelopmentPreview ? "…" : displayRecentSignups.length}
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
              {!showDevelopmentPreview && engagementQuery.isError ? (
                <div className="p-3"><QueryErrorPanel title="Recent signups" onRetry={() => engagementQuery.refetch()} /></div>
              ) : engagementQuery.isLoading && !showDevelopmentPreview ? (
                <div className="space-y-2 p-3" aria-label="Loading recent signups">
                  {[0, 1, 2, 3].map((item) => <div key={item} className="flex items-center gap-2.5"><Skeleton className="h-7 w-7 rounded-full bg-white/10" /><div className="flex-1"><Skeleton className="h-3 w-32 bg-white/10" /></div><Skeleton className="h-3 w-12 bg-white/[0.06]" /></div>)}
                </div>
              ) : displayRecentSignups.length === 0 ? (
                <div className="flex min-h-24 items-center justify-center px-4 text-center text-xs text-zinc-500">No recent signups</div>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {displayRecentSignups.map((user, index) => {
                    const displayName = user.name?.trim() || user.email?.trim() || `Player ${String(user.userId ?? "").slice(-6) || "account"}`;
                    const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                    return (
                      <li key={user.userId ?? user.email ?? `${displayName}-${index}`} className="flex items-center gap-2.5 py-2 transition-colors hover:bg-white/[0.035]">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[9px] font-black tracking-wide text-zinc-200">
                          {initials || "P"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-zinc-100">{displayName}</p>
                        </div>
                        <span className="shrink-0 text-right text-[9px] font-medium text-zinc-500">{relativeSignup(user.signedUpDaysAgo)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
      </section>
    </section>
  );
}

export default AdminHubDashboard;
