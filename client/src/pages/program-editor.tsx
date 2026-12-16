import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/use-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft, ArrowUp, ArrowDown, Plus, Trash2, Pencil, Save, Eye, Upload, X,
} from "lucide-react";
import { AssignProgramDialog } from "@/components/assign-program-dialog";
import { useUpload } from "@/hooks/use-upload";
import { nativeFetch } from "@/lib/queryClient";
import type { Program, ProgramItem, Drill, DrillMetric, MetricTemplate } from "@shared/schema";
type DrillMetricWithTemplate = DrillMetric & { template: MetricTemplate };
import {
  PROGRAM_CADENCES, PROGRAM_VISIBILITY,
} from "@shared/schema";

const VISIBILITY_LABELS: Record<string, string> = {
  public: "Public — anyone on PLAYR1",
  connections: "My players — only my connected roster",
  unlisted: "Unlisted — only people with the link",
  private: "Private — only me",
};

type DetailResp = { program: Program; items: ProgramItem[] };

const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;

export default function ProgramEditorPage() {
  const params = useParams<{ id: string }>();
  const programId = params.id;
  const { toast } = useToast();
  const { isAdmin } = useAdmin();
  const [, setLocation] = useLocation();
  const fromEventId = useMemo(
    () => (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("eventId")
      : null),
    [],
  );

  // Edit-mode fetch — server allows author or admin and bypasses the public
  // visibility checks so unpublished/private programs can still be edited.
  const { data: editData, isLoading, isError, refetch } = useQuery<DetailResp>({
    queryKey: ["/api/programs", programId, "edit"],
    queryFn: async () => {
      const res = await fetch(`/api/programs/${programId}/edit`, { credentials: "include" });
      if (res.status === 403) throw new Error("Not allowed to edit this program");
      if (res.status === 404) throw new Error("Program not found");
      if (!res.ok) throw new Error("Failed to load program");
      return res.json();
    },
    enabled: !!programId,
  });

  const program = editData?.program;
  const items = editData?.items ?? [];

  // Local form state for metadata. Initialised from server, then patched.
  const [meta, setMeta] = useState<Partial<Program> | null>(null);
  useEffect(() => {
    if (program) setMeta(program);
  }, [program]);

  const updateMeta = useMutation({
    mutationFn: async (patch: Partial<Program>) => {
      return await apiRequest("PATCH", `/api/programs/${programId}`, patch);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/programs", programId, "edit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
      toast({ title: "Saved." });
    },
    onError: (e: any) =>
      toast({ title: "Couldn't save", description: e?.message ?? "", variant: "destructive" }),
  });

  const deleteProgram = useMutation({
    mutationFn: async () => apiRequest("DELETE", `/api/programs/${programId}`),
    onSuccess: () => {
      toast({ title: "Program deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/programs"] });
      setLocation(isAdmin ? "/admin" : "/trainer/programs");
    },
    onError: (e: any) =>
      toast({ title: "Couldn't delete", description: e?.message ?? "Players may be enrolled.", variant: "destructive" }),
  });

  const handleMetaSave = () => {
    if (!meta) return;
    const patch: Partial<Program> = {
      title: meta.title,
      tagline: meta.tagline,
      description: meta.description,
      lengthDays: meta.lengthDays,
      difficulty: meta.difficulty,
      cadence: meta.cadence,
      visibility: meta.visibility,
      isPublished: meta.isPublished,
      isFeatured: meta.isFeatured,
      accentColor: meta.accentColor,
      estimatedMinutesPerDay: meta.estimatedMinutesPerDay,
      coverImageUrl: meta.coverImageUrl,
      trailerVideoUrl: meta.trailerVideoUrl,
      categoryTags: meta.categoryTags,
      slug: meta.slug,
      contentType: meta.contentType,
      isPro: meta.isPro,
    };
    updateMeta.mutate(patch);
  };

  // Group items by day so we can render day cards with add/edit controls.
  const itemsByDay = useMemo(() => {
    const map = new Map<number, ProgramItem[]>();
    items.forEach((it) => {
      const arr = map.get(it.dayNumber) ?? [];
      arr.push(it);
      map.set(it.dayNumber, arr);
    });
    map.forEach((arr) => arr.sort((a, b) => a.orderInDay - b.orderInDay));
    return map;
  }, [items]);

  const totalDays = meta?.lengthDays ?? program?.lengthDays ?? 0;
  const dayList = Array.from({ length: Math.max(totalDays, 1) }, (_, i) => i + 1);
  const [selectedDay, setSelectedDay] = useState<number>(1);

  if (isError) {
    return (
      <main className="mx-auto flex min-h-[70dvh] max-w-6xl flex-col items-start justify-center px-5 text-white sm:px-8" data-testid="program-editor-error">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-orange-400">PLAYR1 / Training</p>
        <h1 className="mt-3 font-heading text-3xl font-black uppercase">Course unavailable</h1>
        <p className="mt-2 text-sm text-white/50">We couldn’t load this course.</p>
        <Button onClick={() => refetch()} className="mt-5 rounded-full bg-orange-500 font-bold text-black hover:bg-orange-400" data-testid="button-retry-program-editor">
          Retry
        </Button>
      </main>
    );
  }

  if (isLoading || !program || !meta) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6" data-testid="program-editor-loading">
        <Skeleton className="mb-8 h-10 w-56 bg-white/[0.08]" />
        <Skeleton className="h-[34rem] rounded-2xl border border-white/10 bg-white/[0.035]" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_50%_-20%,rgba(255,255,255,0.08),transparent_55%)] px-4 py-5 text-white sm:px-6 lg:py-8">
      <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <div className="relative flex flex-wrap items-start justify-between gap-5 border-b border-white/10 pb-6 pr-14">
        <div className="flex items-start gap-3">
          {!isAdmin && (
            <Link href={fromEventId ? `/admin/events/${fromEventId}/edit` : "/trainer/programs"} className="mt-1 inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.045] px-3 text-xs font-semibold text-white/70 transition hover:bg-white/10 hover:text-white" data-testid="button-back-from-editor">
              <ArrowLeft className="h-4 w-4" />
              {fromEventId ? "Event" : "Programs"}
            </Link>
          )}
          <div>
            <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-orange-400">PLAYR1 / Training</p>
            <h1 className="font-heading text-3xl font-black uppercase leading-none tracking-wide sm:text-4xl" data-testid="text-editor-title">{isAdmin ? "Course editor" : "Program editor"}</h1>
            <p className="mt-2 max-w-xl truncate text-sm text-white/50">
              {meta.title || "Untitled"} <span className="px-1 text-white/25">/</span> {meta.authorType === "system" ? "PLAYR1" : "Trainer"}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setLocation(fromEventId ? `/admin/events/${fromEventId}/edit` : (isAdmin ? "/admin?tab=training&training=programs" : "/trainer/programs"))}
          className="absolute right-0 top-0 h-10 w-10 rounded-full border-white/15 bg-white/[0.05] text-white/75 backdrop-blur-xl transition hover:border-white/60 hover:bg-white/10 hover:text-white hover:shadow-[0_0_12px_rgba(255,255,255,0.18)]"
          aria-label={isAdmin ? "Close editor and return to Courses" : "Close editor and return to Programs"}
          data-testid="button-close-program-editor"
        >
          <X className="h-4 w-4" />
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/programs/${meta.slug}`}>
            <Button variant="outline" size="sm" className="rounded-full border-white/15 bg-white/[0.045] text-white hover:bg-white/10" data-testid="link-preview-program">
              <Eye className="w-4 h-4 mr-1" /> Preview
            </Button>
          </Link>
          {meta.id ? (
            <AssignProgramDialog programId={meta.id} programTitle={meta.title ?? "this program"} />
          ) : null}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="rounded-full border-white/15 bg-transparent text-white/65 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300" data-testid="button-delete-program">
                <Trash2 className="w-4 h-4 mr-1" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this program?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the program and all its items. If players are
                  enrolled the delete will be blocked — unpublish instead so
                  their progress is preserved.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteProgram.mutate()} data-testid="button-confirm-delete">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Metadata form */}
      {/* Program Studio — metadata */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-2xl">
        <div className="grid gap-x-8 gap-y-5 p-5 sm:p-7 lg:grid-cols-12">
        <div className="space-y-1 lg:col-span-8">
          <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Title</label>
          <Input
            value={meta.title ?? ""}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
            className="h-14 border-0 border-b border-white/15 bg-transparent px-0 text-xl font-bold text-white shadow-none placeholder:text-white/25 focus-visible:border-orange-500 focus-visible:ring-0 sm:text-2xl"
            placeholder="Course title"
            data-testid="input-program-title"
          />
        </div>

        <div className="space-y-1 lg:col-span-4">
          <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Tagline</label>
          <Input
            value={meta.tagline ?? ""}
            onChange={(e) => setMeta({ ...meta, tagline: e.target.value })}
            className="h-14 border-0 border-b border-white/15 bg-transparent px-0 text-sm text-white shadow-none placeholder:text-white/25 focus-visible:border-orange-500 focus-visible:ring-0"
            placeholder="Short hook"
            data-testid="input-program-tagline"
          />
        </div>

        <div className="space-y-2 lg:col-span-5">
          <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Cover</label>
          <ProgramCoverPicker
            value={meta.coverImageUrl ?? ""}
            onChange={(value) => setMeta({ ...meta, coverImageUrl: value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Type</label>
            <Select value={meta.contentType ?? "program"} onValueChange={(v) => setMeta({ ...meta, contentType: v as any })}>
            <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-program-content-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="program">Program</SelectItem>
                <SelectItem value="course">Course</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Trailer URL</label>
            <Input
              value={meta.trailerVideoUrl ?? ""}
              onChange={(e) => setMeta({ ...meta, trailerVideoUrl: e.target.value })}
              className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
              placeholder="Video URL"
              data-testid="input-program-trailer-url"
            />
          </div>
        </div>

        {/* Tier toggle */}
        <div className="space-y-2 lg:col-span-4">
          <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Tier</label>
          <div className="flex overflow-hidden rounded-full border border-white/15 p-1">
            <button
              type="button"
              onClick={() => setMeta({ ...meta, isPro: false })}
              className={`flex-1 rounded-full py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${!meta.isPro ? "bg-white text-black" : "bg-transparent text-white/45 hover:text-white"}`}
              data-testid="button-tier-free"
            >
              Free
            </button>
            <button
              type="button"
              onClick={() => setMeta({ ...meta, isPro: true })}
              className={`flex-1 rounded-full py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${meta.isPro ? "bg-orange-500 text-black" : "bg-transparent text-white/45 hover:text-white"}`}
              data-testid="button-tier-pro"
            >
              Pro
            </button>
          </div>
        </div>

        {/* Visibility + Published row */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-8">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Visibility</label>
            <Select value={meta.visibility ?? "public"} onValueChange={(v) => setMeta({ ...meta, visibility: v as any })}>
            <SelectTrigger className="border-white/15 bg-white/[0.04] text-white" data-testid="select-program-visibility"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROGRAM_VISIBILITY.map((v) => (
                  <SelectItem key={v} value={v}>{VISIBILITY_LABELS[v] ?? v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Days</label>
            <Input
              type="number" min={1}
              value={meta.lengthDays ?? 7}
              onChange={(e) => setMeta({ ...meta, lengthDays: parseInt(e.target.value || "0", 10) })}
              className="border-white/15 bg-white/[0.04] text-white"
              data-testid="input-program-length"
            />
          </div>
        </div>

        <div className="space-y-1 lg:col-span-12">
          <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Description</label>
          <Textarea
            rows={3}
            value={meta.description ?? ""}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
            className="resize-y border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
            placeholder="Course description"
            data-testid="input-program-description"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 border-t border-white/10 pt-5 lg:col-span-12">
          <div className="flex items-center gap-2">
            <Switch checked={!!meta.isPublished} onCheckedChange={(v) => setMeta({ ...meta, isPublished: v })} data-testid="switch-program-published" />
            <span className="text-xs font-semibold uppercase tracking-wide text-white/70">Published</span>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2">
              <Switch checked={!!meta.isFeatured} onCheckedChange={(v) => setMeta({ ...meta, isFeatured: v })} data-testid="switch-program-featured" />
              <span className="text-xs font-semibold uppercase tracking-wide text-white/70">Featured</span>
            </div>
          )}
          <Button onClick={handleMetaSave} disabled={updateMeta.isPending} className="ml-auto rounded-full bg-orange-500 px-6 font-bold text-black hover:bg-orange-400" data-testid="button-save-program">
            <Save className="w-4 h-4 mr-1" /> Save details
          </Button>
        </div>
        </div>
      </div>

      {/* Day selector + per-day editor */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-orange-400">Build pathway</p>
              <h2 className="mt-1 font-heading text-2xl font-black uppercase tracking-wide">Course days</h2>
            </div>
            <span className="font-mono text-xs text-white/40">{String(selectedDay).padStart(2, "0")} / {String(totalDays).padStart(2, "0")}</span>
          </div>
          <div className="flex gap-2 overflow-x-auto py-2">
            {dayList.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`h-10 min-w-10 rounded-full border text-sm font-bold transition-colors ${selectedDay === day ? "border-orange-500 bg-orange-500 text-black" : "border-white/15 bg-white/[0.035] text-white/55 hover:border-white/35 hover:text-white"}`}
                data-testid={`button-day-${day}`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        {selectedDay !== null && (
          <DayBlock
            key={selectedDay}
            programId={programId!}
            day={selectedDay}
            items={itemsByDay.get(selectedDay) ?? []}
            accentColor={meta.accentColor ?? "#f97316"}
          />
        )}
      </div>
      </div>
    </div>
  );
}

function ProgramCoverPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { uploadFile, isUploading, progress } = useUpload({
    requestUrl: "/api/user/uploads/photo-url",
    onSuccess: (resp) => {
      onChange(resp.objectPath);
      toast({ title: "Cover uploaded — click Save details to apply" });
    },
    onError: (err) => toast({ title: "Upload failed", description: err.message, variant: "destructive" }),
  });

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please choose an image file", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Image is too large", description: "Choose an image under 10 MB.", variant: "destructive" });
      return;
    }
    await uploadFile(file);
  };

  const pickFile = () => inputRef.current?.click();

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]" data-testid="preview-program-cover">
          <img src={value} alt="Cover" className="h-40 w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black/60 px-3 py-2 text-xs text-white">
            <span className="truncate">Cover image selected</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 shrink-0 rounded-full border border-white/20 bg-white/10 px-3 text-xs text-white hover:bg-white/20"
              onClick={pickFile}
              disabled={isUploading}
              data-testid="button-replace-program-cover"
            >
              Replace
            </Button>
          </div>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute right-2 top-2 h-8 w-8 rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md hover:bg-black/70"
            onClick={() => onChange("")}
            data-testid="button-clear-program-cover"
            aria-label="Remove cover image"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={pickFile}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              pickFile();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-5 py-6 text-center transition-colors ${
            isDragging ? "border-orange-500 bg-orange-500/10" : "border-white/20 bg-white/[0.025] hover:border-orange-500/60 hover:bg-white/[0.05]"
          }`}
          data-testid="dropzone-program-cover"
        >
          <Upload className={`mb-2 h-5 w-5 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
          <p className="text-sm font-semibold text-white">{isDragging ? "Drop to upload" : "Choose cover image"}</p>
          <p className="mt-2 text-[10px] uppercase tracking-widest text-white/40">PNG · JPG · WebP / 10 MB max</p>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
        data-testid="input-program-cover-file"
      />
      {isUploading && (
        <p className="text-xs text-muted-foreground" role="status">
          Uploading cover image… {progress}%
        </p>
      )}
    </div>
  );
}

function WatchVideoPicker({ value, onChange }: { value: string; onChange: (v: string, provider?: string) => void }) {
  const { toast } = useToast();
  const { uploadFile, isUploading, progress } = useUpload({
    onSuccess: (resp) => {
      onChange(resp.objectPath, "internal");
      toast({ title: "Video uploaded — click Save to apply" });
    },
    onError: (err) => toast({ title: "Upload failed", description: err.message, variant: "destructive" }),
  });

  const pickFile = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/*";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      if (!file.type.startsWith("video/")) {
        toast({ title: "Please choose a video file", variant: "destructive" });
        return;
      }
      await uploadFile(file);
    };
    input.click();
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={pickFile} disabled={isUploading}
          data-testid="button-upload-watch-video">
          <Upload className="w-3.5 h-3.5 mr-1" />
          {isUploading ? `Uploading ${progress}%` : "Upload video"}
        </Button>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="…or paste YouTube/Vimeo URL"
          className="flex-1"
          data-testid="input-item-watch-url"
        />
      </div>
      {value && (
        <p className="text-xs text-muted-foreground truncate" data-testid="text-watch-current">
          Current: <span className="font-mono">{value}</span>
        </p>
      )}
    </div>
  );
}

function DayBlock({
  programId, day, items, accentColor,
}: {
  programId: string;
  day: number;
  items: ProgramItem[];
  accentColor: string;
}) {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramItem | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/programs", programId, "edit"] });
    queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
  };

  const deleteItem = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/programs/items/${id}`),
    onSuccess: () => { invalidate(); toast({ title: "Item removed" }); },
    onError: () => toast({ title: "Couldn't remove", variant: "destructive" }),
  });

  const reorder = useMutation({
    mutationFn: async (updates: Array<{ id: string; dayNumber: number; orderInDay: number }>) =>
      apiRequest("PATCH", `/api/programs/${programId}/items/reorder`, { items: updates }),
    onSuccess: () => invalidate(),
    onError: () => toast({ title: "Couldn't reorder", variant: "destructive" }),
  });

  const moveItem = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= items.length) return;
    const a = items[idx], b = items[next];
    reorder.mutate([
      { id: a.id, dayNumber: a.dayNumber, orderInDay: b.orderInDay },
      { id: b.id, dayNumber: b.dayNumber, orderInDay: a.orderInDay },
    ]);
  };

  return (
    <div className="border-y border-white/10 py-4 sm:py-5" data-testid={`day-block-${day}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-1 rounded-full" style={{ background: accentColor }} />
          <h3 className="font-heading text-xl font-black uppercase tracking-wide">Day {day}</h3>
          <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">{items.length} items</span>
        </div>
        <Button size="sm" variant="outline" className="rounded-full border-white/15 bg-white/[0.04] text-white hover:border-orange-500/50 hover:bg-orange-500 hover:text-black" onClick={() => setAddOpen(true)} data-testid={`button-add-item-day-${day}`}>
          <Plus className="w-4 h-4 mr-1" /> {items.length === 0 ? "Build workout" : "Add workout"}
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="py-5 text-sm text-white/40">No items scheduled.</p>
      ) : (
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {items.map((item, idx) => (
            <li key={item.id} className="flex min-w-0 items-center gap-2 py-3 sm:gap-3" data-testid={`item-row-${item.id}`}>
              <span className="w-7 shrink-0 font-mono text-[10px] text-white/35">{String(idx + 1).padStart(2, "0")}</span>
              <Badge variant="outline" className="shrink-0 border-orange-500/30 bg-orange-500/10 capitalize text-orange-300">{item.itemType}</Badge>
              <div className="flex-1 min-w-0">
                <div className="truncate text-sm font-semibold text-white">{item.title}</div>
                {item.notes && <div className="truncate text-xs text-white/40">{item.notes}</div>}
              </div>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-white/50 hover:bg-white/10 hover:text-white" aria-label={`Move ${item.title} up`} onClick={() => moveItem(idx, -1)} disabled={idx === 0}
                data-testid={`button-move-up-${item.id}`}>
                <ArrowUp className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-white/50 hover:bg-white/10 hover:text-white" aria-label={`Move ${item.title} down`} onClick={() => moveItem(idx, 1)} disabled={idx === items.length - 1}
                data-testid={`button-move-down-${item.id}`}>
                <ArrowDown className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-white/50 hover:bg-white/10 hover:text-white" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)}
                data-testid={`button-edit-item-${item.id}`}>
                <Pencil className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-white/40 hover:bg-red-500/10 hover:text-red-300" aria-label={`Delete ${item.title}`} onClick={() => deleteItem.mutate(item.id)}
                data-testid={`button-delete-item-${item.id}`}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ItemEditorDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        programId={programId}
        day={day}
        nextOrder={items.length}
        onSaved={() => { setAddOpen(false); invalidate(); }}
      />
      <ItemEditorDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        programId={programId}
        day={day}
        nextOrder={editing?.orderInDay ?? 0}
        existingItem={editing ?? undefined}
        onSaved={() => { setEditing(null); invalidate(); }}
      />
    </div>
  );
}

type WorkoutDrillRow = { drillId: string; title?: string; notes?: string; sets?: number; reps?: number; durationSec?: number; metricTargets?: Record<string, number> };
type ProgramWorkoutSpecEntry = NonNullable<ProgramItem["workoutSpec"]>[number];

function ItemEditorDialog({
  open, onClose, programId, day, nextOrder, existingItem, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  programId: string;
  day: number;
  nextOrder: number;
  existingItem?: ProgramItem;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState(existingItem?.title ?? "");
  const [notes, setNotes] = useState(existingItem?.notes ?? "");
  const [keyTakeaways, setKeyTakeaways] = useState((existingItem?.keyTakeaways ?? []).join("\n"));
  const [estMin, setEstMin] = useState<number>(existingItem?.estimatedMinutes ?? 15);
  const [watchUrl, setWatchUrl] = useState(existingItem?.watchUrl ?? "");
  const isNonWorkout = !!existingItem && existingItem.itemType !== "workout";
  const [drillMetricsCache, setDrillMetricsCache] = useState<Record<string, DrillMetricWithTemplate[]>>({});

  const fetchAndCacheDrillMetrics = async (drillId: string) => {
    if (drillMetricsCache[drillId]) return;
    try {
      const res = await nativeFetch(`/api/drills/${drillId}/metrics`);
      if (res.ok) {
        const metrics: DrillMetricWithTemplate[] = await res.json();
        setDrillMetricsCache(prev => ({ ...prev, [drillId]: metrics }));
      }
    } catch {}
  };
  const initialRows = (): WorkoutDrillRow[] => {
    if (existingItem?.workoutSpec && existingItem.workoutSpec.length > 0) {
      return existingItem.workoutSpec.map((w) => ({
        drillId: w.drillId ?? "",
        title: w.title,
        notes: w.notes,
        sets: w.sets,
        reps: w.reps,
        durationSec: w.durationSec,
      }));
    }
    if (existingItem?.drillId) {
      return [{ drillId: existingItem.drillId, sets: undefined, reps: undefined }];
    }
    return [];
  };
  const [rows, setRows] = useState<WorkoutDrillRow[]>(initialRows);
  const [drillSearch, setDrillSearch] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(existingItem?.title ?? "");
      setNotes(existingItem?.notes ?? "");
      setKeyTakeaways((existingItem?.keyTakeaways ?? []).join("\n"));
      setEstMin(existingItem?.estimatedMinutes ?? 15);
      setWatchUrl(existingItem?.watchUrl ?? "");
      const initialRowsVal = initialRows();
      setRows(initialRowsVal);
      setDrillSearch("");
      // Pre-fetch metrics for all existing drills
      initialRowsVal.forEach(r => { if (r.drillId) fetchAndCacheDrillMetrics(r.drillId); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existingItem]);

  const { data: drills = [] } = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
    enabled: open,
  });

  const drillById = useMemo(() => {
    const map = new Map<string, Drill>();
    drills.forEach((d) => map.set(d.id, d));
    return map;
  }, [drills]);

  const filteredDrills = useMemo(() => {
    const q = drillSearch.trim().toLowerCase();
    if (!q) return drills.slice(0, 50);
    return drills.filter((d) =>
      d.title.toLowerCase().includes(q) ||
      (d.category ?? "").toLowerCase().includes(q)
    ).slice(0, 50);
  }, [drillSearch, drills]);

  const addDrill = (id: string) => {
    if (!id) return;
    setRows((prev) => [...prev, { drillId: id }]);
    setDrillSearch("");
    fetchAndCacheDrillMetrics(id);
  };
  const removeRow = (idx: number) => setRows((p) => p.filter((_, i) => i !== idx));
  const moveRow = (idx: number, dir: -1 | 1) => {
    setRows((p) => {
      const next = idx + dir;
      if (next < 0 || next >= p.length) return p;
      const cp = [...p];
      [cp[idx], cp[next]] = [cp[next], cp[idx]];
      return cp;
    });
  };
  const updateRow = (idx: number, patch: Partial<WorkoutDrillRow>) =>
    setRows((p) => p.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const save = useMutation({
    mutationFn: async () => {
      const cleanRows: ProgramWorkoutSpecEntry[] = rows.map((r): ProgramWorkoutSpecEntry => ({
          ...(r.drillId ? { drillId: r.drillId } : { title: "" }),
          ...(r.notes ? { notes: r.notes } : {}),
          sets: r.sets || undefined,
          reps: r.reps || undefined,
          durationSec: r.durationSec || undefined,
        }));

      // For non-workout items (challenge, watch, rest) — just update title/notes/watchUrl
      if (isNonWorkout && existingItem) {
        const payload: any = {
          title: title.trim() || existingItem.title,
          notes: notes || null,
          keyTakeaways: keyTakeaways.split("\n").map((line) => line.trim()).filter(Boolean),
          estimatedMinutes: estMin || null,
          watchUrl: watchUrl.trim() || null,
        };
        return apiRequest("PATCH", `/api/programs/items/${existingItem.id}`, payload);
      }

      if (cleanRows.length === 0) {
        throw new Error("Add at least one drill to the workout.");
      }
      const payload: any = {
        dayNumber: day,
        orderInDay: existingItem ? existingItem.orderInDay : nextOrder,
        itemType: "workout",
        title: title.trim() || `Day ${day} workout`,
        notes: notes || null,
        keyTakeaways: keyTakeaways.split("\n").map((line) => line.trim()).filter(Boolean),
        estimatedMinutes: estMin || null,
        drillId: cleanRows[0].drillId || null,
        workoutSpec: cleanRows,
        watchUrl: watchUrl.trim() || null,
        watchProvider: null,
        challengeSpec: null,
      };
      if (existingItem) {
        return apiRequest("PATCH", `/api/programs/items/${existingItem.id}`, payload);
      }
      return apiRequest("POST", `/api/programs/${programId}/items`, payload);
    },
    onSuccess: () => {
      toast({ title: existingItem ? "Workout updated" : "Workout added" });
      onSaved();
    },
    onError: (e: any) =>
      toast({ title: "Couldn't save workout", description: e?.message ?? "", variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto border-white/10 bg-[#111111]/95 text-white shadow-2xl backdrop-blur-2xl" data-testid="dialog-item-editor">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-black uppercase tracking-wide">{existingItem ? "Edit item" : `Day ${day} / new workout`}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Day ${day} workout`}
              className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
              data-testid="input-item-title"
            />
          </div>

          <div>
            <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
              className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
              data-testid="input-item-notes" />
          </div>

          <div>
            <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Key takeaways</Label>
            <Textarea
              rows={4}
              value={keyTakeaways}
              onChange={(e) => setKeyTakeaways(e.target.value)}
              placeholder={"Stay stacked through the finish.\nKeep the pickup compact."}
              className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
              data-testid="input-item-key-takeaways"
            />
          </div>

          <div>
            <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Watch URL</Label>
            <Input
              value={watchUrl}
              onChange={(e) => setWatchUrl(e.target.value)}
              placeholder="Paste a YouTube or video URL…"
              className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
              data-testid="input-item-watch-url"
            />
          </div>

          <div>
            <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Minutes</Label>
            <Input type="number" min={0} value={estMin}
              onChange={(e) => setEstMin(parseInt(e.target.value || "0", 10))}
              className="border-white/15 bg-white/[0.04] text-white"
              data-testid="input-item-minutes" />
          </div>

          {!isNonWorkout && <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Drills</Label>
              <span className="font-mono text-xs text-white/45">{rows.length}</span>
            </div>

            {rows.length === 0 ? (
              <p className="py-2 text-sm text-white/40">No drills added.</p>
            ) : (
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {rows.map((row, idx) => {
                  const d = row.drillId ? drillById.get(row.drillId) : undefined;
                  return (
                    <li
                      key={`${row.drillId || "blank"}-${idx}`}
                      className="space-y-2 py-3"
                      data-testid={`row-workout-drill-${idx}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-7 shrink-0 font-mono text-[10px] text-white/35">{String(idx + 1).padStart(2, "0")}</span>
                        <div className="flex-1 min-w-0">
                            <div className="truncate text-sm font-semibold text-white" data-testid={`text-workout-drill-title-${idx}`}>
                            {d?.title ?? (row.drillId ? "(drill removed)" : "(blank — revisit later)")}
                          </div>
                          {d?.category && (
                            <div className="text-[10px] uppercase tracking-wide text-white/40">{d.category}</div>
                          )}
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => moveRow(idx, -1)} disabled={idx === 0}
                          data-testid={`button-row-up-${idx}`}>
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => moveRow(idx, 1)} disabled={idx === rows.length - 1}
                          data-testid={`button-row-down-${idx}`}>
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => removeRow(idx)}
                          data-testid={`button-row-remove-${idx}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      {(() => {
                        const metrics = (drillMetricsCache[row.drillId] ?? []).filter(m => m.template.type !== 'calculated');
                        if (metrics.length === 0) return (
                          <span className="sr-only">No metrics configured for this drill.</span>
                        );
                        return (
                          <div className="flex flex-wrap gap-2 pl-1">
                            {metrics.map(dm => (
                              <div key={dm.metricTemplateId} className="flex flex-col gap-0.5">
                                <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{dm.template.label} (target)</span>
                                <Input
                                  type="number" min={0}
                                  value={row.metricTargets?.[dm.metricTemplateId] ?? ""}
                                  placeholder="—"
                                  className="w-20 h-8 text-xs"
                                  onChange={(e) => {
                                    const val = e.target.value === "" ? undefined : Number(e.target.value);
                                    updateRow(idx, {
                                      metricTargets: {
                                        ...(row.metricTargets ?? {}),
                                        [dm.metricTemplateId]: val as number,
                                      },
                                    });
                                  }}
                                  data-testid={`input-row-metric-${idx}-${dm.metricTemplateId}`}
                                />
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="space-y-2 pt-2 border-t">
              <Label className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">Add drill</Label>
              <Input
                value={drillSearch}
                onChange={(e) => setDrillSearch(e.target.value)}
                placeholder="Search drills"
                className="border-white/15 bg-white/[0.04] text-white placeholder:text-white/25"
                data-testid="input-drill-search"
              />
              {drillSearch && filteredDrills.length === 0 && (
                <p className="text-xs text-muted-foreground italic">No drills match.</p>
              )}
              {(drillSearch || rows.length === 0) && (
                <div className="max-h-48 space-y-1 overflow-y-auto border-y border-white/10">
                  {filteredDrills.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => addDrill(d.id)}
                      className="flex w-full items-center justify-between border-b border-white/[0.06] px-2 py-2 text-left text-sm text-white/80 transition hover:bg-white/[0.06]"
                      data-testid={`button-add-drill-${d.id}`}
                    >
                      <span className="truncate">{d.title}</span>
                      <span className="ml-2 text-[10px] uppercase text-white/40">{d.category}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>}
        </div>

        <DialogFooter>
          <Button variant="ghost" className="text-white/60 hover:bg-white/10 hover:text-white" onClick={onClose} data-testid="button-cancel-item">Cancel</Button>
          <Button className="rounded-full bg-orange-500 font-bold text-black hover:bg-orange-400" onClick={() => save.mutate()} disabled={save.isPending || (!isNonWorkout && rows.length === 0)} data-testid="button-save-item">
            <Save className="w-4 h-4 mr-1" /> {isNonWorkout ? "Save item" : "Save workout"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
