import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Circle, Loader2, Pencil, X } from "lucide-react";
import { Link } from "wouter";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { BallHandlingDiagramBuilder } from "@/components/ball-handling-diagram-builder";
import type { BallHandlingDiagramData } from "@/components/ball-handling-diagram-builder";
import { Button } from "@/components/ui/button";
import { AdminDrillTagSectionTabs } from "@/components/admin-drill-tag-section-tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Drill, DrillDiagramData, DrillTagReviewNeed, DrillVariation } from "@shared/schema";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
const BASIC_DRILL_IDS = new Set([
  "3148180f-d690-463b-8f91-97436a69c007", // Between the Legs
  "dd64db9d-7b9d-4179-8b28-c98f85511863", // In & Outs
  "987656eb-f002-49ee-8dd3-219d454c3e21", // Behind the Back
  "6d4194de-fd74-46a2-8389-b89bdedc47ed", // Crossovers
  "f460f721-91ba-40c9-a40f-85f1f6b71e19", // Pound Dribbles
]);
const COMBO_DRILL_IDS = new Set([
  "38cf94fc-3422-4529-af9f-147a4d6be5e0", // In & Out Crossover
  "e43f72a7-68c2-44e3-af44-7ee1a1181bf5", // Cross Between
  "8079ed4b-955a-43a6-a5e8-67bd9053a119", // Cross Behind
  "e7d6e9db-a395-40ae-bf1e-1b680ea0b988", // Between Behind
  "018baa12-a54e-40b0-8606-32af359be284", // Cross Between Behind
]);
const MOVING_DRILL_IDS = new Set([
  "55cfc6a9-48ab-4616-847e-cf4762091c53", // Moving Crossovers
  "edb2a01a-8408-412e-8c49-7ac75f7daf65", // Moving Betweens
  "7dbdc390-7c51-482e-81ba-4172c9aa1ae3", // Moving Behinds
  "c4ee40dd-fc07-4756-a97c-888bf8aa9b46", // Moving Cross Behind
  "7200634e-3f3e-42ab-ae99-5f3976e697e1", // Moving Cross Between
  "b39a57a8-7c5c-49dd-8fee-2200d1646816", // Moving Between Behind
  "5ba692c6-6a3d-4567-9cd3-7a08980ce182", // Moving In & Out Crossover
]);
const TWO_BALL_POUND_PARENT_ID = "c8f3bbd4-c4a0-4d44-9b35-e2b0c5b16dce";
const TWO_BALL_DRILL_IDS = new Set([
  TWO_BALL_POUND_PARENT_ID, // 2 Ball Pound Dribbles
  "97fe0955-27e8-4891-b59d-9e2d8b3d495b", // 2 Ball Crossovers
  "36831906-5c6f-4a22-950b-af8fd38fb8f3", // 2 Ball Behind the Backs
  "ef521c55-057e-4679-9df7-77e1a1a67260", // 2 Ball Juggling Drill
  "6d834cdb-73fd-43af-817e-eac7d09ea0e5", // 2 Ball Between the Legs
]);
const TENNIS_BALL_POUND_PARENT_ID = "46656a8a-61d5-475d-9c58-ecf4a80b9dc4";
const TENNIS_BALL_DRILL_IDS = new Set([
  TENNIS_BALL_POUND_PARENT_ID, // Tennis Ball Pound Dribbles
  "75f612e3-2f60-4d0c-8d36-15e64701e32d", // Tennis Ball Behind the Back
  "7fc3d812-4434-4731-823f-6d7be416266f", // Tennis Ball Between the Legs
  "9f42efc6-7f42-402f-90b5-7183abf43e73", // Tennis Ball Crossovers
]);
const PLAIN_DRIBBLING_DRILL_IDS = new Set([
  "2c0a858a-005e-48af-b3ae-69a7a3183f13", // Double Hang Cross
  "f61f5c97-379a-4dbe-a4fc-56e41bc69320", // Jimmy Butler Drill
  "504b6c9e-d519-4ff3-be43-775155996ee9", // 3 High, 3 Low
  "73acb812-ea3e-4748-98c5-a4069222d7f2", // 2 High, 2 Low
  "19c8b173-d360-4bd0-b28e-4663df7e2a59", // 1 High, 1 Low
  "ebc99100-ad00-45e6-98fa-b87655974580", // Spider Dribble
  "b8a8549b-3fb1-449a-8469-3f6bbad96c9c", // Wide to Close Dribble Drill
  "6c37497f-0328-4abd-aeb4-85b31b305d20", // Pyramid Ball Handling
]);
const ALL_BALL_HANDLING_DRILL_IDS = new Set([...BASIC_DRILL_IDS, ...COMBO_DRILL_IDS, ...MOVING_DRILL_IDS, ...TWO_BALL_DRILL_IDS, ...TENNIS_BALL_DRILL_IDS, ...PLAIN_DRIBBLING_DRILL_IDS]);
const TAGS = [
  { value: "basics", label: "Basics" },
  { value: "combo-moves", label: "Combo Moves" },
  { value: "ball-handling-drills", label: "Drills" },
  { value: "tennis-ball", label: "Tennis Ball" },
  { value: "two-ball", label: "2 Ball" },
  { value: "moving", label: "Moving" },
];
const STATUS_ROWS: { id: DrillTagReviewNeed | "complete"; title: string }[] = [
  { id: "diagram", title: "Needs Diagram" },
  { id: "tags-time-difficulty", title: "Needs Tags, Time & Difficulty" },
  { id: "description", title: "Needs Description" },
  { id: "video", title: "Needs Video" },
  { id: "complete", title: "Completed Drills" },
];
const queryKey = ["/api/admin/drill-tag-review"];
const fieldClass = "w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-400";
const gridClass = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";
const variationTemplate: DrillVariation[] = [
  { id: "low-left", title: "Low · Left", videoUrl: null },
  { id: "low-right", title: "Low · Right", videoUrl: null },
  { id: "medium-left", title: "Medium · Left", videoUrl: null },
  { id: "medium-right", title: "Medium · Right", videoUrl: null },
  { id: "high-left", title: "High · Left", videoUrl: null },
  { id: "high-right", title: "High · Right", videoUrl: null },
];
const twoBallVariationTemplate: DrillVariation[] = [
  { id: "low-alternate", title: "Low · Alternate Rhythm", videoUrl: null },
  { id: "low-same-time", title: "Low · Same-Time Rhythm", videoUrl: null },
  { id: "medium-alternate", title: "Medium · Alternate Rhythm", videoUrl: null },
  { id: "medium-same-time", title: "Medium · Same-Time Rhythm", videoUrl: null },
  { id: "high-alternate", title: "High · Alternate Rhythm", videoUrl: null },
  { id: "high-same-time", title: "High · Same-Time Rhythm", videoUrl: null },
];
const tennisBallVariationTemplate: DrillVariation[] = [
  { id: "right-hand", title: "Right Hand", videoUrl: null },
  { id: "left-hand", title: "Left Hand", videoUrl: null },
];

