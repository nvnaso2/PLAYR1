import { useLocation } from "wouter";
import { ChevronDown } from "lucide-react";

export type DrillTagSection = "all" | "finishing" | "shooting" | "ball-handling" | "passing";

const SECTIONS: { id: DrillTagSection; label: string; href: string }[] = [
  { id: "all", label: "All", href: "/admin/drill-tags?section=all" },
  { id: "finishing", label: "Finishing", href: "/admin/drill-tags?section=finishing" },
  { id: "shooting", label: "Shooting", href: "/admin/drill-tags?section=shooting" },
  { id: "ball-handling", label: "Ball Handling", href: "/admin/drill-tags/ball-handling-basics" },
  { id: "passing", label: "Passing", href: "/admin/drill-tags?section=passing" },
];

export function AdminDrillTagSectionTabs({ active }: { active: DrillTagSection }) {
  const [, setLocation] = useLocation();
  return (
    <label className="relative inline-flex w-fit items-center">
      <span className="sr-only">Drill tag category</span>
      <select
        aria-label="Drill tag category"
        value={active}
        onChange={(event) => {
          const selected = SECTIONS.find((section) => section.id === event.target.value);
          if (selected) setLocation(selected.href);
        }}
        className="h-10 min-w-40 appearance-none rounded-xl border border-white/10 bg-black/60 px-3 pr-10 text-sm font-semibold text-zinc-100 outline-none transition hover:border-orange-700/50 focus:ring-2 focus:ring-white"
      >
        {SECTIONS.map((section) => <option key={section.id} value={section.id} className="bg-zinc-900 text-zinc-100">{section.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 h-4 w-4 text-orange-700" />
    </label>
  );
}
