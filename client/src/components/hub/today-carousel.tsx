import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  ArrowUp,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  Clock3,
  Dumbbell,
  Film,
  Flame,
  Goal,
  MessageSquare,
  Users,
  type LucideIcon,
} from "lucide-react";
import { CoachPIcon } from "@/components/coach-p-icon";
import { WorkoutStartChoice } from "@/components/workout-start-choice";
import type { WorkoutCoverDrill } from "@/components/workout-cover";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export type HubTodaySlide =
  | { id: string; type: "coach-prompt"; prompt: string }
  | {
      id: string;
      type: "quick-start";
      recentWorkout: {
        id: string;
        name: string;
        description?: string | null;
        estimatedDuration?: number | null;
        number?: string;
        coverDrills?: WorkoutCoverDrill[];
      } | null;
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
        totalDays?: number;
        completedDays?: number;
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
        nextWorkout?: {
          title: string;
          dayLabel: string;
          route: string;
          name?: string;
          description?: string | null;
          number?: string;
          estimatedDuration?: number | null;
          drills?: WorkoutCoverDrill[];
        } | null;
        unreadMessageCount: number;
        latestMessage: { content: string; displayName: string; createdAt: string } | string | null;
        latestFilm: {
          title: string;
          message?: string | null;
          mediaUrl?: string | null;
          youtubeId?: string | null;
          createdAt?: string;
          hasFeedback: boolean;
        } | null;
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
  onStartWorkoutRegular?: () => void;
  onStartWorkoutPro?: () => void;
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
  onStartWorkoutRegular,
  onStartWorkoutPro,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const pointerDraggingRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const wheelDeltaXRef = useRef(0);
  const wheelTriggeredRef = useRef(false);
  const wheelResetTimerRef = useRef<number | null>(null);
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

  const goToSlide = (slideId: string) => {
    const index = slides.findIndex((slide) => slide.id === slideId);
    const viewport = viewportRef.current;
    if (index < 0) return;
    setActiveSlideId(slideId);
    if (viewport) viewport.scrollTo({ left: index * viewport.clientWidth, behavior: "smooth" });
  };

  const stepSlide = (direction: -1 | 1) => {
    const nextIndex = Math.min(slides.length - 1, Math.max(0, activeIndex + direction));
    if (nextIndex !== activeIndex) goToSlide(slides[nextIndex].id);
    else if (viewportRef.current) {
      viewportRef.current.scrollTo({ left: activeIndex * viewportRef.current.clientWidth, behavior: "smooth" });
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX == null || endX == null || Math.abs(endX - startX) < 44) return;
    stepSlide(endX < startX ? 1 : -1);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.pointerType !== "mouse" && event.pointerType !== "pen") || event.button !== 0) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    pointerDraggingRef.current = false;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId || pointerDraggingRef.current) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 10 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    pointerDraggingRef.current = true;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    const deltaX = event.clientX - start.x;
    const wasDragging = pointerDraggingRef.current;
    pointerStartRef.current = null;
    pointerDraggingRef.current = false;
    if (!wasDragging || Math.abs(deltaX) < 44) return;
    event.preventDefault();
    suppressClickUntilRef.current = Date.now() + 300;
    stepSlide(deltaX < 0 ? 1 : -1);
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
    pointerDraggingRef.current = false;
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const deltaX = event.deltaX || (event.shiftKey ? event.deltaY : 0);
    if (Math.abs(deltaX) < 5 || (!event.shiftKey && Math.abs(deltaX) <= Math.abs(event.deltaY))) return;
    event.preventDefault();
    if (wheelResetTimerRef.current !== null) window.clearTimeout(wheelResetTimerRef.current);

    if (!wheelTriggeredRef.current) {
      wheelDeltaXRef.current += deltaX;
      if (Math.abs(wheelDeltaXRef.current) >= 32) {
        wheelTriggeredRef.current = true;
        stepSlide(wheelDeltaXRef.current > 0 ? 1 : -1);
      }
    }

    wheelResetTimerRef.current = window.setTimeout(() => {
      wheelDeltaXRef.current = 0;
      wheelTriggeredRef.current = false;
      wheelResetTimerRef.current = null;
    }, 280);
  };

  const suppressClickAfterDrag = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (Date.now() >= suppressClickUntilRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickUntilRef.current = 0;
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
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-hidden overscroll-x-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onWheel={handleWheel}
            onClickCapture={suppressClickAfterDrag}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="region"
            aria-label="Swipe through Hub options"
            aria-roledescription="carousel"
            style={{ scrollbarWidth: "none", touchAction: "pan-y" }}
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
                  <QuickStartSlide
                    recentWorkout={slide.recentWorkout}
                    onNavigate={onNavigate}
                    onStartWorkoutRegular={onStartWorkoutRegular}
                    onStartWorkoutPro={onStartWorkoutPro}
                  />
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
    <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.17em] text-zinc-200">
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
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="pointer-events-none absolute -right-6 -top-7 h-32 w-32 rounded-full bg-orange-500/[0.08] blur-2xl" />
      <div className="relative flex min-h-0 flex-1 flex-row items-center justify-center gap-4 pb-3 text-left sm:gap-5">
        <CoachPIcon size="lg" />
        <div className="min-w-0 max-w-[34rem]">
          <p className="text-balance font-heading text-lg font-black uppercase leading-[0.98] tracking-[-0.035em] text-white sm:text-2xl">
            {prompt}
          </p>
          <span className="mt-2 block h-[2px] w-10 rounded-full bg-orange-500/80 shadow-[0_0_12px_rgba(249,115,22,.45)]" />
        </div>
      </div>
      <form
        onSubmit={submit}
        className="relative flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#BA622B]/90 bg-zinc-950/55 py-1 pl-4 pr-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_3px_0_rgba(0,0,0,.45)] backdrop-blur-xl transition focus-within:border-[#BA622B]">
        <label className="sr-only" htmlFor="hub-coach-reply">Reply to Coach P</label>
        <input
          id="hub-coach-reply"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask Coach P..."
          className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-white outline-none placeholder:text-zinc-400"
          maxLength={500}
        />
        <button
          type="submit"
          disabled={!message.trim()}
          aria-label="Send message to Coach P"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
            message.trim()
              ? "border-orange-200/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.55),0_3px_10px_rgba(249,115,22,0.25)] hover:brightness-105"
              : "cursor-not-allowed border-white/80 bg-gradient-to-br from-white via-zinc-200 to-zinc-500 text-zinc-950 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_0_12px_rgba(255,255,255,0.38)]"
          }`}
        >
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

function QuickStartSlide({
  recentWorkout,
  onNavigate,
  onStartWorkoutRegular,
  onStartWorkoutPro,
}: {
  recentWorkout: Extract<HubTodaySlide, { type: "quick-start" }>["recentWorkout"];
  onNavigate: Props["onNavigate"];
  onStartWorkoutRegular?: Props["onStartWorkoutRegular"];
  onStartWorkoutPro?: Props["onStartWorkoutPro"];
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={Flame}>Get a session in</Eyebrow>
      <h3 className="mt-1.5 font-heading text-lg font-black uppercase leading-tight text-white">Make today count.</h3>
      <div className="mt-2 grid grid-cols-2 items-stretch gap-2">
        <WorkoutStartChoice
          onRegular={onStartWorkoutRegular ?? (() => onNavigate("/drills?build=1&fromStartChoice=1"))}
          onPro={onStartWorkoutPro ?? (() => onNavigate("/drills?build=pro&fromStartChoice=1"))}
        />
        <button
          type="button"
          onClick={() => onNavigate("/log?freeShoot=1")}
          data-testid="action-free-shoot"
          aria-label="Start free shoot"
          className="group flex min-h-[94px] min-w-0 cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12">
            <Goal className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>
            <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">Free Shoot</span>
            <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">Tap zones to log shots live</span>
          </span>
        </button>
      </div>
      {recentWorkout ? (
        <div className="mt-auto flex min-h-[58px] shrink-0 items-center gap-2.5 overflow-hidden rounded-xl border border-[#dedbd4] bg-[#fbfaf7] px-2.5 py-2 text-[#25231f] shadow-[0_5px_16px_rgba(0,0,0,.14)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111111] text-white" aria-hidden="true">
            <Dumbbell className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-bold uppercase tracking-[.16em] text-[#c2410c]">Favorite workout</p>
            <p className="truncate text-xs font-semibold" title={recentWorkout.name}>{recentWorkout.name}</p>
            <p className="flex items-center gap-1 text-[9px] text-[#514d45]">
              <Clock3 className="h-2.5 w-2.5" aria-hidden="true" />
              {recentWorkout.estimatedDuration != null ? `${recentWorkout.estimatedDuration} min` : "Ready to play"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(`/log?workoutId=${encodeURIComponent(recentWorkout.id)}`)}
            aria-label={`Start ${recentWorkout.name}`}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#ff7a1a] via-[#ff5b1f] to-[#ed4718] px-2.5 text-[9px] font-extrabold uppercase tracking-wide text-black shadow-[0_2px_0_#9e3512] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Start <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="mt-auto border-t border-white/10 pt-3 text-[10px] text-zinc-500">Favorite workouts will appear here when you have one ready.</p>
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
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  useEffect(() => setSelectedAnswer(null), [quiz.id]);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden" aria-label="Game Insights quiz">
      <div className="relative flex shrink-0 items-center justify-between gap-3">
        <Eyebrow icon={BarChart3}>Game Insights</Eyebrow>
      </div>
      <div className="mt-2 flex min-h-0 flex-1 flex-col">
        <p className="line-clamp-3 text-pretty text-sm font-semibold leading-snug text-white sm:text-base">
          {quiz.question}
        </p>
        <div className="mt-auto flex min-h-0 flex-col gap-1.5 pt-2">
          {quiz.answers.map((answer, index) => {
            const active = selectedAnswer === answer.id;
            return (
              <button
                key={answer.id}
                type="button"
                onClick={() => {
                  setSelectedAnswer(answer.id);
                  onSelectQuiz(quiz.id, answer.id);
                }}
                aria-pressed={active}
                className={`group flex min-h-9 w-full shrink-0 items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                  active
                    ? "border-orange-400 bg-zinc-900 text-white shadow-[0_0_0_1px_rgba(249,115,22,.18),0_0_16px_rgba(249,115,22,.12)]"
                    : "border-orange-500/60 bg-[#111110] text-zinc-300 hover:border-orange-300 hover:text-white"
                }`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[9px] font-bold transition ${
                  active
                    ? "border-white bg-white text-zinc-950 shadow-[0_0_12px_rgba(255,255,255,.5)]"
                    : "border-white/80 bg-gradient-to-br from-white via-zinc-200 to-zinc-500 text-zinc-950 shadow-[0_0_10px_rgba(255,255,255,.34)]"
                }`}>
                  {active ? <Check className="h-3 w-3" aria-hidden="true" /> : String.fromCharCode(65 + index)}
                </span>
                <span className="line-clamp-2 min-w-0 flex-1 break-words text-[10px] font-medium leading-snug sm:text-[11px]" title={answer.label}>{answer.label}</span>
              </button>
            );
          })}
          {!quiz.answers.length && <p className="py-2 text-[10px] text-zinc-500">No answers are available for this question yet.</p>}
        </div>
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

  const totalDays = Math.max(0, course.totalDays ?? 0);
  const completedDays = Math.min(totalDays, Math.max(0, course.completedDays ?? 0));
  const progress = totalDays ? Math.round((completedDays / totalDays) * 100) : null;
  const visibleDayCount = Math.min(totalDays || 1, 9);
  const firstVisibleDay = totalDays > visibleDayCount
    ? Math.min(Math.max(1, course.dayNumber - Math.floor(visibleDayCount / 2)), totalDays - visibleDayCount + 1)
    : 1;
  const visibleDays = Array.from({ length: visibleDayCount }, (_, index) => firstVisibleDay + index);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Eyebrow icon={CalendarDays}>Today in your course</Eyebrow>
      <div className="mt-2 flex shrink-0 items-center gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden" role="group" aria-label={`Course progress: ${completedDays} of ${totalDays} days complete`}>
          {visibleDays.map((day) => {
            const isCurrent = day === course.dayNumber;
            const done = day <= completedDays;
            return (
              <span key={day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[8px] font-black ${
                  isCurrent ? "border-white bg-white text-zinc-950 shadow-[0_0_8px_rgba(255,255,255,.18)]" :
                  done ? "border-[#F4CD61]/75 bg-[#F4CD61]/15 text-[#F4CD61]" : "border-white/15 bg-white/[0.03] text-zinc-600"
                }`}>
                  {done && !isCurrent ? <Check className="h-3 w-3" aria-hidden="true" /> : day}
                </span>
                <span className={`h-0.5 w-full rounded-full ${done ? "bg-[#F4CD61]" : "bg-white/10"}`} />
              </span>
            );
          })}
        </div>
        <span className="shrink-0 text-right">
          <span className="block font-mono text-[10px] font-bold tabular-nums text-white">{progress == null ? "—" : `${progress}%`}</span>
          <span className="block text-[8px] uppercase tracking-wide text-zinc-500">{totalDays ? `${completedDays}/${totalDays} days` : "Progress"}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={() => onNavigate(course.route)}
        aria-label={`Preview Day ${course.dayNumber} workout: ${course.title}`}
        className="group mt-2 flex min-h-0 flex-1 items-stretch overflow-hidden rounded-xl border border-white/20 bg-white text-left text-zinc-950 shadow-[0_8px_24px_rgba(0,0,0,.2)] transition hover:border-[#E87B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E87B35]"
      >
        <span className="flex min-w-0 flex-1 flex-col items-start justify-center p-3">
          <span className="text-[8px] font-black uppercase tracking-[0.16em] text-orange-700">Day {course.dayNumber}{course.totalDays ? ` / ${course.totalDays}` : ""}</span>
          <span className="mt-1 line-clamp-2 font-heading text-base font-black uppercase leading-[0.98] sm:text-lg">{course.title}</span>
          <span className="mt-1 text-[10px] font-semibold text-zinc-600">
            {course.durationMinutes != null ? `${course.durationMinutes} min session` : "Today’s workout"}
          </span>
          <span className="mt-2 inline-flex min-h-7 items-center gap-2 rounded-md bg-zinc-950 px-2.5 text-[9px] font-black uppercase text-white">
            <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" /> Preview workout <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </span>
        <span className="relative my-2 mr-2 flex w-[30%] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-900">
          {course.imageUrl ? (
            <img src={course.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
          ) : (
            <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_15%,rgba(249,115,22,.38),transparent_42%),linear-gradient(145deg,#292621,#111)]" />
          )}
          <span className="relative font-heading text-3xl font-black italic tracking-tighter text-white/90">0{course.dayNumber}</span>
        </span>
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
  const [filmOpen, setFilmOpen] = useState(false);
  const film = cohort.latestFilm;
  const youtubeEmbed = film?.youtubeId ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(film.youtubeId)}` : null;
  const hasUpdates = Boolean(cohort.nextWorkout || cohort.latestMessage || film || cohort.status);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0">
        <Eyebrow icon={Users}>Shooting Cohort</Eyebrow>
      </div>
      {hasUpdates ? (
        <div className="mt-1.5 flex shrink-0 flex-col gap-1 overflow-hidden">
          <div className="grid shrink-0 grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate(cohort.route)}
              title={cohort.latestMessage
                ? typeof cohort.latestMessage === "string" ? cohort.latestMessage : cohort.latestMessage.content
                : "Open your cohort messages"}
              className="group relative flex h-24 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
              aria-label={`Open cohort${cohort.unreadMessageCount > 0 ? `, ${cohort.unreadMessageCount} unread messages` : ""}`}
            >
              <span className="relative flex h-[58px] w-[58px] items-center justify-center rounded-full border border-orange-200/90 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 text-zinc-950 shadow-[0_0_17px_rgba(249,115,22,0.42),inset_0_2px_5px_rgba(255,255,255,0.45)] transition group-hover:scale-[1.04]">
                <MessageSquare className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
                {cohort.unreadMessageCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-zinc-950 bg-red-600 px-1 text-[9px] font-black tabular-nums text-white shadow" aria-label={`${cohort.unreadMessageCount} unread messages`}>
                    {cohort.unreadMessageCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-bold leading-tight text-zinc-200">Messages</span>
            </button>
            {film ? (
              <button
                type="button"
                onClick={() => setFilmOpen(true)}
                className="group relative h-24 min-w-0 overflow-hidden rounded-xl border border-white/20 bg-zinc-900 text-left text-white transition hover:border-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                aria-label={`Play coach film: ${film.title}`}
              >
                {film.youtubeId ? (
                  <img src={`https://i.ytimg.com/vi/${encodeURIComponent(film.youtubeId)}/hqdefault.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
                ) : film.mediaUrl ? (
                  <video src={film.mediaUrl} muted preload="metadata" playsInline className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_75%_10%,rgba(255,255,255,.2),transparent_45%),linear-gradient(145deg,#292929,#090909)]">
                    <Film className="h-7 w-7 text-white/75" aria-hidden="true" />
                  </span>
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25" />
                <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="absolute inset-x-2 bottom-2 min-w-0">
                  <span className="block text-[7px] font-black uppercase tracking-[0.16em] text-white/75">Coach film</span>
                  <span className="mt-0.5 block truncate text-[10px] font-bold leading-tight text-white">{film.title}</span>
                </span>
              </button>
            ) : (
              <div className="relative flex h-24 min-w-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.025] text-zinc-500" aria-hidden="true">
                <Film className="h-5 w-5" aria-hidden="true" />
                <span className="absolute inset-x-2 bottom-2 text-center text-[8px] font-bold uppercase tracking-wide">Coach film</span>
              </div>
            )}
          </div>
          {cohort.nextWorkout && (
            <button
              type="button"
              onClick={() => onNavigate(cohort.nextWorkout!.route)}
              aria-label={`Start ${cohort.nextWorkout.title}`}
              className="group flex min-h-[50px] w-full shrink-0 items-center gap-2 overflow-hidden rounded-lg border border-zinc-300 bg-white px-2 text-left text-zinc-950 transition hover:border-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              <span className="flex min-w-0 flex-1 flex-col justify-center">
                <span className="text-[8px] font-black uppercase tracking-[0.12em] text-orange-700">Assigned · {cohort.nextWorkout.dayLabel}</span>
                <span className="mt-0.5 truncate font-heading text-xs font-black uppercase leading-tight">{cohort.nextWorkout.title}</span>
                <span className="mt-0.5 text-[8px] font-semibold text-zinc-600">
                  {cohort.nextWorkout.estimatedDuration != null ? `${cohort.nextWorkout.estimatedDuration} min` : ""}
                  {cohort.nextWorkout.drills?.length ? ` · ${cohort.nextWorkout.drills.length} drills` : ""}
                </span>
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-zinc-950 text-white">
                <Dumbbell className="h-4 w-4" aria-hidden="true" />
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="my-auto flex flex-col items-center px-5 py-4 text-center">
          <Users className="h-5 w-5 text-zinc-600" aria-hidden="true" />
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">Your cohort is ready when you are. New workouts, messages, and coach film will appear here.</p>
        </div>
      )}
      <button
        type="button"
        onClick={() => onNavigate(cohort.route)}
        className="mt-1 inline-flex min-h-8 w-1/2 shrink-0 self-center items-center justify-center gap-1.5 rounded-full border border-orange-200/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3 text-[10px] font-black uppercase tracking-wide text-zinc-950 shadow-[0_0_14px_rgba(249,115,22,0.24)] transition hover:brightness-110 hover:shadow-[0_0_16px_rgba(249,115,22,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200"
      >
        Open Cohort <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
      <Dialog open={filmOpen} onOpenChange={setFilmOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden border border-white/15 bg-black p-3 text-white sm:p-5">
          <DialogTitle className="pr-8 font-heading text-base font-black uppercase">{film?.title ?? "Coach film"}</DialogTitle>
          {youtubeEmbed ? (
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={youtubeEmbed}
                title={film?.title ?? "Coach film"}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : film?.mediaUrl ? (
            <video src={film.mediaUrl} controls autoPlay playsInline preload="metadata" className="max-h-[65dvh] w-full bg-black object-contain" aria-label={film.title} />
          ) : (
            <p className="text-sm text-zinc-400">This coach film is not available yet.</p>
          )}
          {film?.message && <p className="text-sm leading-relaxed text-zinc-300">{film.message}</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
