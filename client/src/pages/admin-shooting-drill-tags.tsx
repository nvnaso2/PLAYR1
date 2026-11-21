import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Circle, Loader2, Pencil, X } from "lucide-react";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { AdminDrillTagSectionTabs } from "@/components/admin-drill-tag-section-tabs";
import { DrillDiagramBuilder } from "@/components/drill-diagram-builder";
import type { DrillDiagram } from "@/components/drill-diagram-builder";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DRILL_TAG_CATALOG_IDS } from "@/lib/drill-tag-catalog";
import type { Drill, DrillDiagramData, DrillTagReviewNeed } from "@shared/schema";
import { WORKOUT_SKILL_OPTIONS, type WorkoutSkillTag } from "@shared/workout-builder-taxonomy";

type ReviewDrill = Drill & { tagReviewNeeds: DrillTagReviewNeed[] };
const DRILL_IDS = new Set([
  "c4d8af75-8917-4321-a726-a4f581bbd8a3", // Full Court Star Drill
  "dd20e737-bdf5-45b2-b9f9-f36c6681cd90", // Side Step
  "dd59c7f0-a669-45b2-945b-a72a4e7a77cc", // Top of the Key 3's
  "c51478b0-f59c-4e98-94cb-ee8e17ee54d7", // 3 Minute Shooting
  "e4be0c29-fb6c-489a-a60a-79c3390db7d4", // No Walking Mid Range Pull Ups
  "9695e0ae-3a20-44ae-894e-26cfdeda76d1", // Corner to Corner 3's
  "ae248998-ecac-4ff5-8ff2-bb563322c127", // Conditioning Free Throws
  "8b5d7f41-6c98-4a41-8a23-ee9ca3a318e7", // 17's w/ Mid Range Pullups
  "8b6cba7f-0c1c-45bc-9468-ad0bcb2f8078", // 17's w/ Free Throws
  "18094142-943d-4a94-bd52-ea3f9e926734", // Ball Screen Drill #1
  "971eeab7-0a35-4ea4-9d28-ce7ede0dcad6", // Ball Screen Drill #2
  "d214c8b2-5d49-4a8b-bd7e-ecabb3b55cff", // Combo Move High Ball Screen Down Hill Attack Pop 3
  "d8ff2c9b-6686-4588-949e-dfabcd65ee01", // Combo Move High Ball Screen Down Hill Attack 2 Dribble MR
  "8651749a-3a6d-420e-9d13-85c98adf493a", // Combo Set Up High Ball Screen — 1 Dribble Pull Up
  "ebcd84b9-c639-4252-a04a-91740412275e", // Combo Set Up High Ball Screen — Pull Up 3
  "8a605de9-c4e7-485b-aad3-90c354410f4d", // 5 Minute Shooting
  "25e83ad1-e32c-4b71-952e-fc60024ad881", // Masterclass Volume Shooting
  "2c41698b-06b4-428b-a62e-9cf852168138", // Around the World
  "90c6fb0d-b3ae-4f49-a83f-9ecdfbc70648", // Free Throws variations parent
  "4995b77f-dbe9-400a-8fcb-941f4a451398", // Catch & Shoot 3's variations parent
  "9b68fc0a-91de-4ed5-9033-6e6b60a9299e", // Mid Range Pull-ups variations parent
  "4ff2617f-eead-4c0c-a3df-ac6be4352775", // Catch & Shoot Mid-Range variations parent
  "84b007ff-2b83-45d2-8552-c4decfa01a0b", // Phoenix Suns 8-0 Bubble Drill
  "ca7c7b90-7da3-4c7f-a5da-f6ff0f9d5df6", // 2 in a Row to Move On
  "2920cdeb-7bab-4bd4-a2d4-eaf872f5265b", // Make ___ FT's to Leave
  "1ace8a05-b0f4-4d5c-ae72-7494242b3f16", // Steph Curry Final Challenge
  "807bb61c-1400-4b33-9773-f6da14d3c72e", // 1-2-3-5 Shooting Game
  "3951ef66-faef-4df0-8497-60070a1c5f6a", // 50 Point Game Challenge
  "d05870e6-5c34-4fc5-8769-68ab5f7cdd4c", // Make X Mid Range's in a Row
  "4fa73ddc-7b6c-42be-b1da-f11600b47ede", // Pressure Free Throws
  "b6893568-6b5c-4408-8e01-5c79bba8536a", // Make X 3's in a Row
  "95ba029a-cb76-4864-8e9a-f3fc00f40ed1", // 2nd Hash
  "74b5b58b-27c3-4292-aea4-0c49a128c2e2", // Form Shots — Penny
  "700beffa-3bc6-40e4-b3c5-ae3407b5c355", // Free-Throw-Level Side Step — Follow-Through
  "2c0a2137-060d-47a6-b637-b2c9f1691563", // Form Shots — 1 Handed
  "dee9676f-64b7-466e-a3f9-915a97aa701b", // Side Step 2nd Hash — Hold Follow-Through
  "7cc0c2c9-dba6-4553-98d5-d99b4bee2b63", // 3rd Hash
  "1cb0cff8-114e-4405-8073-e340ee06575e", // Form Shots — Ball Moves First
  "48856b15-2fce-4414-bdbe-c633b90fd91b", // Form Shots — Hips Load
  "0c1eb608-3dfd-4d44-a9e1-29c5a8cc1ab4", // Form Shots Balance & Floor
  "42326ed2-e245-43c8-83d9-a41e429b8b13", // The Warmup
  "0d0d362f-e7e1-435f-bc6d-58feb29dea1e", // Form Shots — Guide Hand Off
  "f74eb037-d6be-42e1-a1b3-b31a873807d9", // Form Shots
  "f48c1adf-0d5d-477f-b01a-c7f0a4f9e1ba", // Bounce Set 3s
  "150eee91-ec47-41b2-853e-373c53d5d728", // Bounce Set Mid Range
  "fd4b7393-657c-4400-a0eb-b7c10f6610b6", // Spin Shots
  "e87d1c6b-2f5b-4415-885d-cb338e9be3ed", // Jab Return
  "52773440-0c12-4ba8-9eb9-2dc39d44ed69", // Turnarounds
  "b89ccb1d-034c-4a1a-b4f2-5cd972a0b8f0", // 1 Leg 2 Foot Shot Balance Shots
  "80d4387b-ada7-405b-b644-36e3b60d037b", // 1 Leg 1 Footed Shot Balance Shots
  "e2a8bba1-aab7-42c0-8007-76717a41585f", // 1 Dribble Step Forwards
  "9c0c1982-0250-4d7c-b316-c9951d2767c8", // 1-Dribble Set Shot
  "0ee8d6c4-ba66-4c63-834f-c4fc7cfeca78", // Alternate 1-2 / 2-Foot Step-Ins
  "d1e98cbb-47df-4569-8e6e-61c8b4e674da", // 2 Foot Catch & Shoot 3's
  "5c56858c-b0d0-464b-893f-575887769eb2", // 2 Foot Catch and Shoot Mid Ranges
  "aa9960ba-cf01-47f9-94d2-2129309d5bbd", // 1-2 Mid Range Footwork
  "bd0b3053-f01d-4f70-9efb-da802a584888", // 1-2 3 Pointer Footwork
  "cb6ceabc-c46f-420d-81b2-4fee7832c6ab", // Calibration Shots
  "3575e9d2-22da-4477-a9ce-c448f6dbd941", // Eyes Closed Free Throws
  "a8a7f18e-4236-4b04-90f8-7d070d88478b", // Triple Threat Jab and Attack MR
  "51e0bbc9-c8c2-4bf5-93c2-566528fda3d0", // Star Drill
  "79ac0dbb-e688-46ea-99a9-0b445ca61ef3", // Shoulder Squaring Drill
  "756cf02d-5ed3-41b4-96a5-b7d48733a73d", // 3 Dribbles Attacking
  "61c8f967-1a01-47a7-acc0-ed77b88d1c29", // Curl 2 Dribble Pull Ups
  "db4d8dd5-a1fe-4249-9d9c-b1815dde464f", // Quick Dribble 3's
  "89a48a2d-8e8f-4825-a510-0ee2dda04dd0", // Curry Drill
  "75aed8a1-dfcf-4ff0-a07d-ee2c53989449", // 3 Little Dips From Deep
  "ede48d4c-6796-4a0e-b7bc-c41aeada45b1", // Dame Drill
  "97fc97f5-3596-4f7f-969f-deec153a860f", // Over the Backboard
  "8bd17a65-037b-4118-acf6-d010ab8c0d38", // Dribble Pick Up Shooting
  "a65f225c-4528-4b54-861b-b005b628d96a", // Cross-Tween Midi Pull-Up — Low Lunge
  "64585b2f-a00b-4027-8032-01a84968c8c0", // Chaos Dribbling
  "b3a380d0-2df4-463e-9a31-1130c14ebdd8", // Spin-Out Leg Kicks
  "a0069a43-4bc8-4d00-9f98-b73f0710f545", // Pull Up 3's
  "456c1151-ca49-4069-9bb7-659cb30b717b", // Attack Dribble Quick Pound Stop MR
  "bbdb2588-0555-4ada-af52-0c9bd2a1eb51", // Attack Dribble Quick Pound Stop 3PT
  "20277b1e-3c9b-4106-b877-e3dc908a8103", // Attack Dribble Quick Pound Stop Tween Float
  "ceb47841-d3f0-44c2-ace5-f2ac9f26e117", // Mid Range 5 Shot Creation Moves
  "51286de0-ca86-4719-a2ca-1c0651d93803", // 3 Point 5 Shot Creation Moves
  "9be5899b-7113-4fef-baee-145c79a60676", // Start From Logo 2 Dribbles Pull Up
  "e8d4aaef-bab5-41a6-9545-b7d7fea23df6", // Behind the Back Rhythm Shooting
  "a868a40d-ff2e-4524-8e79-b614e58aeaab", // Behind the Back Quick Pull Up Drill
  "cde77a73-776f-405c-bfdb-e6a28cc043c6", // Behind the Back Step Backs
  "898b30a3-1ef6-4f6b-a3e4-e0e42785aabc", // Transition 3's
  "a7c49200-c516-4459-ab2f-ae16ddd48548", // Step Back 3's
  "0d149f38-8ed5-4ec2-b9da-86755e4e02f4", // Tween Behind Tween Step Back
  "2a6f69e8-c56f-4827-9e69-c0170b669111", // High Arcing 3's
  "6af3e7ac-a789-418b-9088-0c73b5fdf9ff", // High Arcing Mid Range Pullups
  "87f47e7e-7a88-4ef1-8f74-67ba664d4e5a", // Crossover Gather Pullups
  "9c2bffd7-a152-460a-b55c-8237ecc3beaf", // Float & Gather Pull Ups
  "baf8110a-8acc-4d4e-81f7-d333e6c37841", // Find Your Range
  "934d0496-2d8a-4896-a99d-c9f95f1c8887", // 3 Point Off Ball Shooting
  "64eb432b-6479-4996-b3f8-e5ca815791e6", // Curling Wing 3's
  "b9ac1f34-40b5-4946-a326-08897ec9582e", // Split Action Shooting
  "bb411e61-1120-41c0-b9b0-1a9db2a065e1", // Sprint to Corner
  "dc6d6dad-bb12-4e44-864b-0916b0300322", // Duncan Robinson Drill
  "24432828-caf4-41a6-91e2-ce8405e6833a", // 1 Dribble Elbow Pull Ups
  "6231dcfa-53ea-4123-a545-5c28c429def7", // 2 Dribble Elbow Pull Ups
  "527d4a31-9078-4745-829c-934c7e5c7782", // Quick 1 Dribbles
  "28158594-97bd-437d-b0a9-cc1623609a96", // Zig-Zag Tween Pull-Ups
  "c9477bab-5eb7-4d87-a019-7b257a7e958f", // In-Out Push Cross Quick Pull-Up
  "081c7220-5a7d-4f5b-9832-01d105a07fe3", // Elbow Jumpers
  "1d69d1f3-2b7a-4e3c-99da-17301648aa2f", // Side Twist Shots
  "9a57b5f7-300b-4d7c-ad3d-320c2471a885", // 3 Little Dips
  "df747da2-3ddd-4869-8403-526aacca9fdb", // Wing to Wing 3's
  "5306312c-17a8-4d6c-b4f9-d5f4e865ad22", // 12345 Catch & Shoot 3's
  "b333c71a-e2d4-4035-ba68-a2da925ae46a", // 3-2-1 Wing
  "1898f1d5-a550-4030-a918-c4efb09714a6", // Gentle Shooting
  "dec45888-8ea5-41f4-9842-d88c0f57d7a7", // Heat Up 3's
  "46d14512-45fc-4e72-a320-c8a6517d2cf0", // Full-Court Layups Into Pull-Ups
  "69d630a2-c984-4d40-8554-8af8250f5d73", // Bounce Pass Cone Drill
  "b481f8f8-10ee-4c2f-827b-8246c8697d84", // Block on Wall Passing Drill
]);
const FORMAT_TAGS = [
  { value: "form", label: "Form" },
  { value: "balance", label: "Balance" },
  { value: "shooting-drills", label: "Drills" },
  { value: "volume", label: "Volume" },
  { value: "live", label: "Live" },
  { value: "competitions", label: "Competitions" },
  { value: "conditioning", label: "Conditioning" },
];
const VARIATION_TEMPLATES: Record<string, Drill["drillVariations"]> = {
  "90c6fb0d-b3ae-4f49-a83f-9ecdfbc70648": [2, 5, 10, 20, 50, 100].map((count) => ({ id: `makes-${count}`, title: `${count} Makes`, targetReps: count, durationSeconds: ({ 2: 60, 5: 90, 10: 120, 20: 300, 50: 600, 100: 900 } as Record<number, number>)[count], difficulty: count >= 50 ? "intermediate" as const : "beginner" as const, videoUrl: null })),
  "4995b77f-dbe9-400a-8fcb-941f4a451398": [25, 50, 100, 200].map((count) => ({ id: `shots-${count}`, title: `${count} Shots`, targetReps: count, durationSeconds: ({ 25: 480, 50: 900, 100: 1200, 200: 2700 } as Record<number, number>)[count], difficulty: count >= 200 ? "advanced" as const : count >= 50 ? "intermediate" as const : "beginner" as const, videoUrl: null })),
  "9b68fc0a-91de-4ed5-9033-6e6b60a9299e": [25, 40, 50].map((count) => ({ id: `pullups-${count}`, title: `${count} Pull-Ups`, targetReps: count, durationSeconds: ({ 25: 300, 40: 420, 50: 540 } as Record<number, number>)[count], difficulty: count >= 40 ? "intermediate" as const : "beginner" as const, videoUrl: null })),
  "4ff2617f-eead-4c0c-a3df-ac6be4352775": [25, 50, 100].map((count) => ({ id: `midrange-${count}`, title: `${count} Makes`, targetReps: count, durationSeconds: ({ 25: 300, 50: 600, 100: 1200 } as Record<number, number>)[count], difficulty: count >= 50 ? "intermediate" as const : "beginner" as const, videoUrl: null })),
};
const STATUS_ROWS: { id: DrillTagReviewNeed | "complete"; title: string }[] = [
  { id: "diagram", title: "Needs Diagram" },
  { id: "tags-time-difficulty", title: "Needs Tags, Time & Difficulty" },
  { id: "description", title: "Needs Description" },
  { id: "video", title: "Needs Video" },
  { id: "complete", title: "Completed Drills" },
];
const queryKey = ["/api/admin/drill-tag-review"];
const fieldClass = "w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-400";

