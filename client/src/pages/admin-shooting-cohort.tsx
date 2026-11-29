import { useState } from "react";
import { useSearch } from "wouter";
import { ClipboardList, Users } from "lucide-react";
import AdminShootingCohort from "@/components/admin-shooting-cohort";
import AdminShootingCohortProfiles from "@/components/admin-shooting-cohort-profiles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShootingCohortAdminNotificationCounts, useShootingCohortAdminQuery } from "@/lib/shooting-cohort-api";

function NotificationBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} outstanding ${label}`}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[10px] font-bold leading-none text-black shadow-[0_0_12px_hsl(var(--primary)/0.65)]"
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
    <main className="mx-auto min-h-full w-full max-w-7xl space-y-5 bg-[#0b0b0a] p-4 sm:p-6 lg:p-8" data-testid="admin-shooting-cohort-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-orange-200">PLAYR1 · Coach workspace</p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-white">Shooting Cohort</h1>
          <p className="mt-1 max-w-xl text-sm text-zinc-500">Manage applications and work one-to-one with active players through their eight-week plan.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#121210] px-3.5 py-2.5">
          <Users className="h-4 w-4 text-orange-300" />
          <span className="font-mono text-[10px] uppercase tracking-wide text-zinc-400">{activeCount} active profiles</span>
        </div>
      </header>

      <Tabs value={view} onValueChange={setView} className="space-y-5">
        <TabsList aria-label="Shooting Cohort admin sections" className="grid h-auto w-full max-w-lg grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#141311] p-1">
          <TabsTrigger
            value="applications"
            className="flex items-center justify-center gap-2 rounded-lg py-3 text-xs text-zinc-500 transition data-[state=active]:bg-primary data-[state=active]:font-bold data-[state=active]:text-black"
          >
            <ClipboardList className="h-4 w-4" />
            <span>Applications</span>
            <NotificationBadge count={notifications?.applications ?? 0} label="applications" />
          </TabsTrigger>
          <TabsTrigger
            value="profiles"
            className="flex items-center justify-center gap-2 rounded-lg py-3 text-xs text-zinc-500 transition data-[state=active]:bg-primary data-[state=active]:font-bold data-[state=active]:text-black"
          >
            <Users className="h-4 w-4" />
            <span>Profiles</span>
            {activeCount > 0 && <span className="font-mono text-[9px] opacity-70">{activeCount}</span>}
          </TabsTrigger>
        </TabsList>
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
