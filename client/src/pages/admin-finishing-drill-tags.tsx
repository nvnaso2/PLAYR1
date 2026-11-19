import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Circle, Loader2, Pencil, X } from "lucide-react";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { DrillDiagramBuilder } from "@/components/drill-diagram-builder";
import type { DrillDiagram } from "@/components/drill-diagram-builder";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Drill, DrillDiagramData, DrillTagReviewNeed } from "@shared/schema";
import { WORKOUT_SKILL_OPTIONS } from "@shared/workout-builder-taxonomy";
import AdminBallHandlingBasicsPage from "@/pages/admin-ball-handling-basics";
import AdminShootingDrillTagsPage from "@/pages/admin-shooting-drill-tags";
import { AdminDrillTagSectionTabs } from "@/components/admin-drill-tag-section-tabs";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };

const DRILL_IDS = new Set([
  "08919e4a-de23-496f-8c24-48fbd15a7346", // 10 Creative Layup Series
  "b095129a-c3a6-4110-9655-1e37674e0934", // 6 Angle Floater Drill
  "68e83680-aae7-41b6-afee-0d9f65943820", // Awkward Finishes Drill
  "3f1aa47f-3bff-441e-b36e-b1566ff69f61", // Combo 2 Dribble Floater
  "bf07bef3-9c3b-46e9-968e-b9b554b9a607", // Combo Reverse
  "c00a91d0-1534-49db-b015-b0e1d6c370e0", // Combo Scoop
  "7511eddc-5180-4334-8c1b-98b2e247d804", // Decelerate Through Contact Drill
  "c10c8115-d40f-4e2d-ac26-02e2d0e04651", // Explosive Mikan Drill
  "1e59ab47-406d-495b-8faa-207d24cad373", // Finishing & Ball Handling
  "4d558c38-e03e-4f0f-ba42-9a7ddd2aafd2", // Floaters & Short Banks
  "1848682a-7d00-4343-9dd9-ae292f90ab57", // Full Court Layups
  "67c07947-9cea-4ea4-b961-fcf38601767a", // Grayson Drill
  "7f3a155a-5c5a-4119-8059-ad256ec2fc5d", // Mikan Drill
  "3ad7aeff-0da1-407e-9775-879f391ecb76", // Reverse Explosive Mikan Drill
  "8195ddb8-80c6-41a4-98c8-09d86930a03e", // Reverse Mikan
  "487d7372-0cb9-4f5e-a3e9-45f45bedc5ee", // Steph Curry Finishing
  "21f551fc-4382-4c06-8939-5ca140a48643", // Tight Space Pick & Roll Finishes
  "eff8fb69-feea-47e3-bfd0-46e0c47e0a1d", // Tight Spaces Creative Finishing Drill
]);

const STATUS_ROWS: { id: DrillTagReviewNeed | "complete"; title: string }[] = [
  { id: "diagram", title: "Needs Diagram" },
  { id: "tags-time-difficulty", title: "Needs Tags, Time & Difficulty" },
  { id: "description", title: "Needs Description" },
  { id: "video", title: "Needs Video" },
  { id: "complete", title: "Completed Drills" },
];
const queryKey = ["/api/admin/drill-tag-review"];
const fieldClass = "w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-400";
const drillGridClass = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";
const FINISHING_FORMAT_TAGS = [
  { value: "touch", label: "Touch" },
  { value: "live", label: "Live" },
  { value: "volume", label: "Volume" },
  { value: "floaters", label: "Floaters" },
];

function statusNeeds(drill: ReviewDrill, status: DrillTagReviewNeed | "complete") {
  return status === "complete" ? drill.tagReviewNeeds.length === 0 : drill.tagReviewNeeds.includes(status);
}

export default function AdminFinishingDrillTagsPage() {
  const search = useSearch();
  const section = new URLSearchParams(search).get("section");
  if (section === "finishing") return <AdminFinishingDrillTagsContent />;
  if (section === "ball-handling") return <AdminBallHandlingBasicsPage />;
  return <AdminShootingDrillTagsPage />;
}