export default function AdminShootingDrillTagsPage() {
  const { toast } = useToast();
  const { data: allDrills = [], isLoading, isError } = useQuery<ReviewDrill[]>({
    queryKey,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const [activeTag, setActiveTag] = useState("shooting-drills");
  const [editing, setEditing] = useState<ReviewDrill | null>(null);
  const [form, setForm] = useState<Partial<ReviewDrill>>({});
  const [needs, setNeeds] = useState<DrillTagReviewNeed[]>([]);
  const drills = useMemo(() => allDrills.filter((drill) =>
    DRILL_TAG_CATALOG_IDS.has(drill.id) && DRILL_IDS.has(drill.id) && drill.category === "shooting",
  ).map((drill) => ({ ...drill, tagReviewNeeds: drill.tagReviewNeeds ?? [] })), [allDrills]);
  const categoryDrills = drills.filter((drill) => (drill.workoutTags ?? []).includes(activeTag));
  const completed = categoryDrills.filter((drill) => !drill.tagReviewNeeds.length).length;
  const shown = categoryDrills.filter((drill) => true);
  const save = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("Choose a drill first");
      const response = await apiRequest("PATCH", `/api/admin/shooting-drill-board/${editing.id}`, { ...form, tagReviewNeeds: needs });
      return response.json() as Promise<ReviewDrill>;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<ReviewDrill[]>(queryKey, (current = []) => current.map((drill) => drill.id === updated.id ? updated : drill));
      void queryClient.invalidateQueries({ queryKey: ["/api/drills"] });
      toast({ title: needs.length ? "Drill updated" : "Drill marked complete" });
      setEditing(null);
    },
    onError: (error: Error) => toast({ title: "Could not save drill", description: error.message, variant: "destructive" }),
  });
  const beginEdit = (drill: ReviewDrill) => {
    const defaultSkillTag = WORKOUT_SKILL_OPTIONS.some((option) => option.value === drill.category)
      ? drill.category as WorkoutSkillTag
      : "shooting";
    setEditing(drill);
    setForm({ title: drill.title, description: drill.description, duration: drill.duration, difficulty: drill.difficulty, videoUrl: drill.videoUrl, diagramData: drill.diagramData, skillTags: drill.skillTags?.length ? drill.skillTags : [defaultSkillTag], workoutTags: drill.workoutTags ?? [], drillVariations: drill.drillVariations?.length ? drill.drillVariations : VARIATION_TEMPLATES[drill.id] ?? [] });
    setNeeds([...drill.tagReviewNeeds]);
  };
  const setField = (key: keyof ReviewDrill, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  const toggleTag = (value: string) => {
    const current = form.workoutTags ?? [];
    setField("workoutTags", current.includes(value) ? current.filter((tag) => tag !== value) : [...current, value]);
  };
  const toggleNeed = (id: DrillTagReviewNeed) => setNeeds((current) => current.includes(id) ? current.filter((need) => need !== id) : [...current, id]);
  const updateVariation = (index: number, patch: Partial<NonNullable<Drill["drillVariations"]>[number]>) => {
    const variations = [...(form.drillVariations ?? [])];
    variations[index] = { ...variations[index], ...patch };
    setField("drillVariations", variations);
  };

  return <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-xl font-bold sm:text-2xl">Drill Tags · Shooting</h1><div className="mt-3"><AdminDrillTagSectionTabs active="shooting" /></div></div>
      <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-right"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Completed</p><p className="text-lg font-bold tabular-nums"><span className="text-primary">{completed}</span> / {categoryDrills.length}</p></div>
    </div>
    <nav aria-label="Shooting drill tags" className="flex gap-2 overflow-x-auto pb-2">
      {FORMAT_TAGS.map((tag) => <button key={tag.value} type="button" aria-pressed={activeTag === tag.value} onClick={() => setActiveTag(tag.value)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${activeTag === tag.value ? "border-orange-400 bg-orange-500 text-black" : "border-white/15 text-zinc-300 hover:border-orange-400/60"}`}>{tag.label}</button>)}
    </nav>
    {isLoading && <p className="text-sm text-muted-foreground">Loading shooting drills…</p>}
    {isError && <p role="alert" className="text-sm text-destructive">Could not load shooting drills.</p>}
    {!isLoading && !isError && <div className="space-y-7">{STATUS_ROWS.map((row) => {
      const rowDrills = shown.filter((drill) => row.id === "complete" ? !drill.tagReviewNeeds.length : drill.tagReviewNeeds.includes(row.id));
      return <section key={row.id}><div className="mb-3 flex justify-between"><h2 className="font-heading text-lg font-black uppercase tracking-wide">{row.title}</h2><span className="text-xs text-muted-foreground">{rowDrills.length}</span></div>
        {rowDrills.length ? <div className="flex snap-x gap-3 overflow-x-auto pb-3">{rowDrills.map((drill) => <div key={`${row.id}-${drill.id}`} className="relative w-[190px] shrink-0 snap-start sm:w-[220px]">
          <DrillLibraryCard drill={drill} href={`/drill/${drill.id}?from=admin-drill-tags`} />
          <Button type="button" variant="secondary" size="icon" aria-label={`Edit ${drill.title}`} onClick={() => beginEdit(drill)} className="absolute right-1.5 top-1.5 z-10 h-8 w-8 border border-white/20 bg-zinc-950/85 text-white"><Pencil className="h-4 w-4" /></Button>
        </div>)}</div> : <p className="text-sm text-muted-foreground">No drills in this status.</p>}
      </section>;
    })}</div>}
    <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !save.isPending) setEditing(null); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto border-white/10 bg-[#171615] text-zinc-100 sm:max-w-5xl">
        <DialogHeader><DialogTitle className="font-heading text-xl font-black uppercase">Edit drill</DialogTitle><DialogDescription className="text-zinc-400">Update drill content, tags, diagram, and remaining review statuses.</DialogDescription></DialogHeader>
        {editing && <div className="space-y-5">
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Title</span><input className={fieldClass} value={String(form.title ?? "")} onChange={(e) => setField("title", e.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Minutes</span><input className={fieldClass} type="number" min="1" value={form.duration ? Math.round(form.duration / 60) : ""} onChange={(e) => setField("duration", e.target.value ? Number(e.target.value) * 60 : null)} /></label><label><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Difficulty</span><select className={fieldClass} value={String(form.difficulty ?? "beginner")} onChange={(e) => setField("difficulty", e.target.value as Drill["difficulty"])}>{["beginner", "intermediate", "advanced", "elite"].map((level) => <option key={level}>{level}</option>)}</select></label></div>
          <fieldset><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Drill Tags</legend><div className="flex flex-wrap gap-2">{FORMAT_TAGS.map((tag) => <button key={tag.value} type="button" aria-pressed={(form.workoutTags ?? []).includes(tag.value)} onClick={() => toggleTag(tag.value)} className={`rounded-full border px-3 py-1.5 text-xs ${(form.workoutTags ?? []).includes(tag.value) ? "border-orange-400 bg-orange-500 text-black" : "border-white/15 text-zinc-300"}`}>{tag.label}</button>)}</div></fieldset>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Description</span><textarea className={`${fieldClass} min-h-32`} value={String(form.description ?? "")} onChange={(e) => setField("description", e.target.value)} /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase text-zinc-400">Video URL</span><input className={fieldClass} value={String(form.videoUrl ?? "")} onChange={(e) => setField("videoUrl", e.target.value || null)} placeholder="https://… or /objects/…" /></label>
          {VARIATION_TEMPLATES[editing.id] && <fieldset className="space-y-3"><legend className="text-xs font-bold uppercase text-zinc-400">Variation details</legend>{(form.drillVariations ?? []).map((variation, index) => <div key={variation.id} className="grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-4"><label><span className="mb-1 block text-[10px] uppercase text-zinc-500">Variation</span><input className={fieldClass} value={variation.title} onChange={(e) => updateVariation(index, { title: e.target.value })} /></label><label><span className="mb-1 block text-[10px] uppercase text-zinc-500">Reps or makes</span><input className={fieldClass} type="number" min="1" value={variation.targetReps ?? ""} onChange={(e) => updateVariation(index, { targetReps: e.target.value ? Number(e.target.value) : undefined })} /></label><label><span className="mb-1 block text-[10px] uppercase text-zinc-500">Minutes</span><input className={fieldClass} type="number" min="1" value={variation.durationSeconds ? Math.round(variation.durationSeconds / 60) : ""} onChange={(e) => updateVariation(index, { durationSeconds: e.target.value ? Number(e.target.value) * 60 : undefined })} /></label><label><span className="mb-1 block text-[10px] uppercase text-zinc-500">Difficulty</span><select className={fieldClass} value={variation.difficulty ?? "beginner"} onChange={(e) => updateVariation(index, { difficulty: e.target.value as Drill["difficulty"] })}>{["beginner", "intermediate", "advanced", "elite"].map((level) => <option key={level}>{level}</option>)}</select></label></div>)}</fieldset>}
          <div><p className="mb-2 text-xs font-bold uppercase text-zinc-400">Drill Diagram</p><div className="h-[min(68dvh,620px)] min-h-[400px]"><DrillDiagramBuilder value={(form.diagramData?.mode === "ball-handling" ? null : form.diagramData ?? null) as DrillDiagram | null} onChange={(diagram) => setField("diagramData", diagram as DrillDiagramData)} /></div></div>
          <fieldset><legend className="mb-2 text-xs font-bold uppercase text-zinc-400">Statuses still needed</legend>{STATUS_ROWS.filter((row): row is { id: DrillTagReviewNeed; title: string } => row.id !== "complete").map((row) => <label key={row.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm"><input type="checkbox" checked={needs.includes(row.id)} onChange={() => toggleNeed(row.id)} />{needs.includes(row.id) ? <Circle className="h-4 w-4 text-orange-400" /> : <Check className="h-4 w-4 text-emerald-400" />}<span>{row.title}</span></label>)}</fieldset>
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(null)} className="flex-1 border-white/15 bg-transparent"><X className="mr-2 h-4 w-4" />Cancel</Button><Button onClick={() => save.mutate()} disabled={save.isPending || !String(form.title ?? "").trim()} className="flex-1 bg-orange-500 font-bold text-black">{save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Save changes</Button></div>
        </div>}
      </DialogContent>
    </Dialog>
  </div>;
}
