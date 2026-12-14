import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, CircleAlert, RefreshCw, Users, WalletCards } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { LiveWorldMap, type LiveLocation } from "@/components/admin/LiveWorldMap";
import { Card, CardContent } from "@/components/ui/card";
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
};

const numberFormat = new Intl.NumberFormat("en-US");
const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function formatMetric(value: number | undefined, format: "number" | "currency" = "number") {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return format === "currency" ? currencyFormat.format(value) : numberFormat.format(value);
}

function QueryErrorPanel({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-24 items-center justify-between gap-4 rounded-xl border border-rose-300/20 bg-rose-400/[0.06] px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-rose-100">{title} didn’t load</p>
          <p className="mt-0.5 text-xs text-rose-100/60">Check your connection, then try again.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200/20 px-3 py-2 text-xs font-bold text-rose-100 transition-colors hover:bg-rose-200/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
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
  detail,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof WalletCards;
  loading: boolean;
}) {
  return (
    <Card className="group relative overflow-hidden rounded-2xl border-white/10 bg-black/45 shadow-[0_12px_35px_rgba(0,0,0,.25)] backdrop-blur transition-transform duration-200 hover:-translate-y-0.5 hover:border-orange-300/25">
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[9px] font-extrabold uppercase tracking-[0.13em] text-zinc-400 sm:text-[10px]">{label}</p>
            {loading ? (
              <Skeleton className="mt-2 h-6 w-20 bg-white/10" />
            ) : (
              <p className="mt-1.5 truncate font-mono text-[clamp(1.1rem,2vw,1.65rem)] font-bold leading-none tracking-[-0.055em] text-white">{value}</p>
            )}
            <p className="mt-1 truncate text-[9px] text-zinc-500 sm:text-[10px]">{detail}</p>
          </div>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-300/20 bg-orange-400/[0.08] text-orange-200 sm:h-8 sm:w-8">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </CardContent>
      <div className="absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent via-orange-300/55 to-transparent opacity-70" />
    </Card>
  );
}

function relativeSignup(daysAgo: number | null | undefined) {
  if (typeof daysAgo !== "number" || !Number.isFinite(daysAgo)) return "Signup date unavailable";
  if (daysAgo < 1) return "Joined today";
  if (daysAgo < 2) return "Joined yesterday";
  return `Joined ${Math.floor(daysAgo)} days ago`;
}

