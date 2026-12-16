import type { Drill } from "@shared/schema";
import { DrillCard } from "@/components/drill-card";

export function DrillLibraryCard({
  drill,
  link = true,
  href,
  fitContent = false,
  onEdit,
}: {
  drill: Drill;
  link?: boolean;
  href?: string;
  fitContent?: boolean;
  onEdit?: () => void;
}) {
  return <DrillCard drill={drill} viewMode="grid" hubFeatured fitContent={fitContent} link={link} href={href} onEdit={onEdit} />;
}
