import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, ExternalLink, Lock, Search } from "lucide-react";
import type { Program } from "@shared/schema";
import { ProgramCard } from "@/components/program-card";

type Mode = "admin" | "trainer";
type CourseInterestRow = {
  id: string;
  userId: string;
  courseTitle: string;
  courseSlug: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  createdAt: string | null;
};

export function ProgramListSection({
  mode,
  hideHeader = false,
  createOpen: controlledCreateOpen,
  onCreateOpenChange,
}: {
  mode: Mode;
  hideHeader?: boolean;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}) {
  const endpoint = mode === "admin" ? "/api/admin/programs" : "/api/trainer/programs";
  const { data: programs, isLoading } = useQuery<Program[]>({ queryKey: [endpoint] });
  const { data: courseAvailability } = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    enabled: mode === "admin",
  });
  const { data: courseInterests = [] } = useQuery<CourseInterestRow[]>({
    queryKey: ["/api/admin/course-interests"],
    enabled: mode === "admin",
  });
  const [localCreateOpen, setLocalCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const createOpen = controlledCreateOpen ?? localCreateOpen;
  const setCreateOpen = onCreateOpenChange ?? setLocalCreateOpen;
  const visiblePrograms = mode === "admin"
    ? (programs ?? []).filter((program) => program.contentType === "course")
    : programs ?? [];
  const filteredPrograms = visiblePrograms.filter((program) => {
    const query = search.trim().toLowerCase();
    return !query || program.title.toLowerCase().includes(query) || program.slug.toLowerCase().includes(query);
  });
  const scrollable = hideHeader;

  return (
    <div className={`${scrollable ? "flex h-[calc(100dvh-13rem)] min-h-[300px] flex-col overflow-hidden" : "space-y-5"} text-zinc-100`} data-testid="admin-course-library">
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        {!hideHeader && <DialogTrigger asChild>
          <Button className="bg-orange-500 font-bold text-zinc-950 hover:bg-orange-400" data-testid="button-new-program">
            <Plus className="w-4 h-4 mr-1" /> {mode === "admin" ? "New Course" : "New Program"}
          </Button>
        </DialogTrigger>}
        <NewProgramDialog mode={mode} onClose={() => setCreateOpen(false)} />
      </Dialog>
      {!hideHeader && <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">Structured training</p>
          <h2 className="text-2xl font-black uppercase tracking-wide text-white" data-testid="text-programs-section-title">
            {mode === "admin" ? "Courses" : "My Programs"}
          </h2>
          {mode === "trainer" && (
            <p className="mt-1 max-w-xl text-sm text-zinc-400">
              Programs you've created. Set them to public + published to make them visible to your players.
            </p>
          )}
        </div>
      </div>}

      {scrollable && (
        <div className="flex shrink-0 items-center justify-between gap-3 pb-3">
          <label className="relative block w-full max-w-xs">
            <span className="sr-only">Search courses</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses" className="h-10 border-white/10 bg-white/[0.035] pl-9 text-white placeholder:text-zinc-500 focus-visible:ring-white/60" data-testid="input-search-admin-courses" />
          </label>
          <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">{filteredPrograms.length} {filteredPrograms.length === 1 ? "course" : "courses"}</span>
        </div>
      )}

      <div className={scrollable ? "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-16 pr-1" : ""}>
      {mode === "admin" && (
        <div className="mb-4 space-y-3">
          <Card className="border-orange-300/15 bg-orange-300/[0.04]" data-testid="admin-course-availability">
            <CardContent className="p-4">
              <p className="text-sm font-semibold text-white">
                Courses are {courseAvailability?.available ? "available" : "coming soon"} to players.
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                To launch courses, set the single environment setting <code className="text-zinc-200">COURSES_AVAILABLE</code> to <code className="text-zinc-200">true</code>.
              </p>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/[0.025]" data-testid="admin-course-interest-list">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading text-sm font-black uppercase tracking-wide text-white">Players waiting for courses</h3>
                <Badge variant="outline" className="border-white/15 text-zinc-300">{courseInterests.length}</Badge>
              </div>
              {courseInterests.length === 0 ? (
                <p className="mt-3 text-xs text-zinc-500">No players have joined a course interest list yet.</p>
              ) : (
                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {courseInterests.map((interest) => {
                    const name = [interest.firstName, interest.lastName].filter(Boolean).join(" ").trim();
                    return (
                      <div key={interest.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/[0.07] pt-2 text-xs">
                        <span className="font-medium text-zinc-100">{interest.courseTitle}</span>
                        <span className="text-zinc-400">{name || interest.email || "Player"}{name && interest.email ? ` · ${interest.email}` : ""}</span>
                        <time className="text-zinc-500">{interest.createdAt ? new Date(interest.createdAt).toLocaleDateString() : ""}</time>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : filteredPrograms.length === 0 ? (
        <Card className="border-dashed border-white/15 bg-white/[0.025]"><CardContent className="py-14 text-center text-zinc-400">
          <Lock className="mx-auto mb-4 h-5 w-5 text-orange-300" />
          <p>{search.trim() ? "No matching courses." : mode === "admin"
            ? "No courses yet."
            : "You haven't authored any programs yet. Build your first one for your players."}</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid={mode === "admin" ? "grid-admin-courses" : undefined}>
          {filteredPrograms.map((p) => mode === "admin" ? (
            <ProgramCard key={p.id} program={p} hrefBase="/courses" editHref={`/programs/${p.id}/edit`} />
          ) : (
            <ProgramRow key={p.id} program={p} mode={mode} />
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

function ProgramRow({ program, mode }: { program: Program; mode: Mode }) {
  return (
    <Card className="group overflow-hidden rounded-2xl border-white/10 bg-white/[0.035] transition duration-200 hover:-translate-y-0.5 hover:border-orange-300/35 hover:bg-white/[0.055]" data-testid={`row-program-${program.id}`}>
      <CardContent className="space-y-0 p-0">
        <div className="relative flex min-h-36 flex-col justify-between overflow-hidden border-b border-white/[0.08] bg-black/30 p-4">
          <div className="relative flex items-start justify-between gap-3">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300">{program.lengthDays} day path</span>
            <div className="flex flex-col items-end gap-1">
              {program.isPublished ? (
                <Badge className="border border-emerald-300/20 bg-emerald-400/10 text-[10px] text-emerald-200">Published</Badge>
              ) : (
                <Badge variant="secondary" className="border border-white/10 bg-white/[0.08] text-[10px] text-zinc-300">Draft</Badge>
              )}
              {program.visibility !== "public" && <Badge variant="outline" className="border-white/15 text-[10px] text-zinc-400"><Lock className="mr-1 h-3 w-3" />{program.visibility}</Badge>}
            </div>
          </div>
          <div className="relative min-w-0">
            <div className="truncate font-heading text-2xl font-black uppercase leading-none tracking-wide text-white" data-testid={`text-program-title-${program.id}`}>
              {program.title}
            </div>
            <div className="mt-1 truncate font-mono text-[10px] text-zinc-500">/{program.slug}</div>
          </div>
        </div>
        <div className="space-y-4 p-4">
        <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-400">
          <Badge variant="outline" className="border-white/15 capitalize text-zinc-300">{program.difficulty}</Badge>
          <span>{program.enrollmentCount ?? 0} enrolled</span>
          {mode === "admin" && (
            <Badge variant="outline" className="ml-auto border-white/10 capitalize text-zinc-500">{program.authorType}</Badge>
          )}
        </div>
        <div className="flex gap-2 pt-2">
          <Link href={`/programs/${program.id}/edit`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full border-white/15 bg-white/[0.035] text-zinc-100 hover:bg-white/[0.09]" data-testid={`button-edit-program-${program.id}`}>
              <Pencil className="w-4 h-4 mr-1" /> Edit
            </Button>
          </Link>
          <Link href={`/programs/${program.slug}`}>
              <Button variant="ghost" size="sm" aria-label={`Preview ${program.title}`} className="text-zinc-300 hover:bg-white/[0.08] hover:text-white" data-testid={`button-preview-program-${program.id}`}>
              <ExternalLink className="w-4 h-4" />
            </Button>
          </Link>
        </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NewProgramDialog({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [lengthDays, setLengthDays] = useState(7);
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");

  const create = useMutation({
    mutationFn: async () => {
      const body: any = {
        title: title.trim(),
        tagline: tagline.trim() || null,
        description: description.trim() || null,
        lengthDays,
        difficulty,
        cadence: "userPaced",
        visibility: mode === "trainer" ? "private" : "public",
        isPublished: false,
        authorType: mode === "admin" ? "system" : "trainer",
        contentType: mode === "admin" ? "course" : "program",
      };
      return await apiRequest("POST", "/api/programs", body);
    },
    onSuccess: async (res: any) => {
      const created = await res.json();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
      toast({ title: `${mode === "admin" ? "Course" : "Program"} created — opening editor` });
      onClose();
      // Hard navigate so editor mounts cleanly
      window.location.href = `/programs/${created.id}/edit`;
    },
    onError: (e: any) =>
      toast({ title: "Couldn't create program", description: e?.message ?? "", variant: "destructive" }),
  });

  return (
    <DialogContent className="max-w-md" data-testid="dialog-new-program">
      <DialogHeader>
        <DialogTitle>{mode === "admin" ? "New course" : "New program"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div>
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 7-Day Ball Handling Foundation" data-testid="input-new-program-title" />
        </div>
        <div>
          <Label>Tagline</Label>
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)}
            placeholder="One-line hook" data-testid="input-new-program-tagline" />
        </div>
        <div>
          <Label>Description</Label>
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)}
            data-testid="input-new-program-description" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Length (days)</Label>
            <Input type="number" min={1} value={lengthDays}
              onChange={(e) => setLengthDays(parseInt(e.target.value || "0", 10))}
              data-testid="input-new-program-length" />
          </div>
          <div>
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as any)}>
              <SelectTrigger data-testid="select-new-program-difficulty"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">beginner</SelectItem>
                <SelectItem value="intermediate">intermediate</SelectItem>
                <SelectItem value="advanced">advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose} data-testid="button-cancel-new-program">Cancel</Button>
        <Button onClick={() => create.mutate()} disabled={!title.trim() || create.isPending}
          data-testid="button-create-program">
          Create & open editor
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
