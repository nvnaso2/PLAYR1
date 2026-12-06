import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Dumbbell,
  Flame,
  MessageCircle,
  Radar,
  Target,
} from "lucide-react";
import type { Drill, Workout } from "@shared/schema";
import type { HubRecommendation } from "@shared/hub-recommendations";

export type HubTodaySlide =
  | { id: string; type: "game-insights" }
  | { id: string; type: "courses"; recommendation: HubRecommendation | null }
  | { id: string; type: "favorite-workouts"; workouts: Workout[] }
  | { id: string; type: "favorite-drills"; drills: Drill[] }
  | { id: string; type: "shooting-cohort" }
  | { id: string; type: "coach-prompt"; prompt: string };

type Props = {
  userId: string;
  slides: HubTodaySlide[];
  defaultSlideId: string;
  loading: boolean;
  onNavigate: (path: string) => void;
  onRetry: () => void;
};

export function HubTodayCarousel({ userId, slides, defaultSlideId, loading, onNavigate, onRetry }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const initializedScrollRef = useRef(false);
  const storageKey = `playr1-hub-today-slide:${userId}`;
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
    try {
      setActiveSlideId(localStorage.getItem(storageKey) ?? defaultSlideId);
    } catch {
      setActiveSlideId(defaultSlideId);
    }
    initializedScrollRef.current = false;
  }, [storageKey]);

  useEffect(() => {
    if (!slides.length) return;
    const viewport = viewportRef.current;
    if (!viewport || !viewport.clientWidth) return;

    const targetIndex = selectedSlideIndex >= 0
      ? selectedSlideIndex
      : Math.max(0, slides.findIndex((slide) => slide.id === defaultSlideId));
    if (selectedSlideIndex < 0) setActiveSlideId(slides[targetIndex].id);
    if (!initializedScrollRef.current || selectedSlideIndex < 0) {
      viewport.scrollTo({
        left: targetIndex * viewport.clientWidth,
        behavior: initializedScrollRef.current ? "smooth" : "auto",
      });
      initializedScrollRef.current = true;
    }
  }, [activeSlideId, defaultSlideId, selectedSlideIndex, slideIdsKey, slides]);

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

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="Personalized Hub carousel" data-testid="hub-today-carousel">
      {loading ? (
        <div className="min-h-0 flex-1 animate-pulse rounded-[22px] border border-white/10 bg-white/[0.035]" role="status" aria-label="Loading Hub options" />
      ) : slides.length ? (
        <>
          <div
            ref={viewportRef}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
            onScroll={selectIndexFromScroll}
            aria-label="Swipe through Hub options"
            style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
            data-testid="hub-today-slides"
          >
            {slides.map((slide) => (
              <article
                key={slide.id}
                className="flex h-full w-full shrink-0 snap-center flex-col overflow-hidden rounded-[22px] border border-white/15 bg-gradient-to-br from-white/[0.09] via-zinc-950/90 to-black p-3 shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
                aria-label={slide.id}
              >
                {slide.type === "game-insights" && (
                  <ActionSlide
                    icon={Radar}
                    label="Game Insights"
                    title="Know your next edge"
                    detail="Open your skill diagnostics and find a focused next step."
                    action="Open Game Insights"
                    onOpen={() => onNavigate("/lead-magnets")}
                  />
                )}
                {slide.type === "courses" && (
                  <CoursesSlide recommendation={slide.recommendation} onNavigate={onNavigate} />
                )}
                {slide.type === "favorite-workouts" && (
                  <FavoriteWorkoutsSlide workouts={slide.workouts} onNavigate={onNavigate} />
                )}
                {slide.type === "favorite-drills" && (
                  <FavoriteDrillsSlide drills={slide.drills} onNavigate={onNavigate} />
                )}
                {slide.type === "shooting-cohort" && (
                  <ActionSlide
                    icon={Target}
                    label="Shooting Cohort"
                    title="Train with the cohort"
                    detail="Continue your focused shooting work and stay connected with your cohort."
                    action="Open Shooting Cohort"
                    onOpen={() => onNavigate("/shooting-cohort")}
                  />
                )}
                {slide.type === "coach-prompt" && (
                  <CoachPromptSlide prompt={slide.prompt} onOpen={() => onNavigate(`/coach-p?prompt=${encodeURIComponent(slide.prompt)}`)} />
                )}
              </article>
            ))}
          </div>

          <div className="flex h-3 shrink-0 items-center justify-center gap-1.5 pt-1" role="tablist" aria-label="Personalized Hub pages">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-label={`Show page ${index + 1} of ${slides.length}`}
                aria-selected={index === activeIndex}
                onClick={() => goToSlide(slide.id)}
                className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 ${
                  index === activeIndex ? "w-5 bg-orange-400 shadow-[0_0_9px_rgba(251,146,60,0.38)]" : "w-1.5 bg-white/30 hover:bg-white/60"
                }`}
                data-testid={`hub-today-indicator-${index}`}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-[22px] border border-white/10 bg-white/[0.035] p-5 text-center">
          <p className="text-sm text-zinc-400">We couldn’t load your personalized plan.</p>
          <div className="w-full max-w-xs"><PrimaryButton onClick={onRetry}>Retry</PrimaryButton></div>
        </div>
      )}
    </section>
  );
}

function SlideHeader({
  icon: Icon,
  label,
  title,
  detail,
}: {
  icon: typeof Dumbbell;
  label: string;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.17em] text-orange-300">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <h3 className="mt-2 line-clamp-2 font-heading text-xl font-black uppercase leading-tight tracking-wide text-white">{title}</h3>
      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-300">{detail}</p>
    </div>
  );
}

function PrimaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-300 via-orange-500 to-orange-600 px-4 text-xs font-black uppercase tracking-wide text-black shadow-[0_4px_18px_rgba(249,115,22,0.24)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 active:scale-[0.99]"
    >
      {children}
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}

function ActionSlide({
  icon,
  label,
  title,
  detail,
  action,
  onOpen,
}: {
  icon: typeof Dumbbell;
  label: string;
  title: string;
  detail: string;
  action: string;
  onOpen: () => void;
}) {
  return (
    <>
      <SlideHeader icon={icon} label={label} title={title} detail={detail} />
      <div className="mt-auto pt-4"><PrimaryButton onClick={onOpen}>{action}</PrimaryButton></div>
    </>
  );
}

function CoursesSlide({ recommendation, onNavigate }: {
  recommendation: HubRecommendation | null;
  onNavigate: Props["onNavigate"];
}) {
  if (!recommendation) {
    return (
      <ActionSlide
        icon={CalendarDays}
        label="Courses"
        title="Explore training programs"
        detail="Choose a structured plan and continue at your own pace."
        action="Browse Courses"
        onOpen={() => onNavigate("/programs")}
      />
    );
  }

  return (
    <>
      <SlideHeader icon={CalendarDays} label="Courses" title={recommendation.title} detail={recommendation.reason} />
      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-300">{recommendation.description}</p>
      <div className="mt-auto pt-3">
        <PrimaryButton onClick={() => onNavigate(recommendation.route)}>Continue Course</PrimaryButton>
      </div>
    </>
  );
}

function FavoriteWorkoutsSlide({ workouts, onNavigate }: {
  workouts: Workout[];
  onNavigate: Props["onNavigate"];
}) {
  return (
    <>
      <SlideHeader
        icon={Flame}
        label="Favorite Workouts"
        title="Pick up where you left off"
        detail="Your saved sessions are ready to start again."
      />
      <div className="mt-2 min-h-0 flex-1 divide-y divide-white/10 overflow-hidden">
        {workouts.slice(0, 2).map((workout) => (
          <button
            key={workout.id}
            type="button"
            onClick={() => onNavigate(`/log?workoutId=${encodeURIComponent(workout.id)}`)}
            className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <Dumbbell className="h-4 w-4 shrink-0 text-orange-300" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{workout.name}</span>
            {workout.estimatedDuration != null && (
              <span className="shrink-0 text-[10px] text-zinc-500">{workout.estimatedDuration} min</span>
            )}
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" />
          </button>
        ))}
      </div>
    </>
  );
}

function FavoriteDrillsSlide({ drills, onNavigate }: {
  drills: Drill[];
  onNavigate: Props["onNavigate"];
}) {
  return (
    <>
      <SlideHeader
        icon={Target}
        label="Favorite Drills"
        title="Get back to a saved drill"
        detail="Choose one of your favorites to start a session."
      />
      <div className="mt-2 min-h-0 flex-1 divide-y divide-white/10 overflow-hidden">
        {drills.slice(0, 2).map((drill) => (
          <button
            key={drill.id}
            type="button"
            onClick={() => onNavigate(`/log?startDrills=${encodeURIComponent(drill.id)}`)}
            className="flex min-h-12 w-full items-center gap-3 py-2.5 text-left transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            <Target className="h-4 w-4 shrink-0 text-orange-300" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{drill.title}</span>
            {drill.duration != null && (
              <span className="shrink-0 text-[10px] text-zinc-500">{Math.max(1, Math.ceil(drill.duration / 60))} min</span>
            )}
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" />
          </button>
        ))}
      </div>
    </>
  );
}

function CoachPromptSlide({ prompt, onOpen }: { prompt: string; onOpen: () => void }) {
  return (
    <>
      <SlideHeader icon={MessageCircle} label="Coach P" title="Start a conversation" detail="A prompt shaped by your current improvement focus." />
      <blockquote className="mt-3 flex-1 border-l-2 border-orange-400/70 pl-4 font-heading text-lg font-bold leading-snug text-white">
        “{prompt}”
      </blockquote>
      <div className="mt-auto pt-3"><PrimaryButton onClick={onOpen}>Ask Coach P</PrimaryButton></div>
    </>
  );
}
