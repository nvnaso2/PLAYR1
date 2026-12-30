import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { track } from "@/lib/track";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgramCard } from "@/components/program-card";
import { X, Search } from "lucide-react";
import type { Program } from "@shared/schema";

export default function CoursesPage() {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");

  useEffect(() => {
    track("courses_browse_view");
  }, []);

  const { data: courses, isLoading } = useQuery<Program[]>({
    queryKey: ["/api/programs?contentType=course"],
  });
  const { data: availability } = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    staleTime: 0,
    refetchOnMount: "always",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (courses ?? []).filter((course) => {
      if (difficulty !== "all" && course.difficulty !== difficulty) return false;
      if (!q) return true;
      return `${course.title} ${course.tagline ?? ""} ${course.description ?? ""}`.toLowerCase().includes(q);
    });
  }, [courses, difficulty, search]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 pb-12 sm:p-6" data-testid="page-courses">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl" data-testid="text-page-title">Courses</h1>
          <span className="shrink-0 text-xs text-muted-foreground">
            {isLoading ? "Loading courses…" : `${courses?.length ?? 0} ${(courses?.length ?? 0) === 1 ? "course" : "courses"}`}
          </span>
        </div>
        <Link
          href="/log"
          aria-label="Close courses and return to Train"
          title="Return to Train"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] text-white/70 backdrop-blur-md transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          data-testid="button-close-courses"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Link>
      </header>

      {availability?.available !== true && (
        <section
          className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.035] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:flex-row sm:items-center sm:gap-4"
          data-testid="banner-courses-coming-soon"
        >
          <p className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">Coming soon</p>
          <p className="text-sm leading-relaxed text-white/75">
            Course videos and lessons are in production. Browse the course previews and join the interest list on any course page for updates.
          </p>
        </section>
      )}

      {(courses?.length ?? 0) > 1 && (
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search courses" className="pl-9" aria-label="Search courses" />
            </div>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Difficulty" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
                <SelectItem value="elite">Elite</SelectItem>
              </SelectContent>
            </Select>
          </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="aspect-video rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">No courses match your search.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="grid-courses">
          {filtered.map((course) => (
            <ProgramCard key={course.id} program={course} hrefBase="/courses" comingSoon={availability?.available !== true} />
          ))}
        </div>
      )}
    </main>
  );
}