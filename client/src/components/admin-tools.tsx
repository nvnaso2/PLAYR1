import { Link } from "wouter";
import {
  Brain,
  ArrowUpRight,
  Eye,
  Flame,
  Hammer,
  Smartphone,
  Tags,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

type AdminTool = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const workAreas: Array<{ title: string; description: string; tools: AdminTool[] }> = [
  {
    title: "Admin operations",
    description: "Manage accounts and notifications.",
    tools: [
      { label: "User Management", description: "Manage accounts, access, and subscriptions.", href: "/admin?tab=users", icon: Users },
      { label: "Notification Lab", description: "Preview notification copy and send device tests.", href: "/admin/notification-lab", icon: Smartphone },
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
}: {
  areas: Array<{ title: string; description: string; tools: AdminTool[] }>;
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

function ActiveBuildGrid() {
  return (
    <div className="space-y-4">
      {activeBuildAreas.map((area, areaIndex) => (
        <section
          key={area.title}
          className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-3.5 sm:p-5"
          aria-labelledby={`build-area-${areaIndex}`}
        >
          <div className="mb-3 flex items-end justify-between gap-4 border-b border-zinc-800/80 pb-3 sm:mb-4">
            <div>
              <h3 id={`build-area-${areaIndex}`} className="text-sm font-bold text-zinc-100">{area.title}</h3>
              <p className="mt-1 text-xs leading-5 text-zinc-500">{area.description}</p>
            </div>
            <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600 sm:block">
              {String(area.tools.length).padStart(2, "0")} builds
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {area.tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group relative flex min-h-[112px] min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition duration-200 hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[142px] sm:p-4"
                  data-testid={`admin-tool-${tool.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                  aria-label={`Open ${tool.label}`}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12">
                      <Icon aria-hidden="true" className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} />
                    </span>
                    <ArrowUpRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-zinc-600 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-300" />
                  </span>
                  <span className="mt-3 block min-w-0">
                    <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">{tool.label}</span>
                    <span className="mt-1 block text-[10px] leading-4 text-zinc-500 sm:text-[11px]">{tool.description}</span>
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

export function AdminTools() {
  return (
    <section className="space-y-6" aria-labelledby="admin-tools-heading" data-testid="admin-tools">
      <header className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-300">Admin workspace</p>
        <h2 id="admin-tools-heading" className="mt-1 text-2xl font-black tracking-tight text-zinc-100">Admin Home</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">Operations and shortcuts for the PLAYR1 platform.</p>
      </header>
      <WorkAreaGrid areas={workAreas} />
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
      <ActiveBuildGrid />
    </section>
  );
}
