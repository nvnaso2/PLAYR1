import { DRILL_TAG_CATALOG_IDS } from "@/lib/drill-tag-catalog";

export function isInPlayerDrillLibrary(drillId: string): boolean {
  return DRILL_TAG_CATALOG_IDS.has(drillId);
}

export function DrillLibraryMembershipLabel({ drillId }: { drillId: string }) {
  const inLibrary = isInPlayerDrillLibrary(drillId);
  return (
    <span
      className="pointer-events-none absolute left-1.5 top-1.5 z-10 border border-white/15 bg-black/90 px-1.5 py-1 text-[8px] font-bold uppercase leading-none tracking-wider text-zinc-200"
      aria-label={inLibrary ? "In player library" : "Not in player library"}
    >
      {inLibrary ? "In Library" : "Not in Library"}
    </span>
  );
}
