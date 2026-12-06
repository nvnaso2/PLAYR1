import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  Clock3,
  Dumbbell,
  Film,
  Flame,
  MessageCircle,
  Play,
  Send,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";

export type HubTodaySlide =
  | { id: string; type: "coach-prompt"; prompt: string }
  | {
      id: string;
      type: "quick-start";
      recentWorkout: { id: string; name: string; estimatedDuration?: number | null } | null;
    }
  | {
      id: string;
      type: "game-insights";
      quiz: { id: string; title: string; question: string; answers: Array<{ id: string; label: string }> };
    }
  | {
      id: string;
      type: "courses";
      course: {
        title: string;
        dayNumber: number;
        durationMinutes: number | null;
        imageUrl?: string | null;
        route: string;
      } | null;
    }
  | {
      id: string;
      type: "shooting-cohort";
      cohort: {
        status: string | null;
        nextWorkout: { title: string; dayLabel: string; route: string } | null;
        unreadMessageCount: number;
        latestMessage: string | null;
        latestFilm: { title: string; hasFeedback: boolean } | null;
        route: string;
      };
    };

type Props = {
  userId: string;
  slides: HubTodaySlide[];
  defaultSlideId: string;
  loading: boolean;
  onNavigate: (path: string) => void;
  onRetry: () => void;
  onCoachSend: (message: string) => void;
  onSelectQuiz: (quizId: string, answerId: string) => void;
};

