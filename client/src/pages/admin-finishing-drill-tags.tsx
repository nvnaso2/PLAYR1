import { useMemo, useState } from "react";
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

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
type FinishingGroup = {
  id: string;
  label: string;
};

const GROUPS: FinishingGroup[] = [
  { id: "finishing-floaters-short-shots", label: "Floaters & Short Shots" },
  { id: "finishing-post-touch", label: "Post Shots & Fundamentals / Touch" },
  { id: "finishing-live-screens", label: "Live Drills & Ball Screens" },
  { id: "finishing-volume-skills", label: "Volume & Building Finishing Skills" },
];
const NEEDS: { id: DrillTagReviewNeed; label: string }[] = [
  { id: "diagram", label: "Needs diagram" },
  { id: "tags-time-difficulty", label: "Needs tags, time & difficulty" },
  { id: "description", label: "Needs description review" },
  { id: "video", label: "Needs video" },
];
const queryKey = ["/api/admin/drill-tag-review"];
const fieldClass = "w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-400";

function getNeedLabel(id: DrillTagReviewNeed) {
  return NEEDS.find((need) => need.id === id)?.label ?? id;
}

export default function AdminFinishingDrillTagsPage() {
  const { toast } = useToast();
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({ queryKey });
  const [selected, setSelected] = useState<ReviewDrill | null>(null);
  const [editing, setEditing] = useState<ReviewDrill | null>(null);
  const [form, setForm] = useState<Partial<ReviewDrill>>({});
  const [needs, setNeeds] = useState<DrillTagReviewNeed[]>([]);
  const drills = useMemo(() => {
    const groupIds = new Set(GROUPS.map((group) => group.id));
    return allDrills
      .filter((drill) => drill.category === "finishing" && drill.workoutTags?.some((tag) => groupIds.has(tag)))
      .map((drill) => ({
        ...drill,
        tagReviewNeeds: drill.tagReviewNeeds ?? [],
        groupId: drill.workoutTags?.find((tag) => groupIds.has(tag)) ?? GROUPS[0].id,
      }));
  }, [allDrills]);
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
      setSelected(updated);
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
  const setGroup = (groupId: string) => setField("workoutTags", [
    ...(form.workoutTags ?? []).filter((tag) => !GROUPS.some((group) => group.id === tag)),
    groupId,
  ]);

  return <main className="min-h-screen bg-[#10100f] px-3 py-5 text-white sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-400">Admin · Drill Tags</p>
          <h1 className="mt-2 font-heading text-2xl font-black uppercase tracking-wide sm:text-3xl">Finishing</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">Review each drill’s remaining work. Completed drills leave the board automatically.</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[.04] px-5 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-zinc-400">Finishing drills complete</p>
          <p className="mt-1 text-2xl font-black tabular-nums"><span className="text-orange-400">{completedCount}</span><span className="text-zinc-500"> / {drills.length}</span></p>
        </div>
      </header>

      {isLoading ? <div className="flex min-h-48 items-center justify-center text-sm text-zinc-400"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Loading finishing drills…</div> : null}
      {isError ? <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">Could not load the finishing drill board.</div> : null}
      {!isLoading && !isError && drills.length !== 18 ? <div role="status" className="rounded-xl border border-amber-500/25 bg-amber-500/[.06] p-3 text-sm text-amber-100">Found {drills.length} of the 18 requested drills. Missing records will appear when they are added to the finishing catalog.</div> : null}

      {GROUPS.map((group, groupIndex) => {
        const groupDrills = drills.filter((drill) => drill.groupId === group.id && drill.tagReviewNeeds.length > 0);
        return <section key={group.id} className="space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-3"><span className="font-mono text-xs text-orange-400">0{groupIndex + 1}</span><h2 className="font-heading text-lg font-bold uppercase">{group.label}</h2></div>
            <span className="text-xs tabular-nums text-zinc-500">{groupDrills.length} pending</span>
          </div>
          {groupDrills.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groupDrills.map((drill) => <button key={drill.id} type="button" onClick={() => setSelected(drill)} className="group min-w-0 rounded-xl border border-white/10 bg-[#191918] p-2 text-left transition hover:border-orange-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
              <DrillLibraryCard drill={drill} link={false} />
              <div className="flex min-h-9 flex-wrap items-center gap-1.5 px-2 pt-2">
                {!drill.tagReviewNeeds.length ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300"><Check className="h-3 w-3" />Complete</span> : drill.tagReviewNeeds.map((need) => <span key={need} className="rounded-full border border-orange-400/20 bg-orange-400/[.08] px-2 py-1 text-[9px] font-semibold text-orange-200">{getNeedLabel(need)}</span>)}
              </div>
            </button>)}
          </div> : <p className="rounded-lg border border-dashed border-white/10 p-4 text-sm text-zinc-500">No drills are waiting in this group.</p>}
        </section>;
      })}

      {completedCount > 0 ? <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2"><h2 className="font-heading text-lg font-bold uppercase text-emerald-300">Completed</h2><span className="text-xs tabular-nums text-emerald-300">{completedCount} complete</span></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{drills.filter((drill) => drill.tagReviewNeeds.length === 0).map((drill) => <button key={drill.id} type="button" onClick={() => setSelected(drill)} className="group min-w-0 rounded-xl border border-emerald-500/20 bg-[#191918] p-2 text-left transition hover:border-emerald-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
          <DrillLibraryCard drill={drill} link={false} />
          <div className="flex min-h-9 items-center gap-1.5 px-2 pt-2"><span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-300"><Check className="h-3 w-3" />Complete</span></div>
        </button>)}</div>
      </section> : null}
    </div>

    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto border-white/10 bg-[#171615] text-zinc-100 sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-heading text-xl font-black uppercase">Drill details</DialogTitle><DialogDescription className="text-zinc-400">This is the same drill card players see in the library.</DialogDescription></DialogHeader>
        {selected ? <div className="space-y-4">
          <DrillLibraryCard drill={selected} link={false} />
          <div className="flex flex-wrap gap-2">{selected.tagReviewNeeds.length ? selected.tagReviewNeeds.map((need) => <span key={need} className="rounded-full border border-orange-400/20 bg-orange-400/[.08] px-2.5 py-1 text-xs text-orange-200">{getNeedLabel(need)}</span>) : <span className="text-sm text-emerald-300">All work complete</span>}</div>
          <Button onClick={() => beginEdit(selected)} className="w-full bg-orange-500 font-bold text-black hover:bg-orange-400"><Pencil className="mr-2 h-4 w-4" />Edit drill</Button>
        </div> : null}
      </DialogContent>
    </Dialog>

    <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !save.isPending) setEditing(null); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto border-white/10 bg-[#171615] text-zinc-100 sm:max-w-3xl">
        <DialogHeader><DialogTitle className="font-heading text-xl font-black uppercase">Edit finishing drill</DialogTitle><DialogDescription className="text-zinc-400">Update the drill and mark each finished task to remove it from the board.</DialogDescription></DialogHeader>
        {editing ? <div className="space-y-5">
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Drill title</span><input className={fieldClass} value={String(form.title ?? "")} onChange={(event) => setField("title", event.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Minutes</span><input className={fieldClass} type="number" min="1" value={form.duration ? Math.round(form.duration / 60) : ""} onChange={(event) => setField("duration", event.target.value ? Number(event.target.value) * 60 : null)} /></label>
            <label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Difficulty</span><select className={fieldClass} value={String(form.difficulty ?? "beginner")} onChange={(event) => setField("difficulty", event.target.value as Drill["difficulty"])}>{["beginner", "intermediate", "advanced", "elite"].map((level) => <option key={level} value={level}>{level}</option>)}</select></label>
            <label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Finishing group</span><select className={fieldClass} value={String((form.workoutTags ?? []).find((tag) => GROUPS.some((group) => group.id === tag)) ?? "")} onChange={(event) => setGroup(event.target.value)}>{GROUPS.map((group) => <option key={group.id} value={group.id}>{group.label}</option>)}</select></label>
          </div>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Player-facing description</span><textarea className={`${fieldClass} min-h-40 resize-y`} value={String(form.description ?? "")} onChange={(event) => setField("description", event.target.value)} /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Video URL</span><input className={fieldClass} value={String(form.videoUrl ?? "")} onChange={(event) => setField("videoUrl", event.target.value || null)} placeholder="https://… or /objects/…" /></label>
          <div className="space-y-2"><div><p className="text-xs font-bold uppercase text-zinc-400">Diagram</p><p className="mt-1 text-xs text-zinc-500">Add or adjust the drill diagram, then mark the diagram task complete.</p></div><div className="h-[min(55dvh,540px)] min-h-[320px]"><DrillDiagramBuilder value={(form.diagramData?.mode === "ball-handling" ? null : form.diagramData ?? null) as DrillDiagram | null} onChange={(diagram) => setField("diagramData", diagram as DrillDiagramData)} /></div></div>
          <fieldset className="space-y-2"><legend className="text-xs font-bold uppercase text-zinc-400">Work still needed</legend>{NEEDS.map((need) => <label key={need.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm">
            <input type="checkbox" checked={needs.includes(need.id)} onChange={() => toggleNeed(need.id)} className="accent-orange-500" />
            {needs.includes(need.id) ? <Circle className="h-4 w-4 text-orange-400" /> : <Check className="h-4 w-4 text-emerald-400" />}
            <span>{need.label}</span>
          </label>)}</fieldset>
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(null)} disabled={save.isPending} className="flex-1 border-white/15 bg-transparent"><X className="mr-2 h-4 w-4" />Cancel</Button><Button onClick={() => save.mutate()} disabled={save.isPending || !String(form.title ?? "").trim()} className="flex-1 bg-orange-500 font-bold text-black hover:bg-orange-400">{save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Save changes</Button></div>
        </div> : null}
      </DialogContent>
    </Dialog>
  </main>;
}
