import { useState } from "react";
import { useSearch } from "wouter";
import AdminShootingCohort from "@/components/admin-shooting-cohort";
import AdminShootingCohortProfiles from "@/components/admin-shooting-cohort-profiles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShootingCohortAdminNotificationCounts, useShootingCohortAdminQuery } from "@/lib/shooting-cohort-api";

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
  const activeCount = data?.counts.active ?? 0;

  return (
    <main className="shooting-cohort-admin mx-auto min-h-full w-full max-w-7xl bg-[#080808] px-4 pb-8 pt-5 text-zinc-100 sm:px-7 sm:pt-8" data-testid="admin-shooting-cohort-page">
      <Tabs value={view} onValueChange={setView} className="space-y-6">
        <header className="space-y-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            <span>PLAYR1</span><span className="text-zinc-700">/</span><span>Shooting Cohort</span>
          </div>
          <h1 className="font-heading text-3xl uppercase leading-none tracking-wide text-white sm:text-4xl">Shooting Cohort</h1>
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
