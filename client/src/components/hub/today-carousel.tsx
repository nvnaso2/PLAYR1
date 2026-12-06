import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Clock3,
  Dumbbell,
  Flame,
  MessageCircle,
  Play,
  Target,
  Trophy,
} from "lucide-react";
import type { Drill } from "@shared/schema";
import type { HubRecommendation } from "@shared/hub-recommendations";

export type HubTodaySlide =
  | { id: string; type: "daily-workout"; drills: Drill[]; durationMinutes: number; loading?: boolean }
  | { id: string; type: "daily-drills"; drills: Drill[]; loading?: boolean }
  | { id: string; type: "recommendation"; recommendation: HubRecommendation }
  | { id: string; type: "coach-prompt"; prompt: string }
  | { id: string; type: "free-shoot" }
  | { id: string; type: "quick-start" };

type Props = {
  userId: string;
  slides: HubTodaySlide[];
  defaultSlideId: string;
  loading: boolean;
  onNavigate: (path: string) => void;
  onRetry: () => void;
};

const recommendationLabels: Record<HubRecommendation["source"], string> = {
  active_program: "Continue your program",
  human_assignment: "Coach-assigned workout",
  coach_p_workout: "Your Coach P workout",
  favorite_workout: "Saved favorite",
  assessment_focus: "Your assessment focus",
  personalized_drill: "Your training focus",
  library_fallback: "Find your next drill",
};

function minutesForDrill(drill: Drill): number {
  return Math.max(1, Math.ceil((drill.duration ?? 8 * 60) / 60));
}

