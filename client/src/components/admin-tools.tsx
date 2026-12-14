import { Link } from "wouter";
import { useEffect, useState } from "react";
import {
  Brain,
  ArrowUpRight,
  Eye,
  Flame,
  Hammer,
  Settings2,
  Smartphone,
  Tags,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";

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

type ActiveBuild = Pick<AdminTool, "label" | "href" | "icon">;

const activeBuilds: ActiveBuild[] = [
  { label: "Shooting Tracker", href: "/shooting-tracker", icon: Video },
  { label: "Community", href: "/community", icon: Users },
  { label: "Community 3 Pointers", href: "/admin/community-3-pointers", icon: Flame },
  { label: "3 Point Challenge", href: "/streak-challenges/fifty-in-a-row?returnTo=%2Fadmin%3Ftab%3Dbuilds", icon: Trophy },
  { label: "Onboarding Preview", href: "/admin/onboarding-preview", icon: Eye },
];

const activeBuildStorageKey = "playr1-admin-active-builds";
const defaultActiveBuildHrefs = ["/shooting-tracker", "/admin/onboarding-preview"];

function readActiveBuildHrefs() {
  if (typeof window === "undefined") return defaultActiveBuildHrefs;
  try {
    const saved = window.localStorage.getItem(activeBuildStorageKey);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.every((href) => typeof href === "string")) {
        return [...new Set(parsed.filter((href) => activeBuilds.some((build) => build.href === href)))];
      }
    }
  } catch {
    // Use the defaults when browser storage is unavailable or invalid.
  }
  return defaultActiveBuildHrefs;
}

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

function ActiveBuildVisibilityMenu({
  activeHrefs,
  onToggle,
}: {
  activeHrefs: string[];
  onToggle: (href: string) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Configure active builds"
          title="Configure active builds"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300 transition hover:border-orange-400/60 hover:bg-zinc-800 hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Settings2 aria-hidden="true" className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(19rem,calc(100vw-2rem))] border-zinc-700 bg-zinc-950 p-2 text-zinc-100">
        <p className="px-2 pb-2 pt-1 text-sm font-semibold">Build visibility</p>
        <div className="space-y-1">
          {activeBuilds.map((tool) => {
            const isActive = activeHrefs.includes(tool.href);
            const switchId = `active-build-switch-${tool.href.replace(/[^a-z0-9]+/gi, "-")}`;
            return (
              <div key={tool.href} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-zinc-900">
                <label htmlFor={switchId} className="cursor-pointer text-sm text-zinc-200">{tool.label}</label>
                <Switch
                  id={switchId}
                  checked={isActive}
                  onCheckedChange={() => onToggle(tool.href)}
                  className="data-[state=checked]:bg-orange-500"
                />
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ActiveBuildGrid({ activeHrefs }: { activeHrefs: string[] }) {
  const sortedBuilds = [
    ...activeBuilds.filter((tool) => activeHrefs.includes(tool.href)),
    ...activeBuilds.filter((tool) => !activeHrefs.includes(tool.href)),
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
      {sortedBuilds.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeHrefs.includes(tool.href);
        return (
          <Link
            key={tool.href}
            href={tool.href}
            className={`group relative flex min-h-[112px] min-w-0 flex-col justify-between overflow-hidden rounded-xl border p-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[142px] sm:p-4 ${
              isActive
                ? "border-orange-300/80 bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-lg shadow-orange-950/35 hover:border-orange-200 hover:from-orange-400 hover:to-orange-600 hover:shadow-xl hover:shadow-orange-900/40"
                : "border-zinc-700/70 bg-zinc-900 text-zinc-100 hover:border-zinc-500 hover:bg-zinc-800"
            }`}
            data-testid={`admin-tool-${tool.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            aria-label={`Open ${tool.label}`}
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition duration-300 group-hover:scale-105 sm:h-12 sm:w-12 ${
                isActive
                  ? "border-white/35 bg-white/15 text-white"
                  : "border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] group-hover:border-white/35"
              }`}>
                <Icon aria-hidden="true" className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} />
              </span>
              <ArrowUpRight aria-hidden="true" className={`mt-1 h-4 w-4 shrink-0 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${isActive ? "text-orange-50" : "text-zinc-600 group-hover:text-orange-300"}`} />
            </span>
            <span className="mt-3 block min-w-0">
              <span className="block font-heading text-sm font-bold uppercase leading-tight tracking-wide sm:text-base">{tool.label}</span>
            </span>
          </Link>
        );
      })}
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
  const [activeHrefs, setActiveHrefs] = useState<string[]>(readActiveBuildHrefs);

  useEffect(() => {
    try {
      window.localStorage.setItem(activeBuildStorageKey, JSON.stringify(activeHrefs));
    } catch {
      // The controls still work for this session when browser storage is unavailable.
    }
  }, [activeHrefs]);

  const toggleBuild = (href: string) => {
    setActiveHrefs((current) => current.includes(href)
      ? current.filter((item) => item !== href)
      : [...current, href]);
  };

  return (
    <section className="space-y-3" aria-labelledby="admin-builds-heading" data-testid="admin-active-builds">
      <header className="flex items-center justify-between gap-3">
        <h2 id="admin-builds-heading" className="text-3xl font-black tracking-tight text-zinc-100">Active Builds</h2>
        <ActiveBuildVisibilityMenu activeHrefs={activeHrefs} onToggle={toggleBuild} />
      </header>
      <ActiveBuildGrid activeHrefs={activeHrefs} />
    </section>
  );
}
