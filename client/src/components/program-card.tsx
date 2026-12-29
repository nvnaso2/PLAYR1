import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Clock, Dumbbell, Flame, Sparkles, Users, Lock, Pencil, Play } from "lucide-react";
import type { Program } from "@shared/schema";

const difficultyColors: Record<string, string> = {
  beginner: "bg-green-500/15 text-green-400 border-green-500/30",
  intermediate: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  advanced: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  elite: "bg-red-500/15 text-red-400 border-red-500/30",
};

const categoryLabels: Record<string, string> = {
  "ball-handling": "Ball Handling",
  shooting: "Shooting",
  passing: "Passing",
  finishing: "Finishing",
  defense: "Defense",
  workouts: "Workouts",
  "film-session": "Film Session",
};

interface ProgramCardProps {
  program: Program;
  enrolledCount?: number; // optional progress hint
  totalItems?: number;
  variant?: "grid" | "featured";
  hrefBase?: "/programs" | "/courses";
  editHref?: string;
  comingSoon?: boolean;
}

export function ProgramCard({ program, enrolledCount, totalItems, variant = "grid", hrefBase = "/programs", editHref, comingSoon = false }: ProgramCardProps) {
  const accent = program.accentColor || "#f97316";
  const isFeatured = variant === "featured";
  const progressPct =
    totalItems && totalItems > 0 && enrolledCount !== undefined
      ? Math.min(100, Math.round((enrolledCount / totalItems) * 100))
      : null;
  const isCourse = program.contentType === "course" || hrefBase === "/courses";

  if (isCourse) {
    const courseCard = (
        <Card className="group relative h-full cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-zinc-900 shadow-[0_14px_38px_rgba(0,0,0,0.55),0_2px_10px_rgba(249,115,22,0.08)] ring-1 ring-white/5 transition-all duration-200 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_20px_48px_rgba(0,0,0,0.65),0_4px_16px_rgba(249,115,22,0.12)] hover:ring-white/10 active:translate-y-0" data-testid={`card-program-${program.slug}`}>
          {editHref && (
            <Link
              href={`${hrefBase}/${program.slug}`}
              aria-label={`Preview ${program.title}`}
              className="absolute inset-0 z-[1]"
              data-testid={`link-program-${program.slug}`}
            />
          )}
          <div
            className="relative aspect-video w-full overflow-hidden"
            style={{
              background: program.coverImageUrl
                ? `url("${program.coverImageUrl.replace(/["\\\n\r<>]/g, "")}") center/cover no-repeat`
                : `linear-gradient(135deg, ${accent}cc 0%, ${accent}66 50%, hsl(var(--card)) 100%)`,
            }}
          >
            <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
            {comingSoon && (
              <Badge className="absolute left-3 top-3 z-[2] border border-orange-200/30 bg-zinc-950/90 text-orange-100" data-testid={`badge-coming-soon-${program.slug}`}>
                Coming soon
              </Badge>
            )}
            {editHref && (
              <Link
                href={editHref}
                aria-label={`Edit ${program.title}`}
                title="Edit course"
                className="absolute right-3 top-3 z-[3] flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-zinc-100 shadow-lg backdrop-blur-xl transition hover:border-white/60 hover:bg-white/10 hover:text-white hover:shadow-[0_0_12px_rgba(255,255,255,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                data-testid={`button-edit-program-${program.id}`}
              >
                <Pencil className="h-4 w-4" />
              </Link>
            )}
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-12 scale-90 items-center justify-center rounded-full border border-white/40 bg-black/65 text-white opacity-0 shadow-lg backdrop-blur-sm transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </span>
            </span>
          </div>

          <div className="bg-zinc-900 p-3">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base" data-testid={`text-program-title-${program.slug}`}>
              {program.title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground" data-testid={`course-meta-${program.slug}`}>
              <span className="inline-flex items-center gap-1.5" data-testid={`text-length-${program.slug}`}>
                <Calendar className="h-3.5 w-3.5 text-primary" />
                {program.lengthDays} days
              </span>
              {program.estimatedMinutesPerDay && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  ~{program.estimatedMinutesPerDay} min/day
                </span>
              )}
            </div>

            {progressPct !== null && (
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <Flame className="h-3.5 w-3.5" style={{ color: accent }} />
                    In progress
                  </span>
                  <span data-testid={`text-progress-${program.slug}`}>
                    {enrolledCount}/{totalItems} • {progressPct}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full transition-all" style={{ width: `${progressPct}%`, background: accent }} />
                </div>
              </div>
            )}
          </div>
        </Card>
    );
    return editHref ? courseCard : (
      <Link href={`${hrefBase}/${program.slug}`} data-testid={`link-program-${program.slug}`}>
        {courseCard}
      </Link>
    );
  }

  return (
    <Link href={`${hrefBase}/${program.slug}`} data-testid={`link-program-${program.slug}`}>
      <Card
        className={`group relative overflow-hidden border-border/60 hover-elevate active-elevate-2 cursor-pointer transition-all ${
          isFeatured ? "h-full" : "h-full"
        }`}
        data-testid={`card-program-${program.slug}`}
      >
        {/* Cinematic gradient hero */}
        <div
          className={`relative overflow-hidden ${isFeatured ? "h-56 md:h-64" : "h-40"}`}
          style={{
            background: program.coverImageUrl
              ? `linear-gradient(135deg, ${accent}99 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.7) 100%), url("${program.coverImageUrl.replace(/["\\\n\r<>]/g, "")}") center/cover no-repeat`
              : `linear-gradient(135deg, ${accent}cc 0%, ${accent}66 50%, hsl(var(--card)) 100%)`,
          }}
        >
          {/* radial overlay — much subtler when a cover photo is present
              so the artwork (not the accent wash) leads the card. */}
          <div
            className="absolute inset-0"
            style={{
              opacity: program.coverImageUrl ? 0.15 : 0.4,
              background: `radial-gradient(circle at 30% 20%, ${accent}66 0%, transparent 60%)`,
            }}
          />
          {/* Subtle mesh */}
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "16px 16px",
            }}
          />

          {/* Featured / Length badges */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            {program.isPro && (
              <Badge className="bg-amber-500 text-black border-0" data-testid={`badge-pro-${program.slug}`}>
                <Lock className="w-3 h-3 mr-1" /> PRO
              </Badge>
            )}
            {program.contentType === "course" && (
              <Badge variant="outline" className="border-white/40 text-white/90 backdrop-blur">
                Course
              </Badge>
            )}
            {program.isFeatured && (
              <Badge className="bg-white/95 text-black border-0 backdrop-blur shadow-sm" data-testid={`badge-featured-${program.slug}`}>
                <Sparkles className="w-3 h-3 mr-1" />
                Featured
              </Badge>
            )}
          </div>
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <Badge variant="outline" className={`backdrop-blur border ${difficultyColors[program.difficulty] || ""}`}>
              {program.difficulty}
            </Badge>
          </div>

          {/* Big title overlay for featured */}
          {isFeatured && (
            <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
              <p className="text-xs uppercase tracking-widest text-white/70 mb-1">
                {(program.categoryTags ?? []).slice(0, 1).map((c) => categoryLabels[c] || c).join("")}
              </p>
              <h3 className="text-2xl font-bold text-white leading-tight" data-testid={`text-program-title-${program.slug}`}>
                {program.title}
              </h3>
              {program.tagline && (
                <p className="text-sm text-white/80 mt-1 line-clamp-1">{program.tagline}</p>
              )}
            </div>
          )}
        </div>

        <CardContent className={`p-5 ${isFeatured ? "" : ""}`}>
          {!isFeatured && (
            <>
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wide mb-2">
                {(program.categoryTags ?? []).slice(0, 2).map((c) => (
                  <span key={c}>{categoryLabels[c] || c}</span>
                ))}
              </div>
              <h3 className="text-lg font-semibold leading-tight mb-1" data-testid={`text-program-title-${program.slug}`}>
                {program.title}
              </h3>
              {program.tagline && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{program.tagline}</p>
              )}
            </>
          )}

          {isFeatured && program.tagline && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{program.description}</p>
          )}

          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
            <span className="flex items-center gap-1.5" data-testid={`text-length-${program.slug}`}>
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
                {program.enrollmentCount}
              </span>
            )}
          </div>

          {progressPct !== null && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Flame className="w-3.5 h-3.5" style={{ color: accent }} />
                  In progress
                </span>
                <span data-testid={`text-progress-${program.slug}`}>
                  {enrolledCount}/{totalItems} • {progressPct}%
                </span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${progressPct}%`, background: accent }}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
