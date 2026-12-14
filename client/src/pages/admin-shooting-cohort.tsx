import { useState } from "react";
import { Link, useSearch } from "wouter";
import { MessageSquare } from "lucide-react";
import AdminShootingCohort from "@/components/admin-shooting-cohort";
import AdminShootingCohortProfiles from "@/components/admin-shooting-cohort-profiles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShootingCohortAdminNotificationCounts, useShootingCohortAdminQuery } from "@/lib/shooting-cohort-api";
import { useAdminCohortAttention } from "@/hooks/use-admin-cohort-attention";

function NotificationBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} outstanding ${label}`}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-orange-400/30 bg-orange-400/10 px-1.5 font-mono text-[10px] font-bold leading-none text-orange-200"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AdminShootingCohortPage() {
  const search = useSearch();
  const [view, setView] = useState(() => new URLSearchParams(search).get("view") || "applications");
  const { data: notifications } = useShootingCohortAdminNotificationCounts();
  const { data } = useShootingCohortAdminQuery();
  const { hasAttention, attentionCount } = useAdminCohortAttention();
  const activeCount = data?.counts.active ?? 0;

  return (
    <main className="shooting-cohort-admin mx-auto min-h-full w-full max-w-7xl bg-[#080808] px-4 pb-8 pt-5 text-zinc-100 sm:px-7 sm:pt-8" data-testid="admin-shooting-cohort-page">
      <Tabs value={view} onValueChange={setView} className="space-y-6">
        <header className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <h1 className="pt-2 font-heading text-3xl uppercase leading-none tracking-wide text-white sm:text-4xl">Shooting Cohort</h1>
            <Link
              href="/admin/support-messages"
              aria-label={hasAttention ? `Open Messages, ${attentionCount} new Admin and Cohort items` : "Open Messages"}
              title="Messages"
              data-testid="button-admin-cohort-messages"
              className="group relative flex shrink-0 flex-col items-center gap-1.5 rounded-xl px-1 py-0.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-orange-200/40 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 text-[#160d06] shadow-[0_0_26px_rgba(249,115,22,0.38)] transition-transform duration-200 group-hover:scale-105">
                <MessageSquare aria-hidden="true" className="h-7 w-7 fill-black/10 stroke-[2.5]" />
                {hasAttention && (
                  <span
                    aria-label="New Admin or Cohort activity"
                    data-testid="badge-admin-cohort-messages"
                    className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#080808] bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"
                  />
                )}
              </span>
              <span className="text-[11px] font-semibold leading-none text-zinc-100">Messages</span>
            </Link>
          </div>
          <TabsList aria-label="Shooting Cohort admin sections" className="grid h-auto w-full grid-cols-2 gap-0 rounded-none border-b border-white/10 bg-transparent p-0">
          <TabsTrigger
            value="applications"
            className="relative flex h-12 items-center justify-center gap-2 rounded-none border-0 bg-transparent px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 shadow-none transition after:absolute after:inset-x-5 after:bottom-0 after:h-0.5 after:bg-transparent data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:after:bg-primary"
          >
            <span>Applications</span>
            <NotificationBadge count={notifications?.applications ?? 0} label="applications" />
          </TabsTrigger>
          <TabsTrigger
            value="profiles"
            className="relative flex h-12 items-center justify-center gap-2 rounded-none border-0 bg-transparent px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 shadow-none transition after:absolute after:inset-x-5 after:bottom-0 after:h-0.5 after:bg-transparent data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none data-[state=active]:after:bg-primary"
          >
            <span>Profiles</span>
            {activeCount > 0 && <span className="font-mono text-[9px] opacity-70">{activeCount}</span>}
          </TabsTrigger>
          </TabsList>
        </header>
        <TabsContent value="applications" className="mt-0 focus-visible:outline-none">
          {view === "applications" && <AdminShootingCohort view="applications" />}
        </TabsContent>
        <TabsContent value="profiles" className="mt-0 focus-visible:outline-none">
          {view === "profiles" && <AdminShootingCohortProfiles />}
        </TabsContent>
      </Tabs>
    </main>
  );
}