export default function AdminBallHandlingBasicsPage() {
  const { toast } = useToast();
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({
    queryKey,
    staleTime: 0,
    refetchOnMount: "always",
  });
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey });
  }, []);
  const drills = useMemo(() => allDrills.filter((drill) => ALL_BALL_HANDLING_DRILL_IDS.has(drill.id)).map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] })), [allDrills]);
  const [editing, setEditing] = useState<ReviewDrill | null>(null);
  const [form, setForm] = useState<Partial<ReviewDrill>>({});
  const [needs, setNeeds] = useState<DrillTagReviewNeed[]>([]);
  const completed = drills.filter((drill) => !drill.tagReviewNeeds.length).length;

  const save = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("Choose a drill first");
      const diagramData = form.diagramData?.mode === "ball-handling"
        ? { ...form.diagramData, playerView: form.workoutTags?.includes("moving") ? "side" as const : undefined }
        : form.diagramData;
      const response = await apiRequest("PATCH", `/api/admin/ball-handling-basics/${editing.id}`, { ...form, diagramData, tagReviewNeeds: needs });
      return response.json() as Promise<ReviewDrill>;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<ReviewDrill[]>(queryKey, (current = []) => current.map((drill) => drill.id === updated.id ? updated : drill));
      void queryClient.invalidateQueries({ queryKey: ["/api/drills"] });
      toast({ title: needs.length ? "Ball Handling drill updated" : "Drill marked complete" });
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
      skillTags: drill.skillTags?.length ? drill.skillTags : ["ball-handling"],
      workoutTags: drill.workoutTags ?? [],
      drillVariations: drill.id === "f460f721-91ba-40c9-a40f-85f1f6b71e19"
        ? (drill.drillVariations?.length ? drill.drillVariations : variationTemplate)
        : drill.id === TWO_BALL_POUND_PARENT_ID
          ? (drill.drillVariations?.length ? drill.drillVariations : twoBallVariationTemplate)
        : drill.id === TENNIS_BALL_POUND_PARENT_ID
          ? (drill.drillVariations?.length ? drill.drillVariations : tennisBallVariationTemplate)
        : drill.drillVariations ?? [],
    });
    setNeeds([...drill.tagReviewNeeds]);
  };
  const setField = (key: keyof ReviewDrill, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  const toggle = (key: "skillTags" | "workoutTags", value: string) => {
    const current = form[key] ?? [];
    setField(key, current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };
  const updateVariation = (index: number, patch: Partial<DrillVariation>) => {
    const variations = [...(form.drillVariations ?? variationTemplate)];
    variations[index] = { ...variations[index], ...patch };
    setField("drillVariations", variations);
  };

  return <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-xl font-bold sm:text-2xl">Drill Tags · Ball Handling</h1><div className="mt-3"><AdminDrillTagSectionTabs active="ball-handling" /></div></div>
      <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-right"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Completed</p><p className="text-lg font-bold tabular-nums"><span className="text-primary">{completed}</span> / {drills.length}</p></div>
    </div>
    {isLoading && <div className={gridClass}>{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-lg bg-muted/40" />)}</div>}
    {isError && <p role="alert" className="text-sm text-destructive">Could not load Ball Handling drills.</p>}
    {!isLoading && !isError && <div className="space-y-7">{STATUS_ROWS.map((row) => {
      const rowDrills = drills.filter((drill) => row.id === "complete" ? !drill.tagReviewNeeds.length : drill.tagReviewNeeds.includes(row.id));
      return <section key={row.id}><div className="mb-3 flex justify-between"><h2 className="font-heading text-lg font-black uppercase tracking-wide">{row.title}</h2><span className="text-xs text-muted-foreground">{rowDrills.length}</span></div>
        {rowDrills.length ? <div className="flex snap-x gap-3 overflow-x-auto pb-3">{rowDrills.map((drill) => <div key={`${row.id}-${drill.id}`} className="relative w-[190px] shrink-0 snap-start sm:w-[220px]">
            <DrillLibraryCard drill={drill} href={`/drill/${drill.id}?from=admin-ball-handling-basics`} />
            <Button type="button" variant="secondary" size="icon" aria-label={`Edit ${drill.title}`} onClick={() => beginEdit(drill)} className="absolute right-1.5 top-1.5 z-10 h-8 w-8 border border-white/20 bg-zinc-950/85 text-white"><Pencil className="h-4 w-4" /></Button>
          </div>)}</div> : <p className="text-sm text-muted-foreground">No drills in this status.</p>}
      </section>;
    })}</div>}
    <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !save.isPending) setEditing(null); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto border-white/10 bg-[#171615] text-zinc-100 sm:max-w-5xl">
        <DialogHeader><DialogTitle className="font-heading text-xl font-black uppercase">Edit Ball Handling drill</DialogTitle><DialogDescription className="text-zinc-400">Edit drill content and clear completed statuses below.</DialogDescription></DialogHeader>
        {editing && <div className="space-y-5">
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Title</span><input className={fieldClass} value={String(form.title ?? "")} onChange={(e) => setField("title", e.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Minutes</span><input className={fieldClass} type="number" min="1" value={form.duration ? Math.round(form.duration / 60) : ""} onChange={(e) => setField("duration", e.target.value ? Number(e.target.value) * 60 : null)} /></label><label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Difficulty</span><select className={fieldClass} value={String(form.difficulty ?? "beginner")} onChange={(e) => setField("difficulty", e.target.value as Drill["difficulty"])}>{["beginner", "intermediate", "advanced", "elite"].map((level) => <option key={level}>{level}</option>)}</select></label></div>
          <fieldset><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Tags</legend><div className="flex flex-wrap gap-2">{TAGS.map((tag) => <button key={tag.value} type="button" aria-pressed={(form.workoutTags ?? []).includes(tag.value)} onClick={() => toggle("workoutTags", tag.value)} className={`rounded-full border px-3 py-1.5 text-xs ${(form.workoutTags ?? []).includes(tag.value) ? "border-orange-400 bg-orange-500 text-black" : "border-white/15 text-zinc-300"}`}>{tag.label}</button>)}</div></fieldset>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Description</span><textarea className={`${fieldClass} min-h-32`} value={String(form.description ?? "")} onChange={(e) => setField("description", e.target.value)} /></label>
          {editing.id === "f460f721-91ba-40c9-a40f-85f1f6b71e19" || editing.id === TWO_BALL_POUND_PARENT_ID || editing.id === TENNIS_BALL_POUND_PARENT_ID ? <fieldset className="space-y-3"><legend className="text-xs font-bold uppercase text-zinc-400">Variation videos</legend>{(form.drillVariations ?? (editing.id === TWO_BALL_POUND_PARENT_ID ? twoBallVariationTemplate : editing.id === TENNIS_BALL_POUND_PARENT_ID ? tennisBallVariationTemplate : variationTemplate)).map((variation, index) => <div key={variation.id} className="grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-[10rem_1fr]"><span className="self-center text-sm font-semibold">{variation.title}</span><input className={fieldClass} aria-label={`${variation.title} video URL`} value={variation.videoUrl ?? ""} placeholder="Video URL" onChange={(e) => updateVariation(index, { videoUrl: e.target.value || null })} /></div>)}</fieldset> : <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Video URL</span><input className={fieldClass} value={String(form.videoUrl ?? "")} onChange={(e) => setField("videoUrl", e.target.value || null)} placeholder="https://… or /objects/…" /></label>}
           <div><p className="mb-2 text-xs font-bold uppercase text-zinc-400">Ball Handling diagram</p><div className="h-[min(68dvh,620px)] min-h-[400px]"><BallHandlingDiagramBuilder value={(form.diagramData?.mode === "ball-handling" ? form.diagramData : null) as BallHandlingDiagramData | null} sideView={(form.workoutTags ?? []).includes("moving")} tennisBallMode={TENNIS_BALL_DRILL_IDS.has(editing.id)} onChange={(diagram) => setField("diagramData", diagram as DrillDiagramData)} /></div></div>
          <fieldset><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Statuses still needed</legend>{STATUS_ROWS.filter((row): row is { id: DrillTagReviewNeed; title: string } => row.id !== "complete").map((row) => <label key={row.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm"><input type="checkbox" checked={needs.includes(row.id)} onChange={() => setNeeds((current) => current.includes(row.id) ? current.filter((item) => item !== row.id) : [...current, row.id])} />{needs.includes(row.id) ? <Circle className="h-4 w-4 text-orange-400" /> : <Check className="h-4 w-4 text-emerald-400" />}<span>{row.title}</span></label>)}</fieldset>
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(null)} className="flex-1 border-white/15 bg-transparent"><X className="mr-2 h-4 w-4" />Cancel</Button><Button onClick={() => save.mutate()} disabled={save.isPending || !String(form.title ?? "").trim()} className="flex-1 bg-orange-500 font-bold text-black">{save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Save changes</Button></div>
        </div>}
      </DialogContent>
    </Dialog>
  </div>;
}