export function HubTodayCarousel({
  userId,
  slides,
  defaultSlideId,
  loading,
  onNavigate,
  onRetry,
  onCoachSend,
  onSelectQuiz,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const initializedScrollRef = useRef(false);
  const storageKey = `playr1-hub-today-slide:${userId}`;
  const storageOwnerRef = useRef(storageKey);
  const [activeSlideId, setActiveSlideId] = useState(() => {
    try {
      return localStorage.getItem(storageKey) ?? defaultSlideId;
    } catch {
      return defaultSlideId;
    }
  });
  const slideIdsKey = useMemo(() => slides.map((slide) => slide.id).join("|"), [slides]);
  const selectedSlideIndex = slides.findIndex((slide) => slide.id === activeSlideId);
  const activeIndex = Math.max(0, selectedSlideIndex);

  useEffect(() => {
    storageOwnerRef.current = storageKey;
    try {
      setActiveSlideId(localStorage.getItem(storageKey) ?? defaultSlideId);
    } catch {
      setActiveSlideId(defaultSlideId);
    }
    initializedScrollRef.current = false;
  }, [defaultSlideId, storageKey]);

  useEffect(() => {
    if (!slides.length || loading) return;
    const viewport = viewportRef.current;
    if (!viewport || !viewport.clientWidth) return;

    const defaultIndex = slides.findIndex((slide) => slide.id === defaultSlideId);
    const targetIndex = selectedSlideIndex >= 0 ? selectedSlideIndex : Math.max(0, defaultIndex);
    if (selectedSlideIndex < 0) setActiveSlideId(slides[targetIndex].id);
    if (!initializedScrollRef.current || selectedSlideIndex < 0) {
      viewport.scrollTo({
        left: targetIndex * viewport.clientWidth,
        behavior: initializedScrollRef.current ? "smooth" : "auto",
      });
      initializedScrollRef.current = true;
    }
  }, [activeSlideId, defaultSlideId, loading, selectedSlideIndex, slideIdsKey, slides]);

  useEffect(() => {
    if (storageOwnerRef.current !== storageKey || !slides.some((slide) => slide.id === activeSlideId)) return;
    try {
      localStorage.setItem(storageKey, activeSlideId);
    } catch {
      // Storage may be unavailable; carousel navigation still works for this session.
    }
  }, [activeSlideId, slideIdsKey, slides, storageKey]);

  const selectIndexFromScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport || !slides.length || !viewport.clientWidth) return;
    const index = Math.min(slides.length - 1, Math.max(0, Math.round(viewport.scrollLeft / viewport.clientWidth)));
    const nextId = slides[index]?.id;
    if (nextId && nextId !== activeSlideId) setActiveSlideId(nextId);
  };

  const goToSlide = (slideId: string) => {
    const index = slides.findIndex((slide) => slide.id === slideId);
    const viewport = viewportRef.current;
    if (index < 0) return;
    setActiveSlideId(slideId);
    if (viewport) viewport.scrollTo({ left: index * viewport.clientWidth, behavior: "smooth" });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLElement && event.target.closest("button, input, textarea, select")) return;
    if (event.key === "ArrowRight" && activeIndex < slides.length - 1) {
      event.preventDefault();
      goToSlide(slides[activeIndex + 1].id);
    } else if (event.key === "ArrowLeft" && activeIndex > 0) {
      event.preventDefault();
      goToSlide(slides[activeIndex - 1].id);
    } else if (event.key === "Home" && slides.length) {
      event.preventDefault();
      goToSlide(slides[0].id);
    } else if (event.key === "End" && slides.length) {
      event.preventDefault();
      goToSlide(slides[slides.length - 1].id);
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="Personalized Hub carousel" data-testid="hub-today-carousel">
      {loading ? (
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 px-1" role="status" aria-label="Loading Hub options">
          <span className="h-2 w-24 animate-pulse rounded-full bg-white/10" />
          <span className="h-5 w-3/4 animate-pulse rounded bg-white/10" />
          <span className="h-3 w-1/2 animate-pulse rounded bg-white/[0.07]" />
          <span className="mt-2 h-10 w-full animate-pulse rounded-lg bg-white/[0.06]" />
        </div>
      ) : slides.length ? (
        <>
          <div
            ref={viewportRef}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            onScroll={selectIndexFromScroll}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="region"
            aria-label="Swipe through Hub options"
            aria-roledescription="carousel"
            style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
            data-testid="hub-today-slides"
          >
            {slides.map((slide, index) => (
              <article
                key={slide.id}
                id={`hub-slide-${slide.id}`}
                className="flex h-full w-full shrink-0 snap-center flex-col overflow-hidden px-1"
                aria-label={`${slideLabel(slide)} ${index + 1} of ${slides.length}`}
                aria-roledescription="slide"
                aria-hidden={index !== activeIndex}
              >
                {slide.type === "coach-prompt" && (
                  <CoachPromptSlide prompt={slide.prompt} onCoachSend={onCoachSend} />
                )}
                {slide.type === "quick-start" && (
                  <QuickStartSlide recentWorkout={slide.recentWorkout} onNavigate={onNavigate} />
                )}
                {slide.type === "game-insights" && (
                  <GameInsightsSlide quiz={slide.quiz} onSelectQuiz={onSelectQuiz} />
                )}
                {slide.type === "courses" && (
                  <CoursesSlide course={slide.course} onNavigate={onNavigate} />
                )}
                {slide.type === "shooting-cohort" && (
                  <ShootingCohortSlide cohort={slide.cohort} onNavigate={onNavigate} />
                )}
              </article>
            ))}
          </div>

          <div className="flex h-4 shrink-0 items-center justify-center gap-1.5 pt-1" role="tablist" aria-label="Personalized Hub pages">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-label={`Show ${slideLabel(slide)}, page ${index + 1} of ${slides.length}`}
                aria-selected={index === activeIndex}
                aria-controls={`hub-slide-${slide.id}`}
                onClick={() => goToSlide(slide.id)}
                className={`h-1.5 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 ${
                  index === activeIndex
                    ? "w-5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.55)]"
                    : "w-1.5 bg-orange-500/30 hover:bg-orange-500/60"
                }`}
                data-testid={`hub-today-indicator-${index}`}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-2 text-center">
          <p className="font-heading text-sm font-bold uppercase tracking-wide text-white">Today’s plan is taking a breather</p>
          <p className="text-xs leading-relaxed text-zinc-400">We couldn’t load your personalized options.</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-lg bg-orange-500 px-4 text-xs font-black uppercase tracking-wide text-zinc-950 transition hover:bg-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200"
          >
            Try again <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}

function slideLabel(slide: HubTodaySlide) {
  switch (slide.type) {
    case "coach-prompt": return "Coach P";
    case "quick-start": return "Quick start";
    case "game-insights": return "Game Insights";
    case "courses": return "Courses";
    case "shooting-cohort": return "Shooting Cohort";
  }
}

function Eyebrow({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.17em] text-orange-300">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {children}
    </div>
  );
}

function PrimaryButton({ children, onClick, className = "" }: { children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-orange-500 px-3.5 text-[11px] font-black uppercase tracking-wide text-zinc-950 transition hover:bg-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 active:scale-[0.99] ${className}`}
    >
      {children}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

function CoachPromptSlide({ prompt, onCoachSend }: { prompt: string; onCoachSend: Props["onCoachSend"] }) {
  const [message, setMessage] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    onCoachSend(trimmed);
    setMessage("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={MessageCircle}>Coach P</Eyebrow>
      <p className="mt-2 line-clamp-2 font-heading text-lg font-black leading-tight text-white">
        {prompt}
      </p>
      <form onSubmit={submit} className="mt-auto flex min-h-10 items-center gap-2 rounded-full border border-orange-400/20 bg-zinc-950/80 py-1 pl-3 pr-1.5 shadow-[0_0_18px_rgba(249,115,22,0.07)]">
        <label className="sr-only" htmlFor="hub-coach-reply">Reply to Coach P</label>
        <input
          id="hub-coach-reply"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask Coach P..."
          className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
          maxLength={500}
        />
        <button
          type="submit"
          disabled={!message.trim()}
          aria-label="Send message to Coach P"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500 text-zinc-950 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

function QuickStartSlide({
  recentWorkout,
  onNavigate,
}: {
  recentWorkout: Extract<HubTodaySlide, { type: "quick-start" }>["recentWorkout"];
  onNavigate: Props["onNavigate"];
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={Flame}>Get a session in</Eyebrow>
      <h3 className="mt-2 font-heading text-lg font-black uppercase leading-tight text-white">Make today count.</h3>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <PrimaryButton onClick={() => onNavigate("/log")} className="w-full">
          <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" /> Start workout
        </PrimaryButton>
        <button
          type="button"
          onClick={() => onNavigate("/log?freeShoot=1")}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-2.5 text-[10px] font-black uppercase tracking-wide text-white transition hover:border-orange-400/50 hover:bg-orange-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <Target className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" /> Free Shoot
        </button>
      </div>
      {recentWorkout ? (
        <button
          type="button"
          onClick={() => onNavigate(`/log?workoutId=${encodeURIComponent(recentWorkout.id)}`)}
          className="mt-auto flex min-h-10 w-full items-center gap-2.5 border-t border-white/10 pt-2 text-left transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-orange-500/10 text-orange-300">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-zinc-500">Pick up a saved workout</span>
            <span className="block truncate text-xs font-semibold text-white">{recentWorkout.name}</span>
          </span>
          {recentWorkout.estimatedDuration != null && (
            <span className="flex shrink-0 items-center gap-1 text-[10px] text-zinc-400">
              <Clock3 className="h-3 w-3" aria-hidden="true" /> {recentWorkout.estimatedDuration} min
            </span>
          )}
          <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
        </button>
      ) : (
        <p className="mt-auto pt-2 text-[10px] text-zinc-500">Your saved workouts will show up here.</p>
      )}
    </div>
  );
}

function GameInsightsSlide({
  quiz,
  onSelectQuiz,
}: {
  quiz: Extract<HubTodaySlide, { type: "game-insights" }>["quiz"];
  onSelectQuiz: Props["onSelectQuiz"];
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={Target}>Game Insights</Eyebrow>
      <h3 className="mt-1.5 truncate font-heading text-sm font-black uppercase tracking-wide text-white">{quiz.title}</h3>
      <p className="mt-1 line-clamp-2 text-xs leading-snug text-zinc-300">{quiz.question}</p>
      <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
        {quiz.answers.map((answer) => (
          <button
            key={answer.id}
            type="button"
            onClick={() => onSelectQuiz(quiz.id, answer.id)}
            className="min-h-9 truncate rounded-md border border-white/15 bg-white/[0.045] px-2 text-left text-[10px] font-semibold text-zinc-100 transition hover:border-orange-400/60 hover:bg-orange-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            {answer.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CoursesSlide({
  course,
  onNavigate,
}: {
  course: Extract<HubTodaySlide, { type: "courses" }>["course"];
  onNavigate: Props["onNavigate"];
}) {
  if (!course) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <Eyebrow icon={CalendarDays}>Courses</Eyebrow>
        <h3 className="mt-2 font-heading text-lg font-black uppercase leading-tight text-white">Build your next phase.</h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">Browse structured training and find a plan that fits your game.</p>
        <PrimaryButton onClick={() => onNavigate("/courses")} className="mt-auto w-full">Browse courses</PrimaryButton>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={CalendarDays}>Today in your course</Eyebrow>
      <button
        type="button"
        onClick={() => onNavigate(course.route)}
        aria-label={`Preview Day ${course.dayNumber} workout: ${course.title}`}
        className="mt-2 flex min-h-[88px] w-full shrink-0 items-center gap-3 overflow-hidden rounded-xl border border-zinc-300 bg-[#f6f6f4] p-2 text-left text-zinc-950 shadow-[0_8px_24px_rgba(0,0,0,.2)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      >
        <span className="flex min-w-0 flex-1 flex-col items-start justify-center pl-1">
          <span className="font-heading text-lg font-black uppercase leading-tight">{course.title}</span>
          <span className="mt-1 text-[11px] font-semibold text-zinc-600">
            Day {course.dayNumber} workout{course.durationMinutes != null ? ` · ${course.durationMinutes} min` : ""}
          </span>
          <span className="mt-2 inline-flex min-h-7 items-center gap-2 rounded-md bg-zinc-950 px-3 text-[9px] font-black uppercase text-white">
            <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" /> Preview workout
          </span>
        </span>
        {course.imageUrl && <img src={course.imageUrl} alt="" className="h-[72px] w-[30%] shrink-0 rounded-lg object-cover" />}
      </button>
    </div>
  );
}

function ShootingCohortSlide({
  cohort,
  onNavigate,
}: {
  cohort: Extract<HubTodaySlide, { type: "shooting-cohort" }>["cohort"];
  onNavigate: Props["onNavigate"];
}) {
  const hasUpdates = Boolean(cohort.nextWorkout || cohort.latestMessage || cohort.latestFilm || cohort.status);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Eyebrow icon={Users}>Shooting Cohort</Eyebrow>
          <h3 className="mt-1 font-heading text-base font-black uppercase leading-tight text-white">
            {cohort.status || "Your cohort space"}
          </h3>
        </div>
        {cohort.unreadMessageCount > 0 && (
          <span className="shrink-0 rounded-full bg-orange-500/15 px-2 py-1 text-[9px] font-black uppercase tracking-wide text-orange-300">
            {cohort.unreadMessageCount} unread
          </span>
        )}
      </div>
      {hasUpdates ? (
        <div className="mt-2 min-h-0 space-y-1.5 overflow-hidden">
          {cohort.nextWorkout && (
            <button
              type="button"
              onClick={() => onNavigate(cohort.nextWorkout!.route)}
              className="flex w-full items-center gap-2 text-left text-[11px] text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              <Dumbbell className="h-3.5 w-3.5 shrink-0 text-orange-300" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate"><span className="text-zinc-500">{cohort.nextWorkout.dayLabel} · </span>{cohort.nextWorkout.title}</span>
            </button>
          )}
          {cohort.latestMessage && (
            <p className="flex items-center gap-2 truncate text-[10px] text-zinc-400">
              <MessageCircle className="h-3.5 w-3.5 shrink-0 text-orange-300" aria-hidden="true" />
              <span className="truncate">{cohort.latestMessage}</span>
            </p>
          )}
          {cohort.latestFilm && (
            <p className="flex items-center gap-2 truncate text-[10px] text-zinc-400">
              <Film className="h-3.5 w-3.5 shrink-0 text-orange-300" aria-hidden="true" />
              <span className="truncate">{cohort.latestFilm.title}</span>
              {cohort.latestFilm.hasFeedback && <Check className="h-3 w-3 shrink-0 text-orange-300" aria-label="Feedback available" />}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">Your cohort is ready when you are. Open the group to see workouts, film, and team updates.</p>
      )}
      <PrimaryButton onClick={() => onNavigate(cohort.route)} className="mt-auto w-full">
        Open cohort
      </PrimaryButton>
    </div>
  );
}