function startDrillPath(drill: Drill): string {
  return `/log?startDrills=${encodeURIComponent(drill.id)}`;
}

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

  const openRecommendation = (recommendation: HubRecommendation) => onNavigate(recommendation.route);

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2.5" aria-label="Personalized training recommendations" data-testid="hub-today-carousel">
      <div className="flex shrink-0 items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.24em] text-orange-300">Today</p>
          <h2 className="mt-0.5 font-heading text-lg font-black uppercase leading-tight tracking-wide text-white">Your next move</h2>
        </div>
        <span className="pb-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-zinc-500">
          Swipe to explore
        </span>
      </div>

      {loading ? (
        <div className="min-h-0 flex-1 animate-pulse rounded-[22px] border border-white/10 bg-white/[0.035]" role="status" aria-label="Loading today's plan" />
      ) : slides.length ? (
        <>
          <div
            ref={viewportRef}
            className="flex min-h-0 flex-1 touch-pan-x snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
            onScroll={selectIndexFromScroll}
            aria-label="Swipe through today's training choices"
            style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
            data-testid="hub-today-slides"
          >
            {slides.map((slide) => (
              <article
                key={slide.id}
                className="flex h-full w-full shrink-0 snap-center flex-col overflow-hidden rounded-[22px] border border-white/15 bg-gradient-to-br from-white/[0.09] via-zinc-950/90 to-black p-4 shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
                aria-label={slide.type === "recommendation" ? recommendationLabels[slide.recommendation.source] : slide.id}
              >
                {slide.type === "daily-workout" && (
                  <DailyWorkoutSlide slide={slide} onNavigate={onNavigate} />
                )}
                {slide.type === "daily-drills" && (
                  <DailyDrillsSlide slide={slide} onNavigate={onNavigate} />
                )}
                {slide.type === "recommendation" && (
                  <RecommendationSlide recommendation={slide.recommendation} onOpen={() => openRecommendation(slide.recommendation)} />
                )}
                {slide.type === "coach-prompt" && (
                  <CoachPromptSlide prompt={slide.prompt} onOpen={() => onNavigate(`/coach-p?prompt=${encodeURIComponent(slide.prompt)}`)} />
                )}
                {slide.type === "free-shoot" && (
                  <FreeShootSlide onOpen={() => onNavigate("/log?freeShoot=1")} />
                )}
                {slide.type === "quick-start" && (
                  <QuickStartSlide onNavigate={onNavigate} />
                )}
              </article>
            ))}
          </div>

          <div className="flex h-3 shrink-0 items-center justify-center gap-1.5" role="tablist" aria-label="Today's choices">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-label={`Show choice ${index + 1} of ${slides.length}`}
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

function DailyWorkoutSlide({ slide, onNavigate }: { slide: Extract<HubTodaySlide, { type: "daily-workout" }>; onNavigate: Props["onNavigate"] }) {
  const startPath = `/log?startDrills=${encodeURIComponent(slide.drills.map((drill) => drill.id).join(","))}`;
  return (
    <>
      <SlideHeader
        icon={Dumbbell}
        label="Built from your profile"
        title="Today's Pro workout"
        detail="A fresh, rules-based session matched to your goals and usual training time."
      />
      <div className="mt-4 min-h-0 flex-1">
        {slide.loading ? (
          <p className="flex h-full items-center justify-center text-sm text-zinc-400" role="status">Building today's workout…</p>
        ) : slide.drills.length ? (
          <ol className="space-y-2.5" aria-label="Today's workout drills">
            {slide.drills.slice(0, 4).map((drill, index) => (
              <li key={drill.id} className="flex items-center gap-3 border-b border-white/10 pb-2.5 last:border-0">
                <span className="font-mono text-xs font-bold text-orange-300">{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-100">{drill.title}</span>
                <span className="shrink-0 text-[10px] text-zinc-500">{minutesForDrill(drill)} min</span>
              </li>
            ))}
            {slide.drills.length > 4 && (
              <li className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">+ {slide.drills.length - 4} more drills</li>
            )}
          </ol>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-semibold text-zinc-200">Today's workout isn't available yet.</p>
            <p className="text-xs text-zinc-500">Open the builder to choose from the current drill catalog.</p>
          </div>
        )}
      </div>
      <div className="mt-3 flex shrink-0 items-center gap-3">
        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-zinc-400">
          <Clock3 className="h-3.5 w-3.5" /> {slide.drills.length ? `${slide.durationMinutes} min · ${slide.drills.length} drills` : `${slide.durationMinutes} min`}
        </span>
        <div className="min-w-0 flex-1">
          <PrimaryButton onClick={() => onNavigate(slide.drills.length ? startPath : "/drills?build=pro")}>
            {slide.drills.length ? "Start workout" : "Open builder"}
          </PrimaryButton>
        </div>
      </div>
    </>
  );
}

function DailyDrillsSlide({ slide, onNavigate }: { slide: Extract<HubTodaySlide, { type: "daily-drills" }>; onNavigate: Props["onNavigate"] }) {
  return (
    <>
      <SlideHeader
        icon={Target}
        label="Daily drill picks"
        title="Two reps picked for you"
        detail="Today's suggestions are selected from your assessment and player profile."
      />
      <div className="mt-4 min-h-0 flex-1">
        {slide.loading ? (
          <p className="flex h-full items-center justify-center text-sm text-zinc-400" role="status">Finding today's drills…</p>
        ) : slide.drills.length ? (
          <div className="divide-y divide-white/10">
            {slide.drills.slice(0, 2).map((drill, index) => (
              <button
                key={drill.id}
                type="button"
                onClick={() => onNavigate(startDrillPath(drill))}
                className="group flex min-h-[76px] w-full items-center gap-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                data-testid={`hub-daily-drill-${index + 1}`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-orange-300/40 bg-orange-500/10 text-orange-200">
                  <span className="font-mono text-xs font-bold">{index + 1}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">{drill.title}</span>
                  <span className="mt-0.5 block text-[10px] capitalize text-zinc-500">{drill.category} · {minutesForDrill(drill)} min</span>
                </span>
                <Play className="h-4 w-4 shrink-0 text-orange-300 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        ) : (
          <p className="flex h-full items-center justify-center text-center text-sm text-zinc-400">
            No suggested drills are available right now.
          </p>
        )}
      </div>
      <div className="mt-3 shrink-0">
        <PrimaryButton onClick={() => onNavigate("/drills")}>Browse drills</PrimaryButton>
      </div>
    </>
  );
}

function RecommendationSlide({ recommendation, onOpen }: { recommendation: HubRecommendation; onOpen: () => void }) {
  const sourceIcons: Record<HubRecommendation["source"], typeof Dumbbell> = {
    active_program: CalendarDays,
    human_assignment: Dumbbell,
    coach_p_workout: MessageCircle,
    favorite_workout: Flame,
    assessment_focus: Target,
    personalized_drill: Target,
    library_fallback: BookOpen,
  };
  return (
    <>
      <SlideHeader
        icon={sourceIcons[recommendation.source]}
        label={recommendationLabels[recommendation.source]}
        title={recommendation.title}
        detail={recommendation.reason}
      />
      <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-zinc-300">{recommendation.description}</p>
      <div className="mt-auto pt-4">
        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
          {recommendation.durationMinutes != null && <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> About {recommendation.durationMinutes} min</span>}
          <span className="ml-auto text-orange-200">{recommendation.actionLabel}</span>
        </div>
        <PrimaryButton onClick={onOpen}>{recommendation.actionLabel}</PrimaryButton>
      </div>
    </>
  );
}

function CoachPromptSlide({ prompt, onOpen }: { prompt: string; onOpen: () => void }) {
  return (
    <>
      <SlideHeader icon={MessageCircle} label="Coach P" title="A question for today" detail="A prompt shaped by your current improvement focus." />
      <blockquote className="mt-5 flex-1 border-l-2 border-orange-400/70 pl-4 font-heading text-lg font-bold leading-snug text-white">
        “{prompt}”
      </blockquote>
      <div className="mt-auto pt-4"><PrimaryButton onClick={onOpen}>Ask Coach P</PrimaryButton></div>
    </>
  );
}

function FreeShootSlide({ onOpen }: { onOpen: () => void }) {
  return (
    <>
      <SlideHeader icon={Trophy} label="Shooting" title="Get your shots in" detail="Open Free Shoot and log a focused shooting session." />
      <div className="mt-5 flex flex-1 items-center justify-center">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-orange-300/30 bg-orange-500/[0.08] shadow-[0_0_38px_rgba(249,115,22,0.12)]">
          <div className="absolute inset-3 rounded-full border border-white/10" />
          <Target className="h-12 w-12 text-orange-300" strokeWidth={1.5} />
        </div>
      </div>
      <div className="mt-auto"><PrimaryButton onClick={onOpen}>Open Free Shoot</PrimaryButton></div>
    </>
  );
}

function QuickStartSlide({ onNavigate }: { onNavigate: Props["onNavigate"] }) {
  return (
    <>
      <SlideHeader icon={BarChart3} label="When you're ready" title="Start training your way" detail="Choose a workout, explore the drill library, or check your progress." />
      <div className="mt-5 grid flex-1 content-center gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate("/log?workoutChoice=1")}
          className="flex min-h-12 items-center justify-between border-b border-white/10 px-1 text-left text-sm font-bold text-white transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <span className="inline-flex items-center gap-2"><Dumbbell className="h-4 w-4 text-orange-300" /> Start a workout</span>
          <ArrowRight className="h-4 w-4 text-zinc-500" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/drills")}
          className="flex min-h-12 items-center justify-between border-b border-white/10 px-1 text-left text-sm font-bold text-white transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4 text-orange-300" /> Browse the drill library</span>
          <ArrowRight className="h-4 w-4 text-zinc-500" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/progress")}
          className="flex min-h-12 items-center justify-between px-1 text-left text-sm font-bold text-white transition hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
        >
          <span className="inline-flex items-center gap-2"><BarChart3 className="h-4 w-4 text-orange-300" /> View your dashboard</span>
          <ArrowRight className="h-4 w-4 text-zinc-500" />
        </button>
      </div>
      <p className="shrink-0 text-[10px] leading-relaxed text-zinc-500">Your training stats stay on the Dashboard.</p>
    </>
  );
}
