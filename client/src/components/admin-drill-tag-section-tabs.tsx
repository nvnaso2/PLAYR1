import { Link } from "wouter";

export type DrillTagSection = "all" | "all-shooting" | "finishing" | "shooting" | "ball-handling" | "passing";

const SECTIONS: { id: DrillTagSection; label: string; href: string }[] = [
  { id: "all", label: "All", href: "/admin/drill-tags?section=all" },
  { id: "all-shooting", label: "All Shooting", href: "/admin/drill-tags?section=all-shooting" },
  { id: "finishing", label: "Finishing", href: "/admin/drill-tags?section=finishing" },
  { id: "shooting", label: "Shooting", href: "/admin/drill-tags?section=shooting" },
  { id: "ball-handling", label: "Ball Handling", href: "/admin/drill-tags/ball-handling-basics" },
  { id: "passing", label: "Passing", href: "/admin/drill-tags?section=passing" },
];

export function AdminDrillTagSectionTabs({ active }: { active: DrillTagSection }) {
  return (
    <nav aria-label="Drill tag categories" className="flex w-fit flex-wrap gap-1 rounded-xl border border-white/10 bg-zinc-900/80 p-1">
      {SECTIONS.map((section) => (
        <Link
          key={section.id}
          href={section.href}
          aria-current={active === section.id ? "page" : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            active === section.id
              ? "bg-orange-500 text-black shadow-sm"
              : "text-zinc-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
