import type { Drill } from "@shared/schema";
import { DrillCard } from "@/components/drill-card";

export function DrillLibraryCard({ drill, link = true, href }: { drill: Drill; link?: boolean; href?: string }) {
  return <DrillCard drill={drill} viewMode="grid" hubFeatured link={link} href={href} />;
}
