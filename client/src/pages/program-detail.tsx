import { useEffect, useMemo, useState } from "react";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { track } from "@/lib/track";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Dumbbell,
  Flame,
  PlayCircle,
  Sparkles,
  Users,
  Lock,
  Bell,
  X,
} from "lucide-react";
import type { Program, ProgramItem, ProgramEnrollment, ProgramItemCompletion, Drill } from "@shared/schema";
import { DayPlanGrid, ProgramStatRibbon } from "@/components/program-day-plan";
import { CourseDayPlan } from "@/components/course-day-plan";

interface ProgramDetailResponse {
  program: Program;
  items: ProgramItem[];
  enrollment: ProgramEnrollment | null;
  completions: ProgramItemCompletion[];
  isLocked?: boolean;
  lockedDays?: number[];
  coursesAvailable?: boolean;
  isInterested?: boolean;
}

const difficultyColors: Record<string, string> = {
  beginner: "bg-green-500/15 text-green-400 border-green-500/30",
  intermediate: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  advanced: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  elite: "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function ProgramDetailPage() {
  const { openProOffer } = useProUpgrade();
  const params = useParams<{ slug: string }>();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const slug = params.slug;
  const isCourseRoute = location.startsWith("/courses");
  const contentBase = isCourseRoute ? "/courses" : "/programs";
  const [trainingDaysPerWeek, setTrainingDaysPerWeek] = useState(3);

  const { data, isLoading, isError } = useQuery<ProgramDetailResponse>({
    queryKey: ["/api/programs", slug],
    enabled: !!slug,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const courseAvailability = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    staleTime: 0,
    refetchOnMount: "always",
  });

  const { data: allDrills } = useQuery<Drill[]>({ queryKey: ["/api/drills"] });
  const drillsById = useMemo(() => {
    const m = new Map<string, Drill>();
    (allDrills ?? []).forEach((d) => m.set(d.id, d));
    return m;
  }, [allDrills]);

  useEffect(() => {
    if (data?.program) {
      track("program_view", { programId: data.program.id, slug: data.program.slug });
    }
  }, [data?.program]);

  useEffect(() => {
    if (data?.enrollment?.trainingDaysPerWeek) {
      setTrainingDaysPerWeek(data.enrollment.trainingDaysPerWeek);
    }
  }, [data?.enrollment?.trainingDaysPerWeek]);

  const enroll = useMutation({
    mutationFn: async (daysPerWeek: number) => {
      if (!data?.program.id) throw new Error("No program");
      return await apiRequest("POST", `/api/programs/${data.program.id}/enroll`, isCourseRoute ? { trainingDaysPerWeek: daysPerWeek } : {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/programs", slug] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs/me"] });
      track("program_enroll", { programId: data?.program.id, slug });
      toast({ title: "You're in!", description: isCourseRoute ? "Your course plan is ready." : "Let's get to work. Today's session is ready." });
      if (!isCourseRoute) setLocation(`${contentBase}/${slug}/today`);
    },
    onError: () => toast({ title: "Couldn't enroll", description: "Try again in a moment.", variant: "destructive" }),
  });
  const interest = useMutation({
    mutationFn: async () => {
      if (!data?.program.id) throw new Error("No course");
      return await apiRequest("POST", `/api/courses/${data.program.id}/interest`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/programs", slug] });
      toast({ title: "You're on the list", description: "We'll keep your interest saved for this course." });
    },
    onError: () => toast({ title: "Couldn't save your interest", description: "Try again in a moment.", variant: "destructive" }),
  });

  const completedItemIds = useMemo(
    () => new Set((data?.completions ?? []).map((c) => c.programItemId)),
    [data?.completions],
  );

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center" data-testid="state-program-error">
        <h1 className="text-2xl font-bold">We couldn't load this program</h1>
        <p className="text-muted-foreground mt-2">It may not exist or it may not be available right now.</p>
        <Link href={contentBase}>
          <Button className="mt-6" data-testid="button-back-to-programs">Back to Programs</Button>
        </Link>
      </div>
    );
  }

  const { program, items, enrollment, isLocked, lockedDays = [] } = data;
  const isCourse = program.contentType === "course" || isCourseRoute;
  if (isCourse && (courseAvailability.isLoading || courseAvailability.isFetching)) {
    return <div className="mx-auto max-w-3xl space-y-4 px-4 py-12" data-testid="state-course-availability-check"><Skeleton className="h-12 w-48" /><Skeleton className="h-56 rounded-2xl" /></div>;
  }
  if (isCourse && courseAvailability.isError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center" data-testid="state-course-availability-error">
        <h1 className="text-2xl font-bold">Course availability could not be checked</h1>
        <p className="mt-2 text-sm text-muted-foreground">Course lessons stay hidden until availability can be confirmed.</p>
        <Link href="/courses"><Button className="mt-5">Back to Courses</Button></Link>
      </main>
    );
  }
  const accent = program.accentColor || "#f97316";
  const completedCount = completedItemIds.size;
  const totalItems = items.length;
  const pct = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;
  const totalDays = program.lengthDays;

  if (isCourse && courseAvailability.data?.available !== true) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center gap-3 px-4 py-12 sm:px-6" data-testid="page-course-coming-soon">
        <div className="flex justify-end">
          <Link
            href="/courses"
            aria-label="Close course details"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-white/65 transition-colors hover:border-white/30 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            data-testid="button-close-course-detail"
          >
            <X className="h-5 w-5" />
          </Link>
        </div>
        <section className="space-y-4 rounded-xl border border-white/10 bg-[#0b0b0b] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.28)] sm:p-8">
          <header className="text-center">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/65">Coming soon</p>
            <h1 className="font-heading text-3xl font-black uppercase tracking-wide text-white" data-testid="text-program-title">{program.title}</h1>
          </header>

          {program.description && (
            <section className="border-t border-white/10 pt-4 text-left sm:pt-5">
              <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">Course overview</h2>
              <p className="max-w-prose text-base leading-relaxed text-white/85" data-testid="text-program-description">
                {program.description}
              </p>
            </section>
          )}

          <section className="flex flex-col gap-4 border-t border-white/10 pt-4 text-left sm:flex-row sm:items-center sm:justify-between sm:pt-5">
            <div className="min-w-0">
              <h2 className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">While you wait</h2>
              <p className="text-base leading-relaxed text-white/80">
                Course videos and lessons are in production. Keep training with unlimited workouts, the full drill library, and Coach P.
              </p>
            </div>
            <Button
              className="w-full shrink-0 bg-orange-500 font-bold text-zinc-950 hover:bg-orange-400 sm:w-auto"
              onClick={() => interest.mutate()}
              disabled={Boolean(data.isInterested) || interest.isPending}
              data-testid="button-notify-course"
            >
              <Bell className="mr-2 h-4 w-4" />
              {data.isInterested ? "You're on the list" : interest.isPending ? "Saving…" : "Notify me"}
            </Button>
          </section>
        </section>
      </main>
    );
  }

  if (isCourse) {
    return (
      <div className="h-[calc(100dvh-4rem)] overflow-hidden">
        <div className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden px-4 py-3 sm:px-6 sm:py-4">
          <Link
            href={contentBase}
            className="mb-2 inline-flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
            All Courses
          </Link>

          <header className="mb-2 shrink-0">
            <h1 className="font-heading text-2xl font-black uppercase tracking-tight sm:text-3xl" data-testid="text-program-title">{program.title}</h1>
          </header>

          <main className="min-h-0 flex-1 overflow-hidden">

            {isLocked && (
              <Card className="border-[#f26a1b]/40 bg-[#f26a1b]/[0.05]" data-testid="card-program-locked">
                <CardContent className="p-6 text-center">
                  <Lock className="mx-auto mb-3 h-8 w-8 text-[#f26a1b]" />
                  <h2 className="text-xl font-bold">Full course is part of PLAYR1 Pro</h2>
                  <p className="mt-2 text-muted-foreground">Day 1 is available free. Upgrade for the full day-by-day plan.</p>
                  <Button className="mt-5 bg-[#f26a1b] text-black hover:bg-[#ff7a2f]" onClick={() => openProOffer("full programs and courses")}>
                    View Pro options
                  </Button>
                </CardContent>
              </Card>
            )}

            {!isLocked && (
              <section className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
                {enrollment && (
                  <p className="text-xs text-muted-foreground">
                    Your pace: <span className="font-semibold text-foreground">{enrollment.trainingDaysPerWeek ?? 3} days per week</span>
                  </p>
                )}
                {!enrollment && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <label htmlFor="course-training-frequency" className="text-sm font-semibold">How often do you want to train?</label>
                      <p className="text-xs text-muted-foreground">We’ll spread the sessions across your weekly pace.</p>
                    </div>
                    <select
                      id="course-training-frequency"
                      value={trainingDaysPerWeek}
                      onChange={(event) => setTrainingDaysPerWeek(Number(event.target.value))}
                      className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                      data-testid="select-course-training-frequency"
                    >
                      {[2, 3, 4, 5, 6, 7].map((days) => <option key={days} value={days}>{days} days per week</option>)}
                    </select>
                    <Button
                      size="sm"
                      className="border-0"
                      style={{ background: accent, color: "white" }}
                      onClick={() => enroll.mutate(trainingDaysPerWeek)}
                      disabled={enroll.isPending}
                      data-testid="button-enroll"
                    >
                      {enroll.isPending ? "Starting…" : "Start Course"}
                    </Button>
                  </div>
                )}
                <CourseDayPlan
                  items={items}
                  totalDays={totalDays}
                  completedItemIds={completedItemIds}
                  currentDay={enrollment?.currentDay ?? null}
                  accent={accent}
                  courseSlug={program.slug}
                  lockedDays={new Set(lockedDays)}
                  trainingDaysPerWeek={enrollment?.trainingDaysPerWeek ?? trainingDaysPerWeek}
                  scheduleStartDate={enrollment?.startedAt ?? null}
                  onUpgrade={() => openProOffer("full programs and courses")}
                  courseCoverImageUrl={program.coverImageUrl}
                  drills={allDrills ?? []}
                  enrollmentId={enrollment?.id}
                />
              </section>
            )}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {/* ─── Cinematic Hero ─── */}
      <div
        className="relative overflow-hidden border-b border-border/40"
        style={{
          background: program.coverImageUrl
            ? `linear-gradient(115deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.25) 100%), url("${program.coverImageUrl.replace(/["\\\n\r<>]/g, "")}") center/cover no-repeat`
            : `linear-gradient(135deg, ${accent}cc 0%, ${accent}55 40%, hsl(var(--background)) 100%)`,
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            opacity: program.coverImageUrl ? 0.18 : 0.5,
            background: `radial-gradient(circle at 20% 0%, ${accent}aa 0%, transparent 50%), radial-gradient(circle at 90% 100%, ${accent}55 0%, transparent 50%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "20px 20px",
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-10">
          <Link href={contentBase}>
            <Button variant="ghost" size="sm" className="mb-6 text-white/90 hover:text-white hover:bg-white/10" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {isCourse ? "All Courses" : "All Programs"}
            </Button>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-end">
            <div>
              <div className="flex items-center gap-2 mb-3">
                {program.isFeatured && (
                  <Badge className="bg-white/95 text-black border-0">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Featured
                  </Badge>
                )}
                {isCourse && <Badge variant="outline" className="border-white/40 text-white/90 backdrop-blur">COURSE</Badge>}
                <Badge variant="outline" className={`backdrop-blur ${difficultyColors[program.difficulty] || ""}`}>
                  {program.difficulty}
                </Badge>
                {(program.categoryTags ?? []).map((c) => (
                  <Badge key={c} variant="outline" className="border-white/30 text-white/90 backdrop-blur">
                    {c.replace("-", " ")}
                  </Badge>
                ))}
              </div>

              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white drop-shadow-md" data-testid="text-program-title">
                {program.title}
              </h1>
              {program.tagline && (
                <p className="text-lg md:text-xl text-white/85 mt-3 max-w-2xl" data-testid="text-program-tagline">
                  {program.tagline}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-sm text-white/85">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {program.lengthDays} days
                </span>
                {program.estimatedMinutesPerDay && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    ~{program.estimatedMinutesPerDay} min/day
                  </span>
                )}
                {(program.enrollmentCount ?? 0) > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    {program.enrollmentCount} enrolled
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  Player-paced
                </span>
              </div>
            </div>

            {/* Enrollment CTA */}
            <div className="flex flex-col items-stretch lg:items-end gap-2 min-w-[220px]">
              {isLocked ? (
                <div className="flex flex-col gap-2">
                  <Button
                    size="lg"
                    className="w-full lg:w-auto bg-amber-500 text-black hover:bg-amber-400"
                    onClick={() => openProOffer("full programs and courses")}
                    data-testid="button-upgrade-program"
                  >
                    <Lock className="w-5 h-5 mr-2" />
                    Unlock with PLAYR1 Pro
                  </Button>
                </div>
              ) : enrollment ? (
                <>
                  <Link href={`${contentBase}/${program.slug}/today`}>
                    <Button
                      size="lg"
                      className="w-full lg:w-auto border-0"
                      style={{ background: accent, color: "white", boxShadow: "0 0 0 2px rgba(255,255,255,0.12), 0 0 0 5px rgba(255,255,255,0.05), 0 6px 20px rgba(0,0,0,0.25)" }}
                      data-testid="button-go-to-today"
                    >
                      <PlayCircle className="w-5 h-5 mr-2" />
                      Continue {isCourse ? "Course" : "Day"} {isCourse ? `· Day ${enrollment.currentDay}` : enrollment.currentDay}
                    </Button>
                  </Link>
                  <p className="text-xs text-white/80 text-center lg:text-right" data-testid="text-progress-hero">
                    {completedCount}/{totalItems} done · {pct}%
                  </p>
                </>
              ) : (
                <Button
                  size="lg"
                  className="w-full lg:w-auto border-0"
                  style={{ background: accent, color: "white", boxShadow: "0 0 0 2px rgba(255,255,255,0.12), 0 0 0 5px rgba(255,255,255,0.05), 0 6px 20px rgba(0,0,0,0.25)" }}
                  onClick={() => enroll.mutate(trainingDaysPerWeek)}
                  disabled={enroll.isPending}
                  data-testid="button-enroll"
                >
                  <PlayCircle className="w-5 h-5 mr-2" />
                  {enroll.isPending ? "Starting…" : `Start ${isCourse ? "Course" : "Program"}`}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Body ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
        {/* Main */}
        <div className="space-y-8">
          {program.description && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold mb-2">What you'll get</h2>
                <p className="text-muted-foreground leading-relaxed" data-testid="text-program-description">
                  {program.description}
                </p>
              </CardContent>
            </Card>
          )}

          {isCourse && (
            <Card data-testid="card-program-trailer">
              <CardContent className="p-4">
                <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <PlayCircle className="w-5 h-5" /> Free trailer
                </h2>
                {program.trailerVideoUrl ? (
                  <div className="aspect-video rounded-lg overflow-hidden bg-black">
                    <video src={program.trailerVideoUrl} controls className="w-full h-full" preload="metadata" />
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border border-dashed border-primary/40 bg-primary/5 flex flex-col items-center justify-center text-center p-6">
                    <PlayCircle className="w-10 h-10 text-primary/70 mb-3" />
                    <p className="font-semibold">Course trailer coming soon</p>
                    <p className="text-sm text-muted-foreground mt-1 max-w-md">Add the trailer URL in Program Studio to make it available to every player, including free players.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {!isCourse && program.trailerVideoUrl && (
            <Card data-testid="card-program-trailer">
              <CardContent className="p-4">
                <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <PlayCircle className="w-5 h-5" /> Free trailer
                </h2>
                <div className="aspect-video rounded-lg overflow-hidden bg-black">
                  <video src={program.trailerVideoUrl} controls className="w-full h-full" preload="metadata" />
                </div>
              </CardContent>
            </Card>
          )}

          {isLocked && (
            <Card className="border-amber-500/40 bg-amber-500/5" data-testid="card-program-locked">
              <CardContent className="p-6 text-center">
                <Lock className="w-8 h-8 text-amber-400 mx-auto mb-3" />
                <h2 className="text-xl font-bold">Full course is part of PLAYR1 Pro</h2>
                <p className="text-muted-foreground mt-2">Watch the trailer above, then upgrade for the full day-by-day plan.</p>
                <Button className="mt-5 bg-amber-500 text-black hover:bg-amber-400" onClick={() => openProOffer("full programs and courses")}>
                  View Pro options
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Stat ribbon */}
          {!isLocked && <ProgramStatRibbon
            accent={accent}
            lengthDays={totalDays}
            totalItems={totalItems}
            estimatedMinutesPerDay={program.estimatedMinutesPerDay ?? null}
            difficulty={program.difficulty}
            enrollmentCount={program.enrollmentCount ?? null}
          />}

          {/* Day-by-day outline */}
          {!isLocked && <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" style={{ color: accent }} />
              {isCourse ? "Course curriculum" : "Day-by-day plan"}
            </h2>
            {isCourse ? (
              <CourseDayPlan
                items={items}
                totalDays={totalDays}
                completedItemIds={completedItemIds}
                currentDay={enrollment?.currentDay ?? null}
                accent={accent}
                courseSlug={program.slug}
                drills={allDrills ?? []}
                enrollmentId={enrollment?.id}
              />
            ) : (
              <DayPlanGrid
                items={items}
                totalDays={totalDays}
                completedItemIds={completedItemIds}
                currentDay={enrollment?.currentDay ?? null}
                drillsById={drillsById}
                accent={accent}
                layout="rows"
              />
            )}
          </div>}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardContent className="p-5">
              <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
                Your progress
              </h3>
              {enrollment ? (
                <>
                  <div className="flex items-baseline justify-between mb-2">
                    <span className="text-3xl font-bold" data-testid="text-percent-complete">
                      {pct}%
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {completedCount}/{totalItems} items
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: accent }} />
                  </div>
                  <Separator className="my-4" />
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-medium capitalize">{enrollment.status}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Current day</span><span className="font-medium">Day {enrollment.currentDay}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Started</span><span className="font-medium">{enrollment.startedAt ? new Date(enrollment.startedAt).toLocaleDateString() : "—"}</span></div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Enroll to track your progress here.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">How it works</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex gap-3"><span className="text-primary font-bold">1.</span><span>Enroll once. Multiple courses allowed.</span></li>
                <li className="flex gap-3"><span className="text-primary font-bold">2.</span><span>Player-paced. Train when it works for you.</span></li>
                <li className="flex gap-3"><span className="text-primary font-bold">3.</span><span>Tap items to complete and track progress.</span></li>
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