export function AdminHubDashboard() {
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
  });

  const recentSignups = useMemo(
    () => (engagementQuery.data?.users ?? [])
      .filter((user) => typeof user.signedUpDaysAgo === "number" && user.signedUpDaysAgo >= 0 && user.signedUpDaysAgo <= 30)
      .sort((a, b) => (a.signedUpDaysAgo ?? Infinity) - (b.signedUpDaysAgo ?? Infinity)),
    [engagementQuery.data?.users],
  );

  const liveLocations = liveQuery.data?.activeLocations ?? [];
  const activeNow = liveQuery.data?.activeNow;

  return (
    <section className="space-y-3 text-white" aria-label="Admin dashboard" data-testid="admin-hub-dashboard">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">Dashboard</h1>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300/15 bg-black/35 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-zinc-300 sm:text-[10px]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-300 opacity-60" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-orange-300" />
            </span>
            Live · 10 sec
          </span>
          <Link href="/admin?tab=users" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[10px] font-bold text-white transition-colors hover:border-orange-300/40 hover:bg-orange-500/10 hover:text-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:text-xs">
            <Users className="h-3.5 w-3.5 text-orange-300" />
            User Management
          </Link>
        </div>
      </header>

      <section aria-label="Platform metrics" className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {businessQuery.isError ? (
            <div className="col-span-3 lg:col-span-4"><QueryErrorPanel title="Business metrics" onRetry={() => businessQuery.refetch()} /></div>
          ) : (
            <>
              <MetricTile label="Month revenue" value={formatMetric(businessQuery.data?.revenue?.thisMonth, "currency")} detail="This month" icon={WalletCards} loading={businessQuery.isLoading} />
              <MetricTile label="MRR" value={formatMetric(businessQuery.data?.revenue?.currentMrr, "currency")} detail="Recurring" icon={ArrowUpRight} loading={businessQuery.isLoading} />
              <MetricTile label="Total users" value={formatMetric(businessQuery.data?.users?.total)} detail="All accounts" icon={Users} loading={businessQuery.isLoading} />
              <MetricTile label="Paid users" value={formatMetric(businessQuery.data?.users?.paid)} detail="Paid plans" icon={Activity} loading={businessQuery.isLoading} />
            </>
          )}
          {engagementQuery.isError && <div className="col-span-3 lg:col-span-2"><QueryErrorPanel title="Engagement metrics" onRetry={() => engagementQuery.refetch()} /></div>}
          {!engagementQuery.isError && (
            <>
              <MetricTile label="Active · 28 days" value={formatMetric(engagementQuery.data?.activeUserCount)} detail="Last 28 days" icon={Activity} loading={engagementQuery.isLoading} />
              {liveQuery.isError ? (
                <div className="col-span-3 lg:col-span-2"><QueryErrorPanel title="Currently active" onRetry={() => liveQuery.refetch()} /></div>
              ) : (
                <MetricTile label="Live now" value={formatMetric(activeNow)} detail="Last 5 minutes" icon={Activity} loading={liveQuery.isLoading} />
              )}
            </>
          )}
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.8fr)]">
          <div className="min-w-0">
            {liveQuery.isError ? (
              <Card className="overflow-hidden rounded-2xl border-white/10 bg-black/45">
                <CardContent className="p-3 sm:p-4">
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Live activity</h2>
                  <QueryErrorPanel title="Live world map" onRetry={() => liveQuery.refetch()} />
                </CardContent>
              </Card>
            ) : liveQuery.isLoading ? (
              <Card className="overflow-hidden rounded-2xl border-white/10 bg-black/45">
                <CardContent className="p-3 sm:p-4">
                  <Skeleton className="h-4 w-32 bg-white/10" />
                  <Skeleton className="mt-3 aspect-[2/1] w-full rounded-xl bg-white/[0.04]" />
                </CardContent>
              </Card>
            ) : (
              <LiveWorldMap locations={liveLocations} compact />
            )}
          </div>

          <Card className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-white/10 bg-black/45 shadow-[0_12px_35px_rgba(0,0,0,.25)] backdrop-blur">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-3 py-2.5 sm:px-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-white">Recent signups</h2>
                <p className="mt-0.5 text-[9px] text-zinc-500">Last 30 days</p>
              </div>
              <span className="rounded-full border border-orange-300/20 bg-orange-300/[0.06] px-2.5 py-1 font-mono text-xs font-bold text-orange-100">
                {engagementQuery.isLoading ? "…" : recentSignups.length}
              </span>
            </div>

            <div className="min-h-0 flex-1">
              {engagementQuery.isError ? (
                <div className="p-3"><QueryErrorPanel title="Recent signups" onRetry={() => engagementQuery.refetch()} /></div>
              ) : engagementQuery.isLoading ? (
                <div className="space-y-2 p-3" aria-label="Loading recent signups">
                  {[0, 1, 2, 3].map((item) => <div key={item} className="flex items-center gap-2.5"><Skeleton className="h-7 w-7 rounded-full bg-white/10" /><div className="flex-1"><Skeleton className="h-3 w-32 bg-white/10" /></div><Skeleton className="h-3 w-12 bg-white/[0.06]" /></div>)}
                </div>
              ) : recentSignups.length === 0 ? (
                <div className="flex min-h-24 items-center justify-center px-4 text-center text-xs text-zinc-500">No recent signups</div>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {recentSignups.slice(0, 5).map((user, index) => {
                    const displayName = user.name?.trim() || user.email?.trim() || `Player ${String(user.userId ?? "").slice(-6) || "account"}`;
                    const initials = displayName.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                    return (
                      <li key={user.userId ?? user.email ?? `${displayName}-${index}`} className="flex items-center gap-2.5 px-3 py-2 transition-colors hover:bg-white/[0.025] sm:px-4">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/15 bg-orange-300/[0.08] text-[9px] font-black tracking-wide text-orange-100">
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
            {!engagementQuery.isLoading && !engagementQuery.isError && recentSignups.length > 5 && (
              <div className="border-t border-white/[0.07] px-4 py-2 text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                Showing 5 of {recentSignups.length}
              </div>
            )}
          </Card>
      </section>
    </section>
  );
}

export default AdminHubDashboard;