function AdminFinishingDrillTagsContent() {
  const { toast } = useToast();
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const [editing, setEditing] = useState<ReviewDrill | null>(null);
  const [form, setForm] = useState<Partial<ReviewDrill>>({});
  const [needs, setNeeds] = useState<DrillTagReviewNeed[]>([]);
  const drills = useMemo(() => allDrills.filter((drill) => DRILL_IDS.has(drill.id)).map((drill) => ({
    ...drill,
    tagReviewNeeds: drill.tagReviewNeeds ?? [],
  })), [allDrills]);
  const completedCount = drills.filter((drill) => drill.tagReviewNeeds.length === 0).length;

  const save = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("Choose a drill first");
      const response = await apiRequest("PATCH", `/api/admin/finishing-drill-board/${editing.id}`, {
        ...form,
        tagReviewNeeds: needs,
      });
      return response.json() as Promise<ReviewDrill>;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<ReviewDrill[]>(queryKey, (current = []) => current.map((drill) => drill.id === updated.id ? updated : drill));
      void queryClient.invalidateQueries({ queryKey: ["/api/drills"] });
      toast({ title: needs.length ? "Finishing drill updated" : "Drill marked complete" });
      setEditing(null);
    },
    onError: (error: Error) => toast({ title: "Could not save drill", description: error.message, variant: "destructive" }),
  });

  const beginEdit = (drill: ReviewDrill) => {
    setEditing(drill);
    setForm({
      title: drill.title,
      description: drill.description,
      duration: drill.duration,
      difficulty: drill.difficulty,
      videoUrl: drill.videoUrl,
      diagramData: drill.diagramData,
      skillTags: drill.skillTags?.length ? drill.skillTags : ["finishing"],
      workoutTags: drill.workoutTags ?? [],
    });
    setNeeds([...drill.tagReviewNeeds]);
  };

  const setField = <K extends keyof ReviewDrill>(key: K, value: ReviewDrill[K]) => setForm((current) => ({ ...current, [key]: value }));
  const toggleNeed = (id: DrillTagReviewNeed) => setNeeds((current) => current.includes(id) ? current.filter((need) => need !== id) : [...current, id]);
  const toggleString = (key: "skillTags" | "workoutTags", value: string) => {
    const current = form[key] ?? [];
    setField(key, current.includes(value) ? current.filter((tag) => tag !== value) : [...current, value]);
  };

  return <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="whitespace-nowrap text-xl font-bold sm:text-2xl" data-testid="text-page-title">Drill Tags</h1>
        <div className="mt-3"><AdminDrillTagSectionTabs active="finishing" /></div>
      </div>
      <div className="shrink-0 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-right">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Completed</p>
        <p className="text-lg font-bold tabular-nums"><span className="text-primary">{completedCount}</span> / {drills.length}</p>
      </div>
    </div>

    {isLoading ? <div className={drillGridClass}>{Array.from({ length: 8 }, (_, index) => <div key={index} className="h-[128px] animate-pulse rounded-lg bg-muted/40" />)}</div> : null}
    {isError ? <p role="alert" className="text-sm text-destructive">Could not load the finishing drills.</p> : null}

    {!isLoading && !isError && <div className="space-y-7">
      {STATUS_ROWS.map((row) => {
        const rowDrills = drills.filter((drill) => statusNeeds(drill, row.id));
        return <section key={row.id} aria-label={`${row.title} drills`}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-black uppercase tracking-wide text-white">{row.title}</h2>
            <span className="text-xs text-muted-foreground">{rowDrills.length}</span>
          </div>
          {rowDrills.length ? <div className="flex snap-x gap-3 overflow-x-auto pb-3">
            {rowDrills.map((drill) => <div key={`${row.id}-${drill.id}`} className="relative w-[190px] shrink-0 snap-start sm:w-[220px]">
              <DrillLibraryCard drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label={`Edit ${drill.title}`}
                title="Edit drill"
                onClick={() => beginEdit(drill)}
                className="absolute right-1.5 top-1.5 z-10 h-8 w-8 border border-white/20 bg-zinc-950/85 text-white shadow-md hover:bg-zinc-900"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </div>)}
          </div> : <p className="text-sm text-muted-foreground">No drills in this status.</p>}
        </section>;
      })}
    </div>}

    <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !save.isPending) setEditing(null); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto border-white/10 bg-[#171615] text-zinc-100 sm:max-w-3xl">
        <DialogHeader><DialogTitle className="font-heading text-xl font-black uppercase">Edit finishing drill</DialogTitle><DialogDescription className="text-zinc-400">Update the drill, then clear any completed status below.</DialogDescription></DialogHeader>
        {editing ? <div className="space-y-5">
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Drill title</span><input className={fieldClass} value={String(form.title ?? "")} onChange={(event) => setField("title", event.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Minutes</span><input className={fieldClass} type="number" min="1" value={form.duration ? Math.round(form.duration / 60) : ""} onChange={(event) => setField("duration", event.target.value ? Number(event.target.value) * 60 : null)} /></label>
            <label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Difficulty</span><select className={fieldClass} value={String(form.difficulty ?? "beginner")} onChange={(event) => setField("difficulty", event.target.value as Drill["difficulty"])}>{["beginner", "intermediate", "advanced", "elite"].map((level) => <option key={level} value={level}>{level}</option>)}</select></label>
          </div>
          <fieldset className="space-y-2"><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Skill tags</legend><div className="flex flex-wrap gap-2">{WORKOUT_SKILL_OPTIONS.map((tag) => <button key={tag.value} type="button" aria-pressed={(form.skillTags ?? []).includes(tag.value)} onClick={() => toggleString("skillTags", tag.value)} className={`rounded-full border px-3 py-1.5 text-xs ${form.skillTags?.includes(tag.value) ? "border-orange-400 bg-orange-500 text-black" : "border-white/15 text-zinc-300"}`}>{tag.label}</button>)}</div></fieldset>
          <fieldset className="space-y-2"><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Workout tags</legend><div className="flex flex-wrap gap-2">{FINISHING_FORMAT_TAGS.map((tag) => <button key={tag.value} type="button" aria-pressed={(form.workoutTags ?? []).includes(tag.value)} onClick={() => toggleString("workoutTags", tag.value)} className={`rounded-full border px-3 py-1.5 text-xs ${(form.workoutTags ?? []).includes(tag.value) ? "border-orange-400 bg-orange-500 text-black" : "border-white/15 text-zinc-300"}`}>{tag.label}</button>)}</div></fieldset>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Edit description</span><textarea aria-label={`Edit description for ${editing.title}`} className={`${fieldClass} min-h-40 resize-y`} value={String(form.description ?? "")} onChange={(event) => setField("description", event.target.value)} /><span className="mt-1 block text-xs text-zinc-500">Description changes are saved with the Save changes button below.</span></label>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Video URL</span><input className={fieldClass} value={String(form.videoUrl ?? "")} onChange={(event) => setField("videoUrl", event.target.value || null)} placeholder="https://… or /objects/…" /></label>
          <div className="space-y-2"><div><p className="text-xs font-bold uppercase text-zinc-400">Diagram</p><p className="mt-1 text-xs text-zinc-500">Add or adjust the diagram, then clear its status when done.</p></div><div className="h-[min(55dvh,540px)] min-h-[320px]"><DrillDiagramBuilder value={(form.diagramData?.mode === "ball-handling" ? null : form.diagramData ?? null) as DrillDiagram | null} onChange={(diagram) => setField("diagramData", diagram as DrillDiagramData)} /></div></div>
          <fieldset className="space-y-2"><legend className="text-xs font-bold uppercase text-zinc-400">Statuses still needed</legend>{STATUS_ROWS.filter((row): row is { id: DrillTagReviewNeed; title: string } => row.id !== "complete").map((row) => <label key={row.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm">
            <input type="checkbox" checked={needs.includes(row.id)} onChange={() => toggleNeed(row.id)} className="accent-orange-500" />
            {needs.includes(row.id) ? <Circle className="h-4 w-4 text-orange-400" /> : <Check className="h-4 w-4 text-emerald-400" />}
            <span>{row.title}</span>
          </label>)}</fieldset>
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(null)} disabled={save.isPending} className="flex-1 border-white/15 bg-transparent"><X className="mr-2 h-4 w-4" />Cancel</Button><Button onClick={() => save.mutate()} disabled={save.isPending || !String(form.title ?? "").trim()} className="flex-1 bg-orange-500 font-bold text-black hover:bg-orange-400">{save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Save changes</Button></div>
        </div> : null}
      </DialogContent>
    </Dialog>
  </div>;
}
