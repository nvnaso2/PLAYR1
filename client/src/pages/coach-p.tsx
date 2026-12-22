import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useLocation, useSearch } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Loader2, Menu, MessageSquarePlus, Pencil, Pin, PinOff, Square, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { countSavedWorkouts, getSavedWorkoutLimit, isAtSavedWorkoutLimit } from "@shared/workout-limits";
import {
  getCoachPQuotaLabel,
  getCoachPSendDecision,
  isCoachPRequestCancelled,
  removeTrailingCoachPAssistantDraft,
  replaceCoachPEditedTurn,
} from "@shared/coach-p-chat-controls";
import { CoachPIcon } from "@/components/coach-p-icon";
import {
  getCurrentStarterPrompts,
  getNextStarterPrompts,
  STARTER_PROMPTS,
  type VisibleStarterPrompt,
} from "@/lib/coach-p-starter-prompts";
import { COACH_P_QUESTION_BANK, getCoachPromptForVisit } from "@/lib/coach-p-hub-prompts";
import { track } from "@/lib/track";
import { getActiveCoachPConversationId, setActiveCoachPConversationId } from "@/lib/coach-p-session";
import { DrillCard } from "@/components/drill-card";
import { WorkoutPreviewCard as AppWorkoutPreviewCard } from "@/components/workout-preview-card";
import { WorkoutPreviewDialog } from "@/components/workout-preview-dialog";
import type { WorkoutCoverDrill } from "@/components/workout-cover";
import type { Drill } from "@shared/schema";
import { findCoachPDrillMentions, findCoachPDrillTitleLine } from "@/lib/coach-p-drill-references";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  workoutPreview?: CoachPWorkoutPreview | null;
};

type CoachPUsage = {
  used: number;
  limit: number | null;
  remaining: number | null;
};

type SubscriptionState = {
  plan: "free" | "pro" | "pro-infinity";
  coachP: CoachPUsage;
};

type ProjectBuilderPrompt = {
  question: string;
  options: Array<{ label: string; value: string }>;
};

type CoachPWorkoutDrillPreview = {
  drillId: string;
  title: string;
  durationMinutes: number;
  sets: number | null;
  reps: number | null;
  coachingNotes: string;
  coverDrill?: WorkoutCoverDrill;
};

type CoachPWorkoutPreview = {
  name: string;
  purpose: string;
  selectionRationale: string;
  successMeasure: string;
  estimatedDuration: number;
  drills: CoachPWorkoutDrillPreview[];
};

type CoachPWorkoutIntakeOption = {
  label: string;
  value: string;
};

type CoachPWorkoutIntakeQuestion = {
  id: "durationMinutes" | "setting" | "primaryFocus" | "secondaryFocuses";
  question: string;
  selection: "single" | "multiple";
  options: CoachPWorkoutIntakeOption[];
  minSelections?: number;
  maxSelections?: number;
};

type CoachPWorkoutIntake = {
  intro: string;
  questions: CoachPWorkoutIntakeQuestion[];
};

type CoachPWorkoutAnswers = {
  durationMinutes: number;
  setting: "solo" | "partner" | "group";
  primaryFocus: string;
  secondaryFocuses: string[];
};

type CoachPProfileInsightContext = {
  profile: {
    currentSituation: string;
    primaryGoal: string;
    positions: string[];
    experienceYears: string;
    skillRankings: Record<string, string>;
    trainingDaysPerPeriod: number | null;
    frequencyUnit: string;
    sessionLengthMinutes: number | null;
  };
  baseline: {
    completed: boolean;
    threes?: { makes: number; attempts: number };
    midrange?: { makes: number; attempts: number };
    freeThrows?: { makes: number; attempts: number };
  };
};

type CoachPStreamResult = {
  message: string;
  coachP: CoachPUsage;
  conversationId: string;
  projectReady?: boolean;
  projectPrompt?: ProjectBuilderPrompt | null;
  workoutPreview?: CoachPWorkoutPreview | null;
  workoutIntake?: CoachPWorkoutIntake | null;
  profileWorkoutBuilder?: boolean;
};

type SavedConversation = {
  id: string;
  title: string;
  messageCount: number;
  summary: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  pinned?: boolean;
};

function WorkoutPreviewCard({
  preview,
  answers,
  savedWorkoutId,
  isSaving,
  canSave,
  saveLimitReached,
  onSave,
  onUpgrade,
  onStart,
  onAdjustAnswers,
  canStartWithoutSaving = false,
  showAdjustAnswers = true,
  showHubAction = false,
  onOpenHub,
}: {
  preview: CoachPWorkoutPreview;
  answers: CoachPWorkoutAnswers | null;
  savedWorkoutId: string | null;
  isSaving: boolean;
  canSave: boolean;
  saveLimitReached: boolean;
  onSave: () => void;
  onUpgrade: () => void;
  onStart: () => void;
  onAdjustAnswers: () => void;
  canStartWithoutSaving?: boolean;
  showAdjustAnswers?: boolean;
  showHubAction?: boolean;
  onOpenHub?: () => void;
}) {
  const [showFullRationale, setShowFullRationale] = useState(false);
  const settingLabel = answers?.setting === "partner"
    ? "Partner"
    : answers?.setting === "group"
      ? "Small group"
      : "Solo";

  return (
    <div className="ml-12 w-[calc(100%-3rem)] max-w-[540px] overflow-hidden rounded-[20px] border border-orange-400/25 bg-gradient-to-b from-orange-500/[0.10] via-zinc-950 to-zinc-950 shadow-[0_14px_36px_rgba(249,115,22,0.10)]" data-testid="card-coach-p-workout-preview">
      <div className="border-b border-white/[0.07] px-4 pb-4 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <CoachPIcon />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Coach P session</p>
              <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-white">{preview.name}</h2>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-orange-300/25 bg-orange-400/10 px-2 py-0.5 text-[11px] font-semibold text-orange-100">
            {preview.estimatedDuration} min
          </span>
        </div>
        <p className="mt-2 line-clamp-2 max-w-[54ch] text-xs leading-5 text-zinc-300">{preview.purpose}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-zinc-400">
          <span>{preview.drills.length} drills</span>
          <span className="text-zinc-700">/</span>
          <span>{preview.estimatedDuration} min</span>
          <span className="text-zinc-700">/</span>
          <span>{settingLabel}</span>
        </div>
      </div>
      <div className="px-4 py-4">
        <div className="rounded-xl border border-orange-300/15 bg-orange-300/[0.05] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-200">Why this session</p>
            {preview.selectionRationale.trim() && (
              <button
                type="button"
                onClick={() => setShowFullRationale((current) => !current)}
                className="shrink-0 text-[11px] font-medium text-orange-300 transition-colors hover:text-orange-100"
                aria-expanded={showFullRationale}
                data-testid="button-coach-p-rationale-toggle"
              >
                {showFullRationale ? "Read less" : "Read more"}
              </button>
            )}
          </div>
          <p className={`mt-1 text-xs leading-5 text-orange-50/90 ${showFullRationale ? "" : "line-clamp-2"}`}>{preview.selectionRationale}</p>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Session plan</p>
          </div>
          <div className="space-y-1.5">
            {preview.drills.map((drill, index) => (
              <div key={`${drill.drillId}-${index}`} className="rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-orange-400/25 bg-orange-400/10 text-[10px] font-bold text-orange-200">
                    {index + 1}
                  </span>
                  <p className="min-w-0 flex-1 truncate text-xs font-semibold text-zinc-100">{drill.title}</p>
                  <span className="shrink-0 text-[11px] font-medium text-orange-200">{drill.durationMinutes} min</span>
                </div>
                <div className="ml-9 mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
                  {(drill.sets || drill.reps) && (
                    <span>{drill.sets ? `${drill.sets} sets` : ""}{drill.sets && drill.reps ? " · " : ""}{drill.reps ? `${drill.reps} reps` : ""}</span>
                  )}
                  {drill.coachingNotes && (
                    <details className="group">
                      <summary className="cursor-pointer list-none text-orange-300/80 transition-colors group-open:text-orange-200 hover:text-orange-200">
                        <span className="group-open:hidden">Coach P cue</span>
                        <span className="hidden group-open:inline">Hide cue</span>
                      </summary>
                      <p className="mt-1 max-w-[48ch] text-[11px] leading-4 text-zinc-400">{drill.coachingNotes}</p>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 border-l-2 border-emerald-400/60 pl-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">Today’s win</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-zinc-300">{preview.successMeasure}</p>
        </div>
        {showHubAction && (
          <p className="mt-4 text-xs leading-5 text-zinc-400">
            Keep chatting with Coach P, save this workout to train, or preview your onboarding Hub.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {showAdjustAnswers ? (
            <button
              type="button"
              onClick={onAdjustAnswers}
              className="text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-200"
              data-testid="button-coach-p-adjust-workout"
            >
              Adjust answers
            </button>
          ) : <span />}
          {savedWorkoutId ? (
            <Button size="sm" onClick={onStart} className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.2)] hover:bg-orange-400" data-testid="button-coach-p-start-workout">
              Start workout <ChevronRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : canStartWithoutSaving ? (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={onStart} className="h-8 border-white/20 bg-transparent px-3 text-xs font-semibold text-zinc-100 hover:bg-white/[0.08] hover:text-white" data-testid="button-coach-p-start-unsaved-workout">
                Start now <ChevronRight className="ml-1.5 h-4 w-4" />
              </Button>
              {saveLimitReached ? (
                <Button size="sm" onClick={onUpgrade} className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.2)] hover:bg-orange-400" data-testid="button-coach-p-upgrade-save-limit">
                  Upgrade to Pro <ChevronRight className="ml-1.5 h-4 w-4" />
                </Button>
              ) : (
                <Button size="sm" onClick={onSave} disabled={isSaving || !canSave} className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.2)] hover:bg-orange-400" data-testid="button-coach-p-save-workout">
                  {isSaving ? "Saving workout..." : canSave ? "Save workout" : "Checking saves..."} <ChevronRight className="ml-1.5 h-4 w-4" />
                </Button>
              )}
            </div>
          ) : saveLimitReached ? (
            <Button size="sm" onClick={onUpgrade} className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.2)] hover:bg-orange-400" data-testid="button-coach-p-upgrade-save-limit">
              Upgrade to Pro <ChevronRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button size="sm" onClick={onSave} disabled={isSaving || !canSave} className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.2)] hover:bg-orange-400" data-testid="button-coach-p-save-workout">
              {isSaving ? "Saving workout..." : canSave ? "Save workout" : "Checking saves..."} <ChevronRight className="ml-1.5 h-4 w-4" />
            </Button>
          )}
        </div>
        {showHubAction && onOpenHub && (
          <Button
            type="button"
            variant="outline"
            onClick={onOpenHub}
            className="mt-2 h-9 w-full border-white/10 bg-white/[0.03] text-xs text-zinc-200 hover:bg-white/[0.07] hover:text-white"
            data-testid="button-coach-p-open-onboarding-hub"
          >
            Preview your onboarding Hub <ChevronRight className="ml-1.5 h-4 w-4" />
          </Button>
        )}
        {savedWorkoutId && (
          <p className="mt-3 text-xs text-emerald-300" role="status" data-testid="status-coach-p-workout-saved">
            Saved to Training Log · Saved Workouts.
          </p>
        )}
      </div>
    </div>
  );
}

function CoachPProfileWorkoutCard({
  preview,
  savedWorkoutId,
  isSaving,
  canSave,
  saveLimitReached,
  onSave,
  onUpgrade,
  onStart,
}: {
  preview: CoachPWorkoutPreview;
  savedWorkoutId: string | null;
  isSaving: boolean;
  canSave: boolean;
  saveLimitReached: boolean;
  onSave: () => void;
  onUpgrade: () => void;
  onStart: () => void;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const drills = preview.drills.flatMap((drill) => drill.coverDrill ? [drill.coverDrill] : []);
  const workout = {
    name: preview.name,
    description: preview.purpose,
    number: "01",
    estimatedDuration: preview.estimatedDuration,
    drills,
    coachingNotesLabel: "Why it helps",
  };

  return (
    <>
      <div className="ml-12 w-[calc(100%-3rem)] max-w-[250px]" data-testid="card-coach-p-workout-preview">
        <AppWorkoutPreviewCard
          name={workout.name}
          description={preview.purpose}
          number={workout.number}
          estimatedDuration={workout.estimatedDuration}
          drills={drills}
          className="w-full"
          articleTestId="card-coach-p-workout-cover"
          startTestId="button-coach-p-preview-workout"
          startAriaLabel="Preview custom workout"
          startLabel="Preview"
          onStart={() => setPreviewOpen(true)}
          footerActions={(
            <>
              {savedWorkoutId ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300" role="status">
                  <Check className="h-3 w-3" /> Saved
                </span>
              ) : saveLimitReached ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onUpgrade}
                  className="h-7 border-orange-500/50 px-1.5 text-[10px] font-bold text-orange-200 hover:bg-orange-500/10 hover:text-white"
                  data-testid="button-coach-p-upgrade-save-limit"
                >
                  Upgrade
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onSave}
                  disabled={isSaving || !canSave}
                  className="h-7 px-1.5 text-[10px] font-bold text-zinc-200 hover:bg-white/10 hover:text-white"
                  data-testid="button-coach-p-save-workout"
                >
                  {isSaving ? "Saving…" : canSave ? "Save" : "Checking…"}
                </Button>
              )}
            </>
          )}
        />
        {savedWorkoutId && (
          <p className="mt-1 text-[10px] text-emerald-300" data-testid="status-coach-p-workout-saved">
            Saved to Training Log · Saved Workouts.
          </p>
        )}
      </div>
      <WorkoutPreviewDialog
        workout={workout}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        onStart={() => {
          setPreviewOpen(false);
          onStart();
        }}
      />
    </>
  );
}

function WorkoutIntakeCard({
  intake,
  initialAnswers,
  isSubmitting,
  onSubmit,
}: {
  intake: CoachPWorkoutIntake;
  initialAnswers?: CoachPWorkoutAnswers | null;
  isSubmitting: boolean;
  onSubmit: (answers: CoachPWorkoutAnswers) => void;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<CoachPWorkoutAnswers>>(initialAnswers ?? {});
  const question = intake.questions[activeStep];
  if (!question) return null;
  const selected = question.id === "durationMinutes"
    ? (answers.durationMinutes == null ? [] : [String(answers.durationMinutes)])
    : question.id === "setting"
      ? (answers.setting ? [answers.setting] : [])
      : question.id === "primaryFocus"
        ? (answers.primaryFocus ? [answers.primaryFocus] : [])
        : answers.secondaryFocuses ?? [];
  const canContinue = question.selection === "multiple"
    ? selected.length === (question.minSelections ?? 2)
    : selected.length === 1;
  const isLastStep = activeStep === intake.questions.length - 1;
  const progress = ((activeStep + 1) / intake.questions.length) * 100;
  const optionLabel = (questionId: CoachPWorkoutIntakeQuestion["id"], value: string) =>
    intake.questions.find((item) => item.id === questionId)?.options.find((option) => option.value === value)?.label ?? value;
  const choose = (value: string) => {
    if (question.id === "durationMinutes") {
      setAnswers((current) => ({ ...current, durationMinutes: Number(value) }));
    } else if (question.id === "setting") {
      setAnswers((current) => ({ ...current, setting: value as CoachPWorkoutAnswers["setting"] }));
    } else if (question.id === "primaryFocus") {
      setAnswers((current) => ({
        ...current,
        primaryFocus: value,
        secondaryFocuses: (current.secondaryFocuses ?? []).filter((focus) => focus !== value),
      }));
    } else {
      setAnswers((current) => {
        const currentValues = current.secondaryFocuses ?? [];
        if (currentValues.includes(value)) return { ...current, secondaryFocuses: currentValues.filter((focus) => focus !== value) };
        if (currentValues.length >= (question.maxSelections ?? 2)) return current;
        return { ...current, secondaryFocuses: [...currentValues, value] };
      });
    }
  };
  const goBack = () => setActiveStep((current) => Math.max(0, current - 1));
  const goNext = () => {
    if (!canContinue || isSubmitting) return;
    if (!isLastStep) {
      setActiveStep((current) => Math.min(intake.questions.length - 1, current + 1));
      return;
    }
    if (
      answers.durationMinutes == null
      || !answers.setting
      || !answers.primaryFocus
      || !answers.secondaryFocuses
      || answers.secondaryFocuses.length !== 2
    ) return;
    onSubmit({
      durationMinutes: answers.durationMinutes,
      setting: answers.setting,
      primaryFocus: answers.primaryFocus,
      secondaryFocuses: answers.secondaryFocuses,
    });
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" && activeStep > 0) {
      event.preventDefault();
      goBack();
    } else if (event.key === "ArrowRight" && canContinue && !isLastStep) {
      event.preventDefault();
      goNext();
    }
  };

  return (
    <div className="ml-12 w-[calc(100%-3rem)] max-w-[540px] overflow-hidden rounded-[20px] border border-orange-400/25 bg-gradient-to-b from-orange-500/[0.10] via-zinc-950 to-zinc-950 shadow-[0_14px_36px_rgba(249,115,22,0.10)] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60" aria-label="Workout preferences" data-testid="card-coach-p-workout-intake" onKeyDown={handleKeyDown} tabIndex={0}>
      <div className="border-b border-white/[0.07] px-4 pb-3.5 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <CoachPIcon />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Build my workout</p>
              <p className="mt-0.5 text-xs text-zinc-400">Set the session. Coach P handles the rest.</p>
            </div>
          </div>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-500">{String(activeStep + 1).padStart(2, "0")} / {String(intake.questions.length).padStart(2, "0")}</span>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuemin={1} aria-valuemax={intake.questions.length} aria-valuenow={activeStep + 1}>
          <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300 transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="px-4 pb-4 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Step {activeStep + 1}</p>
        <h2 className="mt-1 max-w-[28ch] text-xl font-semibold leading-tight tracking-tight text-white">{question.question}</h2>
        <p className="mt-1 text-xs text-zinc-500">
          {question.selection === "multiple" ? `Choose ${question.minSelections ?? 2}` : "Choose one"}
        </p>
        <div className={`mt-4 ${question.id === "primaryFocus" || question.id === "secondaryFocuses" ? "grid gap-2 sm:grid-cols-2" : "space-y-2"}`}>
          {question.options
            .filter((option) => question.id !== "secondaryFocuses" || option.value !== answers.primaryFocus)
            .map((option) => {
              const isSelected = selected.includes(option.value);
              const isAtLimit = question.selection === "multiple"
                && selected.length >= (question.maxSelections ?? 2)
                && !isSelected;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => choose(option.value)}
                  disabled={isAtLimit || isSubmitting}
                  className={`group flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/80 disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected
                      ? "border-orange-300/80 bg-orange-400/15 text-orange-50 shadow-[0_0_22px_rgba(249,115,22,0.10)]"
                      : "border-white/[0.09] bg-black/20 text-zinc-300 hover:border-orange-400/50 hover:bg-orange-500/[0.08]"
                  }`}
                  data-testid={`button-workout-intake-${question.id}-${option.value}`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                    isSelected ? "border-orange-300 bg-orange-400 text-zinc-950" : "border-zinc-700 text-transparent group-hover:border-orange-400/60"
                  }`}>
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span className="flex-1 text-xs font-medium">{option.label}</span>
                </button>
              );
            })}
        </div>
        {isLastStep && canContinue && (
          <div className="mt-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Your session</p>
            <p className="mt-1 text-xs leading-4 text-zinc-300">
              {answers.durationMinutes} min <span className="text-zinc-700">·</span> {answers.setting ? optionLabel("setting", answers.setting) : ""} <span className="text-zinc-700">·</span> {answers.primaryFocus ? optionLabel("primaryFocus", answers.primaryFocus) : ""}
            </p>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            disabled={activeStep === 0 || isSubmitting}
            className="inline-flex items-center gap-1 rounded-lg px-1 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-30"
            data-testid="button-coach-p-intake-back"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          <Button
            type="button"
            size="sm"
            disabled={!canContinue || isSubmitting}
            onClick={goNext}
            className="h-8 bg-orange-500 px-3 text-xs font-semibold text-black shadow-[0_8px_20px_rgba(249,115,22,0.18)] hover:bg-orange-400 disabled:bg-orange-500/40"
            data-testid="button-coach-p-submit-preferences"
          >
            {isSubmitting ? "Building workout..." : isLastStep ? "Build workout" : "Continue"} <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function inlineCoachPText(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index} className="font-semibold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index} className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[0.9em] text-orange-200">{part.slice(1, -1)}</code>;
    }
    return <span key={index}>{part}</span>;
  });
}

function CoachPResponse({
  content,
  drills,
  conversationId,
  isStreaming,
}: {
  content: string;
  drills: Drill[];
  conversationId: string | null;
  isStreaming: boolean;
}) {
  const lines = content.replace(/\r/g, "").split("\n");
  type DrillBlock = { type: "drill"; drill: Drill; details: string[] };
  const blocks: Array<
    | { type: "paragraph"; lines: string[] }
    | { type: "bullet" | "numbered"; items: string[] }
    | { type: "heading" | "callout"; text: string }
    | { type: "table"; headers: string[]; rows: string[][] }
    | { type: "image"; alt: string; src: string }
    | DrillBlock
  > = [];
  let paragraph: string[] = [];
  let listType: "bullet" | "numbered" | null = null;
  let listItems: string[] = [];
  let tableRows: string[][] = [];
  let activeDrillBlock: DrillBlock | null = null;
  const renderedDrillIds = new Set<string>();

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", lines: paragraph });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (listType && listItems.length) blocks.push({ type: listType, items: listItems });
    listType = null;
    listItems = [];
  };
  const flushTable = () => {
    if (tableRows.length > 1) {
      blocks.push({ type: "table", headers: tableRows[0], rows: tableRows.slice(1) });
    } else if (tableRows.length === 1) {
      paragraph.push(tableRows[0].join(" · "));
    }
    tableRows = [];
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      flushTable();
      flushParagraph();
      flushList();
      return;
    }
    const drill = findCoachPDrillTitleLine(line, drills);
    if (drill) {
      flushTable();
      flushParagraph();
      flushList();
      const drillBlock: DrillBlock = { type: "drill", drill, details: [] };
      blocks.push(drillBlock);
      renderedDrillIds.add(drill.id);
      activeDrillBlock = drillBlock;
      return;
    }
    const detailLine = line.replace(/^(?:[-•*]\s+|\d+[.)]\s+)/, "");
    const drillDetail = detailLine.match(/^(?:Why it helps(?: your (?:role|goal))?|Role impact|Player-goal connection|Game-like upgrade|Game-like|Coach P cue|Coach(?:'s|’s) cue|Cues?|Target|Goal):\s*(.+)$/i);
    if (activeDrillBlock && drillDetail) {
      activeDrillBlock.details.push(detailLine);
      return;
    }
    activeDrillBlock = null;
    const markdownTableRow = line.startsWith("|") && line.includes("|");
    if (markdownTableRow) {
      flushParagraph();
      flushList();
      const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
      if (cells.length > 1 && !cells.every((cell) => /^:?-{3,}:?$/.test(cell))) tableRows.push(cells);
      return;
    }
    flushTable();
    const image = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/i);
    if (image) {
      flushParagraph();
      flushList();
      blocks.push({ type: "image", alt: image[1] || "Coach P visual", src: image[2] });
      return;
    }
    const heading = line.match(/^#{1,3}\s+(.+)$/)
      || line.match(/^\*\*(.+)\*\*$/)
      || (line.length <= 70 && (line.endsWith(":") || /^[A-Z][^.!?]{3,58}$/.test(line))
        ? [line, line.replace(/:$/, "")]
        : null);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", text: heading[1] });
      return;
    }
    const callout = line.match(/^(Key takeaway|Next step|Coach(?:'s|’s) cue|Try this):\s*(.+)$/i);
    if (callout) {
      flushParagraph();
      flushList();
      blocks.push({ type: "callout", text: `${callout[1]}: ${callout[2]}` });
      return;
    }
    const bullet = line.match(/^[-•*]\s+(.+)$/);
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (bullet || numbered) {
      flushParagraph();
      const nextType = bullet ? "bullet" : "numbered";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((bullet ?? numbered)![1]);
      return;
    }
    flushList();
    paragraph.push(line);
  });
  flushTable();
  flushParagraph();
  flushList();

  const blocksWithDrillCards: typeof blocks = [];
  const blockText = (block: (typeof blocks)[number]) => {
    if (block.type === "paragraph") return block.lines.join("\n");
    if (block.type === "bullet" || block.type === "numbered") return block.items.join("\n");
    if (block.type === "heading" || block.type === "callout") return block.text;
    return "";
  };
  for (const block of blocks) {
    blocksWithDrillCards.push(block);
    const inlineDrills = findCoachPDrillMentions(blockText(block), drills);
    for (const drill of inlineDrills) {
      if (renderedDrillIds.has(drill.id)) continue;
      renderedDrillIds.add(drill.id);
      blocksWithDrillCards.push({ type: "drill", drill, details: [] });
    }
  }
  for (const drill of findCoachPDrillMentions(content, drills)) {
    if (renderedDrillIds.has(drill.id)) continue;
    renderedDrillIds.add(drill.id);
    blocksWithDrillCards.push({ type: "drill", drill, details: [] });
  }

  return (
    <div className="space-y-6 text-[15px] leading-7 text-zinc-200">
      {blocksWithDrillCards.map((block, index) => {
        if (block.type === "drill") {
          return (
            <div key={`${block.drill.id}-${index}`} className="max-w-[280px] space-y-2.5" data-testid={`coach-p-drill-reference-${block.drill.id}`}>
              <DrillCard
                drill={block.drill}
                viewMode="grid"
                fitContent
                link={!isStreaming}
                href={`/drill/${block.drill.id}?from=coach-p${conversationId ? `&conversationId=${encodeURIComponent(conversationId)}` : ""}`}
              />
              {block.details.map((detail, detailIndex) => {
                const label = detail.match(/^(Why it helps(?: your (?:role|goal))?|Role impact|Player-goal connection|Game-like upgrade|Game-like|Coach P cue|Coach(?:'s|’s) cue|Cues?|Target|Goal):\s*/i);
                const labelText = label?.[1];
                const detailText = label ? detail.slice(label[0].length) : detail;
                return (
                  <p key={detailIndex} className="pl-1 text-sm leading-6 text-zinc-300">
                    {labelText && (
                      <span className={`font-semibold ${/^Why|^Role impact|^Player-goal|^Game-like/i.test(labelText) ? "text-orange-300" : "text-zinc-100"}`}>
                        {labelText}:{" "}
                      </span>
                    )}
                    {inlineCoachPText(detailText)}
                  </p>
                );
              })}
            </div>
          );
        }
        if (block.type === "table") {
          return (
            <div key={index} className="max-w-full overflow-x-auto rounded-lg border border-white/10" data-testid="coach-p-response-table">
              <table className="w-full min-w-[220px] border-collapse text-left text-sm leading-5">
                <thead className="bg-white/5">
                  <tr>
                    {block.headers.map((header, headerIndex) => (
                      <th key={headerIndex} scope="col" className="border-b border-white/10 px-3 py-2 font-semibold text-white">
                        {inlineCoachPText(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-white/5 last:border-0">
                      {block.headers.map((_, cellIndex) => (
                        <td key={cellIndex} className="px-3 py-2 text-zinc-300">
                          {inlineCoachPText(row[cellIndex] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "heading") {
          return <h3 key={index} className="pt-2 text-xl font-semibold leading-tight tracking-[-0.02em] text-white">{inlineCoachPText(block.text)}</h3>;
        }
        if (block.type === "callout") {
          return (
            <div key={index} className="rounded-r-xl border-l-2 border-orange-400 bg-orange-400/[0.07] px-4 py-3 text-sm leading-6 text-orange-50">
              {inlineCoachPText(block.text)}
            </div>
          );
        }
        if (block.type === "image") {
          return (
            <figure key={index} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-950 shadow-[0_12px_36px_rgba(0,0,0,0.24)]">
              <img src={block.src} alt={block.alt} loading="lazy" className="max-h-80 w-full object-cover" />
              {block.alt && <figcaption className="px-4 py-2 text-xs text-zinc-500">{block.alt}</figcaption>}
            </figure>
          );
        }
        if (block.type === "bullet" || block.type === "numbered") {
          return (
            <ol key={index} className="space-y-3.5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="flex gap-3">
                  {block.type === "numbered" ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-orange-400/30 bg-orange-400/10 text-xs font-semibold text-orange-300">{itemIndex + 1}</span>
                  ) : (
                    <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.6)]" />
                  )}
                  <span>{inlineCoachPText(item)}</span>
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === "paragraph") {
          return <p key={index}>{block.lines.map((line, lineIndex) => <span key={lineIndex}>{line}{lineIndex < block.lines.length - 1 ? " " : ""}</span>)}</p>;
        }
        return null;
      })}
    </div>
  );
}

function MessageBubble({
  message,
  drills,
  conversationId,
  isStreaming,
  messageIndex,
  onEdit,
}: {
  message: ChatMessage;
  drills: Drill[];
  conversationId: string | null;
  isStreaming: boolean;
  messageIndex: number;
  onEdit: () => void;
}) {
  const isUser = message.role === "user";
  if (!isUser) {
    return (
      <div className="flex items-start gap-3 py-2">
        <div className="mt-0.5"><CoachPIcon /></div>
        <div className="min-w-0 max-w-[94%] flex-1">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-300/80">
            <span>Coach P</span>
            <span className="h-px w-8 bg-orange-400/30" />
          </div>
          <CoachPResponse
            content={message.content}
            drills={drills}
            conversationId={conversationId}
            isStreaming={isStreaming}
          />
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-end py-1">
      <div className="flex max-w-[88%] flex-col items-end gap-1">
        <div className="rounded-2xl rounded-tr-md bg-gradient-to-br from-orange-400 to-orange-600 px-4 py-3 text-[15px] font-medium leading-7 text-zinc-950 shadow-[0_8px_28px_rgba(249,115,22,0.18)]">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          disabled={isStreaming}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300/70 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={`Edit your message ${messageIndex + 1}`}
          data-testid={`button-coach-p-edit-${messageIndex}`}
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          Edit
        </button>
      </div>
    </div>
  );
}

const COACH_P_QUESTION_VISIT_KEY = "playr1-coach-p-question-visit";
let fallbackCoachQuestionVisit = 0;

function getNextCoachQuestionForVisit(): string {
  let visitIndex = fallbackCoachQuestionVisit;
  try {
    const storedVisit = window.sessionStorage.getItem(COACH_P_QUESTION_VISIT_KEY);
    if (storedVisit !== null) {
      const parsedVisit = Number(storedVisit);
      if (Number.isSafeInteger(parsedVisit) && parsedVisit >= 0) visitIndex = parsedVisit;
    }
    window.sessionStorage.setItem(COACH_P_QUESTION_VISIT_KEY, String(visitIndex + 1));
  } catch {
    // Keep a module-local sequence when browser storage is unavailable.
  }
  fallbackCoachQuestionVisit = visitIndex + 1;
  return getCoachPromptForVisit(visitIndex);
}

export default function CoachPPage() {
  const isIosNative = Capacitor.getPlatform() === "ios";
  const search = useSearch();
  const handledDeepLinkRef = useRef("");
  const [, navigate] = useLocation();
  const { openProOffer } = useProUpgrade();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [editingMessageIndex, setEditingMessageIndex] = useState<number | null>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [usage, setUsage] = useState<CoachPUsage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [thinkingStage, setThinkingStage] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(() => getActiveCoachPConversationId());
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<SavedConversation | null>(null);
  const [conversationToRename, setConversationToRename] = useState<SavedConversation | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [projectBuilderMode, setProjectBuilderMode] = useState(false);
  const [projectPrompt, setProjectPrompt] = useState<ProjectBuilderPrompt | null>(null);
  const [workoutBuilderMode, setWorkoutBuilderMode] = useState(false);
  const [profileInsightMode, setProfileInsightMode] = useState(false);
  const [activeProfileInsightContext, setActiveProfileInsightContext] = useState<CoachPProfileInsightContext | null>(null);
  const [openingQuestion, setOpeningQuestion] = useState<string | null>(null);
  const [visibleStarterPrompts, setVisibleStarterPrompts] = useState<VisibleStarterPrompt[]>(() => getCurrentStarterPrompts());
  const [welcomeWorkoutMode, setWelcomeWorkoutMode] = useState(false);
  const [workoutIntake, setWorkoutIntake] = useState<CoachPWorkoutIntake | null>(null);
  const [workoutAnswers, setWorkoutAnswers] = useState<CoachPWorkoutAnswers | null>(null);
  const [workoutPreview, setWorkoutPreview] = useState<CoachPWorkoutPreview | null>(null);
  const [savedWorkoutId, setSavedWorkoutId] = useState<string | null>(null);
  const [profileWorkoutBuilder, setProfileWorkoutBuilder] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldFollowAssistantRef = useRef(true);
  const lastMessagesScrollTopRef = useRef(0);
  const hasAssignedOpeningQuestion = useRef(false);
  const hasAssignedStarterPrompts = useRef(false);
  const pendingAssistantTextRef = useRef("");
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const assistantStreamStartedRef = useRef(false);
  const streamingConversationIdRef = useRef<string | null>(null);
  const activeChatAbortControllerRef = useRef<AbortController | null>(null);
  const cancelledChatRequestRef = useRef(false);
  const pendingEditRef = useRef<{ messageIndex: number; messages: ChatMessage[]; draft: string } | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (hasAssignedOpeningQuestion.current) return;
    hasAssignedOpeningQuestion.current = true;
    setOpeningQuestion(getNextCoachQuestionForVisit());
  }, []);

  useEffect(() => {
    if (hasAssignedStarterPrompts.current) return;
    hasAssignedStarterPrompts.current = true;
    setVisibleStarterPrompts(getNextStarterPrompts());
  }, []);

  useEffect(() => {
    if (!isIosNative) return;

    void Keyboard.setAccessoryBarVisible({ isVisible: false });
    return () => {
      void Keyboard.setScroll({ isDisabled: false });
      void Keyboard.setAccessoryBarVisible({ isVisible: true });
    };
  }, [isIosNative]);

  useEffect(() => {
    if (!isIosNative) return;
    void Keyboard.setScroll({ isDisabled: composerFocused && messages.length === 0 });
  }, [composerFocused, isIosNative, messages.length]);

  const scrollToBottom = (behavior: ScrollBehavior = "auto", force = false) => {
    const element = scrollRef.current;
    if (!element || (!force && !shouldFollowAssistantRef.current)) return;
    if (force) shouldFollowAssistantRef.current = true;
    element.scrollTo({ top: element.scrollHeight, behavior });
  };

  const handleMessagesScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const isMovingUp = element.scrollTop < lastMessagesScrollTopRef.current - 1;
    const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (isMovingUp) {
      shouldFollowAssistantRef.current = false;
    } else if (distanceFromBottom <= 64) {
      shouldFollowAssistantRef.current = true;
    }
    lastMessagesScrollTopRef.current = element.scrollTop;
  };

  const stopTyping = () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;
    pendingAssistantTextRef.current = "";
    assistantStreamStartedRef.current = false;
  };

  const pumpAssistantText = () => {
    if (typingTimerRef.current) return;
    const tick = () => {
      const pending = pendingAssistantTextRef.current;
      if (!pending) {
        typingTimerRef.current = null;
        return;
      }
      const characterCount = Math.max(1, Math.min(2, Math.ceil(pending.length / 80)));
      const visibleText = pending.slice(0, characterCount);
      pendingAssistantTextRef.current = pending.slice(characterCount);
      setMessages((previous) => {
        const last = previous[previous.length - 1];
        if (last?.role !== "assistant") return [...previous, { role: "assistant", content: visibleText }];
        return [...previous.slice(0, -1), { ...last, content: last.content + visibleText }];
      });
      requestAnimationFrame(() => scrollToBottom());
      typingTimerRef.current = setTimeout(tick, 30);
    };
    typingTimerRef.current = setTimeout(tick, 0);
  };

  const waitForAssistantText = () => new Promise<void>((resolve) => {
    const check = () => {
      if (!pendingAssistantTextRef.current && !typingTimerRef.current) {
        resolve();
        return;
      }
      setTimeout(check, 20);
    };
    check();
  });

  useEffect(() => () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, []);

  const { data: conversations = [] } = useQuery<SavedConversation[]>({
    queryKey: ["/api/coach-p/conversations"],
  });
  const playerConversations = conversations.filter((conversation) => conversation.title !== "Build my PLAYR1 Project");

  const { data: subscription, isLoading: subscriptionLoading } = useQuery<SubscriptionState>({
    queryKey: ["/api/billing/subscription"],
  });
  const { data: availableCoachDrills = [] } = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
  });
  const { data: savedWorkouts, isLoading: savedWorkoutsLoading } = useQuery<Array<{ id: string; isAssigned?: boolean }>>({
    queryKey: ["/api/workouts/personal"],
  });
  const savedWorkoutLimit = getSavedWorkoutLimit(subscription?.plan);
  const savedWorkoutLimitReached = !subscriptionLoading
    && !savedWorkoutsLoading
    && isAtSavedWorkoutLimit(countSavedWorkouts(savedWorkouts ?? []), savedWorkoutLimit);
  const canSaveWorkout = !subscriptionLoading && !savedWorkoutsLoading && !savedWorkoutLimitReached;

  const currentUsage = usage ?? subscription?.coachP ?? null;
  const isUnlimited = subscription?.plan === "pro" || (subscription?.plan as string | undefined) === "pro-infinity" || currentUsage?.limit === null;
  const quotaLabel = getCoachPQuotaLabel(currentUsage);
  const canSend = projectBuilderMode || isUnlimited || currentUsage?.remaining == null || currentUsage.remaining > 0;
  const chatMutation = useMutation({
    mutationFn: async (request: {
      message: string;
      conversationId: string | null;
      editFromMessageIndex?: number;
      projectBuilder?: boolean;
      projectBuilderAction?: "start" | "answer";
      workoutBuilder?: boolean;
      welcomeWorkout?: boolean;
      workoutAnswers?: CoachPWorkoutAnswers;
      profileInsight?: boolean;
      profileInsightContext?: CoachPProfileInsightContext;
    }): Promise<CoachPStreamResult> => {
      const controller = new AbortController();
      activeChatAbortControllerRef.current = controller;
      try {
        const response = await apiRequest("POST", "/api/coach-p/chat", request, { signal: controller.signal });
        const reader = response.body?.getReader();
        if (!reader) throw new Error("Coach P streaming is unavailable.");

        const decoder = new TextDecoder();
        let buffer = "";
        let streamedMessage = "";
        let result: CoachPStreamResult | null = null;
        let assistantMessageAdded = false;

        const appendAssistantText = (text: string) => {
          streamedMessage += text;
          if (!assistantMessageAdded) {
            assistantMessageAdded = true;
            assistantStreamStartedRef.current = true;
            setMessages((previous) => [...previous, { role: "assistant", content: "" }]);
          }
          pendingAssistantTextRef.current += text;
          pumpAssistantText();
        };

        const handleFrame = (frame: string) => {
          const lines = frame.split("\n");
          const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim() ?? "message";
          const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
          if (!data) return;
          const payload = JSON.parse(data) as {
            stage?: string;
            text?: string;
            message?: string;
            coachP?: CoachPUsage;
            conversationId?: string;
            projectReady?: boolean;
            projectPrompt?: ProjectBuilderPrompt | null;
            workoutPreview?: CoachPWorkoutPreview | null;
            workoutIntake?: CoachPWorkoutIntake | null;
            profileWorkoutBuilder?: boolean;
          };
          if (event === "conversation" && payload.conversationId) {
            streamingConversationIdRef.current = payload.conversationId;
            setConversationId(payload.conversationId);
            setActiveCoachPConversationId(payload.conversationId);
          } else if (event === "status" && payload.stage) {
            setThinkingStage(payload.stage);
          } else if (event === "delta" && payload.text) {
            appendAssistantText(payload.text);
          } else if (event === "done" && payload.message && payload.coachP && payload.conversationId) {
            result = {
              message: payload.message,
              coachP: payload.coachP,
              conversationId: payload.conversationId,
              projectReady: payload.projectReady,
              projectPrompt: payload.projectPrompt,
              workoutPreview: payload.workoutPreview,
              workoutIntake: payload.workoutIntake,
              profileWorkoutBuilder: payload.profileWorkoutBuilder,
            };
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
            typingTimerRef.current = null;
            pendingAssistantTextRef.current = "";
            assistantStreamStartedRef.current = true;
            setMessages((previous) => {
              const last = previous[previous.length - 1];
              if (last?.role === "assistant") {
                return [...previous.slice(0, -1), { ...last, content: payload.message! }];
              }
              return [...previous, { role: "assistant", content: payload.message! }];
            });
            setThinkingStage(null);
          } else if (event === "error") {
            throw new Error(payload.message || "Coach P is unavailable right now.");
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";
          frames.forEach(handleFrame);
          if (done) break;
        }
        if (buffer.trim()) handleFrame(buffer);
        if (!result) throw new Error(streamedMessage ? "Coach P response ended early." : "Coach P returned no coaching response.");
        await waitForAssistantText();
        return result;
      } finally {
        if (activeChatAbortControllerRef.current === controller) activeChatAbortControllerRef.current = null;
      }
    },
    onSuccess: (data) => {
      pendingEditRef.current = null;
      setEditingMessageIndex(null);
      cancelledChatRequestRef.current = false;
      setUsage(data.coachP);
      setConversationId(data.conversationId);
      setActiveCoachPConversationId(data.conversationId);
      streamingConversationIdRef.current = null;
      const profileInsightContinues = data.message.trim().endsWith("?");
      setProfileInsightMode((current) => current && profileInsightContinues);
      if (!profileInsightContinues) {
        setActiveProfileInsightContext(null);
        try {
          sessionStorage.removeItem("playr1-coach-player-blueprint-context");
        } catch {
          // The completed conversation no longer needs its temporary onboarding snapshot.
        }
      }
      if (data.projectReady) {
        setProjectBuilderMode(false);
        setProjectPrompt(null);
      } else if (data.projectPrompt) {
        setProjectPrompt(data.projectPrompt);
      }
      if (data.workoutIntake) {
        setWorkoutIntake(data.workoutIntake);
        setWorkoutAnswers(null);
        setWorkoutPreview(null);
        setSavedWorkoutId(null);
      } else if (data.workoutPreview) {
        setWorkoutPreview(data.workoutPreview);
        setSavedWorkoutId(null);
      }
      setProfileWorkoutBuilder(Boolean(data.profileWorkoutBuilder));
      if (data.workoutIntake) setWorkoutBuilderMode(true);
      else if (data.workoutPreview) setWorkoutBuilderMode(false);
      setErrorMessage(null);
      setThinkingStage(null);
      queryClient.invalidateQueries({ queryKey: ["/api/coach-p/conversations"] });
      assistantStreamStartedRef.current = false;
      requestAnimationFrame(() => scrollToBottom("smooth"));
    },
    onError: (error: Error, request) => {
      stopTyping();
      setThinkingStage(null);
      const streamingConversationId = streamingConversationIdRef.current;
      const cancelled = cancelledChatRequestRef.current || isCoachPRequestCancelled(error);
      const quotaExceeded = error.message.includes("COACH_P_LIMIT_REACHED");
      const pendingEdit = pendingEditRef.current;
      if (pendingEdit) {
        setMessages(pendingEdit.messages);
        setEditingMessageIndex(pendingEdit.messageIndex);
        setDraft(pendingEdit.draft);
        pendingEditRef.current = null;
      } else {
        setMessages((previous) => {
          const cleanMessages = removeTrailingCoachPAssistantDraft(previous);
          const lastMessage = cleanMessages.at(-1);
          return quotaExceeded && lastMessage?.role === "user" && lastMessage.content === request.message
            ? cleanMessages.slice(0, -1)
            : cleanMessages;
        });
      }
      if (!request.conversationId && streamingConversationId && getActiveCoachPConversationId() === streamingConversationId) {
        setActiveCoachPConversationId(null);
      }
      streamingConversationIdRef.current = null;
      if (cancelled) {
        cancelledChatRequestRef.current = false;
        setErrorMessage(null);
        setLimitReached(false);
        return;
      }
      if (quotaExceeded) {
        setLimitReached(true);
        setErrorMessage("You’ve used your 3 Coach P questions this month.");
        openProOffer("unlimited Coach P");
        void queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] });
      } else {
        setErrorMessage("Coach P couldn’t answer that right now. Try sending it again.");
      }
    },
  });

  const saveWorkoutMutation = useMutation({
    mutationFn: async (preview: CoachPWorkoutPreview) => {
      const response = await apiRequest("POST", "/api/workouts", {
        name: preview.name,
        description: preview.purpose,
        estimatedDuration: preview.estimatedDuration,
        drillEntries: preview.drills.map((drill, index) => ({
          drillId: drill.drillId,
          defaultDuration: drill.durationMinutes,
          defaultSets: drill.sets,
          defaultReps: drill.reps,
          coachingNotes: drill.coachingNotes || null,
          sortOrder: index,
        })),
      });
      return await response.json() as { id: string };
    },
    onSuccess: (workout) => {
      setSavedWorkoutId(workout.id);
      queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hub/recommendation"] });
    },
    onError: (error: Error) => {
      if (error.message.includes("WORKOUT_LIMIT_REACHED")) {
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
        setErrorMessage("Free accounts can save up to 3 workouts. Remove a saved workout or upgrade to Pro for unlimited saves.");
        return;
      }
      setErrorMessage("That workout could not be saved. Try again.");
    },
  });

  useEffect(() => {
    if (!chatMutation.isPending) return;
    const stages = [
      "Reading your question...",
      "Checking your player profile...",
      "Finding what matters most...",
      "Building your coaching plan...",
    ];
    let index = 0;
    const timer = window.setInterval(() => {
      if (index >= stages.length - 1) {
        window.clearInterval(timer);
        return;
      }
      index += 1;
      setThinkingStage(stages[index]);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [chatMutation.isPending]);

  const sendMessage = (
    value: string,
    options?: {
      projectBuilder?: boolean;
      projectBuilderAction?: "start" | "answer";
      workoutBuilder?: boolean;
      welcomeWorkout?: boolean;
      workoutAnswers?: CoachPWorkoutAnswers;
      profileInsight?: boolean;
      profileInsightContext?: CoachPProfileInsightContext;
      displayContent?: string;
    },
  ) => {
    const content = value.trim();
    const isEditing = editingMessageIndex !== null;
    const messageIndex = editingMessageIndex;
    const displayContent = isEditing ? content : options?.displayContent?.trim() || content;
    const isProjectBuilder = isEditing ? false : options?.projectBuilder ?? projectBuilderMode;
    const isWorkoutBuilder = isEditing ? false : options?.workoutBuilder ?? workoutBuilderMode;
    if (!content || chatMutation.isPending) return;
    if (getCoachPSendDecision(currentUsage, !isEditing && (isProjectBuilder || profileInsightMode)) === "upgrade") {
      openProOffer("unlimited Coach P");
      return;
    }
    const nextHistory = isEditing && messageIndex !== null
      ? replaceCoachPEditedTurn(messages, messageIndex, displayContent)
      : [...messages, { role: "user" as const, content: displayContent }];
    if (!nextHistory) return;
    if (isEditing && messageIndex !== null) {
      pendingEditRef.current = { messageIndex, messages, draft: content };
    }
    shouldFollowAssistantRef.current = true;
    setMessages(nextHistory);
    if (isEditing) {
      setProjectBuilderMode(false);
      setProjectPrompt(null);
      setWorkoutBuilderMode(false);
      setProfileInsightMode(false);
      setActiveProfileInsightContext(null);
      setWelcomeWorkoutMode(false);
      setWorkoutIntake(null);
      setWorkoutAnswers(null);
      setWorkoutPreview(null);
      setSavedWorkoutId(null);
      setProfileWorkoutBuilder(false);
    } else {
      if (isProjectBuilder) setProjectBuilderMode(true);
      if (isWorkoutBuilder) setWorkoutBuilderMode(true);
    }
    setDraft("");
    setErrorMessage(null);
    setLimitReached(false);
    stopTyping();
    setThinkingStage("Reading your question...");
    if (isProjectBuilder && (options?.projectBuilderAction ?? "answer") === "answer") {
      setProjectPrompt(null);
    }
    chatMutation.mutate({
      message: content,
      conversationId,
      editFromMessageIndex: isEditing ? messageIndex ?? undefined : undefined,
      projectBuilder: isEditing ? false : isProjectBuilder,
      projectBuilderAction: isEditing ? undefined : options?.projectBuilderAction ?? (isProjectBuilder ? "answer" : undefined),
      workoutBuilder: isEditing ? false : isWorkoutBuilder,
      welcomeWorkout: isEditing ? false : options?.welcomeWorkout,
      workoutAnswers: isEditing ? undefined : options?.workoutAnswers,
      profileInsight: isEditing ? false : options?.profileInsight,
      profileInsightContext: isEditing
        ? undefined
        : options?.profileInsightContext ?? (profileInsightMode ? activeProfileInsightContext ?? undefined : undefined),
    });
    requestAnimationFrame(() => scrollToBottom("smooth"));
  };

  const stopGeneration = () => {
    const controller = activeChatAbortControllerRef.current;
    if (!controller) return;
    cancelledChatRequestRef.current = true;
    controller.abort();
    stopTyping();
    setThinkingStage(null);
    setMessages((previous) => removeTrailingCoachPAssistantDraft(previous));
  };

  const beginEditingMessage = (messageIndex: number, content: string) => {
    if (chatMutation.isPending) return;
    setEditingMessageIndex(messageIndex);
    setDraft(content);
    setErrorMessage(null);
    setLimitReached(false);
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const cancelEditingMessage = () => {
    if (chatMutation.isPending) return;
    setEditingMessageIndex(null);
    setDraft("");
    setErrorMessage(null);
    setLimitReached(false);
  };

  const submitWorkoutIntake = (answers: CoachPWorkoutAnswers) => {
    if (!workoutIntake) return;
    setWorkoutAnswers(answers);
    const optionLabel = (questionId: CoachPWorkoutIntakeQuestion["id"], value: string) =>
      workoutIntake.questions.find((question) => question.id === questionId)?.options.find((option) => option.value === value)?.label ?? value;
    const secondaryLabels = answers.secondaryFocuses.map((focus) => optionLabel("secondaryFocuses", focus)).join(", ");
    const preferenceSummary = [
      "Workout preferences:",
      `- Duration: ${optionLabel("durationMinutes", String(answers.durationMinutes))}`,
      `- Setting: ${optionLabel("setting", answers.setting)}`,
      `- Primary focus: ${optionLabel("primaryFocus", answers.primaryFocus)}`,
      `- Secondary focuses: ${secondaryLabels}`,
    ].join("\n");
    sendMessage(preferenceSummary, { workoutBuilder: true, workoutAnswers: answers, displayContent: "Build my workout" });
  };

  const startNewConversation = () => {
    if (chatMutation.isPending) return;
    stopTyping();
    pendingEditRef.current = null;
    setEditingMessageIndex(null);
    setActiveCoachPConversationId(null);
    shouldFollowAssistantRef.current = true;
    setConversationId(null);
    setMessages([]);
    setDraft("");
    setErrorMessage(null);
    setLimitReached(false);
    setThinkingStage(null);
    setProjectBuilderMode(false);
    setProjectPrompt(null);
    setWorkoutBuilderMode(false);
    setProfileInsightMode(false);
    setActiveProfileInsightContext(null);
    setWelcomeWorkoutMode(false);
    setWorkoutIntake(null);
    setWorkoutAnswers(null);
    setWorkoutPreview(null);
    setSavedWorkoutId(null);
    setProfileWorkoutBuilder(false);
    setHistoryOpen(false);
  };

  const openConversation = async (id: string) => {
    if (chatMutation.isPending || loadingConversation) return;
    const activeIdAtOpen = getActiveCoachPConversationId();
    setLoadingConversation(true);
    try {
      let response = await apiRequest("GET", `/api/coach-p/conversations/${id}`);
      let data = await response.json() as { conversation: SavedConversation; messages: ChatMessage[] };
      for (let attempt = 0; attempt < 30 && data.messages.length === 0 && getActiveCoachPConversationId() === id; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
        if (getActiveCoachPConversationId() !== id) break;
        response = await apiRequest("GET", `/api/coach-p/conversations/${id}`);
        data = await response.json() as { conversation: SavedConversation; messages: ChatMessage[] };
      }
      if (activeIdAtOpen === id && getActiveCoachPConversationId() !== id) return;
      setConversationId(data.conversation.id);
      setActiveCoachPConversationId(data.conversation.id);
      streamingConversationIdRef.current = null;
      shouldFollowAssistantRef.current = true;
      pendingEditRef.current = null;
      setEditingMessageIndex(null);
      setMessages(data.messages);
      if (data.messages.length === 0) {
        setErrorMessage("Coach P is still finishing this reply. Reopen this chat in a moment.");
      }
      const latestWorkoutMessage = [...data.messages].reverse().find((message) => message.workoutPreview);
      setWorkoutPreview(latestWorkoutMessage?.workoutPreview ?? null);
      setProfileWorkoutBuilder(Boolean(latestWorkoutMessage?.workoutPreview));
      const insightReplies = data.messages.filter((message) => message.role === "assistant");
      const lastInsightReply = insightReplies[insightReplies.length - 1];
      const profileInsightContinues =
        data.conversation.title === "My player profile insights"
        && insightReplies.length <= 3
        && !!lastInsightReply?.content.trim().endsWith("?");
      setProfileInsightMode(profileInsightContinues);
      let savedInsightContext: CoachPProfileInsightContext | null = null;
      if (profileInsightContinues) {
        try {
          const saved = sessionStorage.getItem("playr1-coach-player-blueprint-context");
          if (saved) savedInsightContext = JSON.parse(saved) as CoachPProfileInsightContext;
        } catch {
          // Continue with the evidence already discussed if no temporary snapshot remains.
        }
      }
      setActiveProfileInsightContext(savedInsightContext);
      const isProjectConversation = data.conversation.title === "Build my PLAYR1 Project";
      const savedProjectReady = isProjectConversation && data.messages.some((message) => message.content.includes("Your PLAYR1 Project is ready"));
      setProjectBuilderMode(isProjectConversation && !savedProjectReady);
      setWorkoutBuilderMode(false);
      setWelcomeWorkoutMode(data.conversation.title === "My first Coach P workout");
      setWorkoutIntake(null);
      setWorkoutAnswers(null);
      setSavedWorkoutId(null);
      setProjectPrompt(null);
      if (isProjectConversation && !savedProjectReady) {
        const goalResponse = await apiRequest("GET", "/api/goals/active");
        const goalData = await goalResponse.json() as {
          goal?: { status?: string };
          clarifications?: Array<{
            answer: string | null;
            question: string;
            options?: Array<{ label: string; value: string }> | null;
          }>;
        };
        const pending = goalData.clarifications?.find((clarification) => !clarification.answer);
        if (pending) {
          setProjectPrompt({ question: pending.question, options: pending.options ?? [] });
        } else if (
          goalData.goal?.status === "clarifying"
          && (goalData.clarifications?.filter((clarification) => clarification.answer).length ?? 0) >= 5
        ) {
          const recoveryMessage = "Finish building my PLAYR1 Project.";
          setProjectBuilderMode(true);
          setMessages((previous) => [...previous, { role: "user", content: recoveryMessage }]);
          setThinkingStage("Finishing your Project...");
          chatMutation.mutate({
            message: recoveryMessage,
            conversationId: data.conversation.id,
            projectBuilder: true,
            projectBuilderAction: "start",
          });
        }
      }
      setDraft("");
      setErrorMessage(null);
      setLimitReached(false);
      setHistoryOpen(false);
      requestAnimationFrame(() => scrollToBottom("auto", true));
    } catch {
      setErrorMessage("That conversation could not be loaded.");
      if (getActiveCoachPConversationId() === id) {
        setActiveCoachPConversationId(null);
        setConversationId(null);
      }
    } finally {
      setLoadingConversation(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(search);
    const conversationId = params.get("conversationId");
    const prompt = params.get("prompt");
    const onboardingMessage = params.get("onboardingMessage") === "1";
    const onboardingBlueprint = params.get("onboardingBlueprint") === "1";
    const welcomeWorkout = params.get("welcomeWorkout") === "1";
    const linkKey = conversationId
      ? `conversation:${conversationId}`
      : onboardingMessage
        ? "onboarding-message"
      : onboardingBlueprint
        ? "onboarding-blueprint"
      : welcomeWorkout
        ? "welcome-workout"
        : prompt
          ? `prompt:${prompt}`
          : "";
    if (!linkKey) {
      const activeConversationId = getActiveCoachPConversationId();
      if (activeConversationId && handledDeepLinkRef.current !== `resume:${activeConversationId}`) {
        handledDeepLinkRef.current = `resume:${activeConversationId}`;
        void openConversation(activeConversationId);
      }
      return;
    }
    if (handledDeepLinkRef.current === linkKey) return;
    handledDeepLinkRef.current = linkKey;
    if (conversationId) {
      void openConversation(conversationId);
    } else if (onboardingMessage) {
      startNewConversation();
      let message = params.get("message") || "";
      try {
        message = sessionStorage.getItem("playr1-onboarding-coach-message") || message;
        sessionStorage.removeItem("playr1-onboarding-coach-message");
      } catch {
        // The message query parameter is a fallback when session storage is unavailable.
      }
      if (message.trim()) sendMessage(message.trim(), { displayContent: message.trim() });
    } else if (onboardingBlueprint) {
      startNewConversation();
      setProfileInsightMode(true);
      let profileInsightContext: CoachPProfileInsightContext | undefined;
      try {
        const savedContext = sessionStorage.getItem("playr1-coach-player-blueprint-context");
        if (savedContext) profileInsightContext = JSON.parse(savedContext) as CoachPProfileInsightContext;
      } catch {
        // Coach P will not fall back to the player's stored account data.
      }
      setActiveProfileInsightContext(profileInsightContext ?? null);
      sendMessage(
        "Use only the onboarding preview information attached to this request: my initial training frequency and session length, Day 1 shooting baseline, and Day 2 answers. Find meaningful connections between my basketball situation, goal, position, ranked skills, experience, baseline performance, and realistic training schedule. Give me specific insights, not a recap or workout. Then ask one dynamic, personalized question in chat at a time, choosing each next question based on my answer, for three questions total.",
        {
          profileInsight: true,
          profileInsightContext,
          displayContent: "Analyze my profile",
        },
      );
    } else if (welcomeWorkout) {
      startNewConversation();
      setWelcomeWorkoutMode(true);
      const onboardingPrompt = "I just finished setting up my PLAYR1 profile. Use what I shared to show me what you understand about my game and build my first workout.";
      sendMessage(onboardingPrompt, {
        workoutBuilder: true,
        welcomeWorkout: true,
        displayContent: onboardingPrompt,
      });
    } else if (prompt) {
      startNewConversation();
      const starterPrompt = STARTER_PROMPTS.find((starter) => starter.prompt === prompt);
      const isBankPrompt = COACH_P_QUESTION_BANK.includes(prompt as (typeof COACH_P_QUESTION_BANK)[number]);
      if (starterPrompt || isBankPrompt) {
        track("coach_p_prompt_selected", {
          prompt_text: prompt,
          prompt_type: starterPrompt ? "starter" : "question_bank",
        });
      }
      if (!starterPrompt) {
        setDraft(prompt);
      } else if (starterPrompt.workoutBuilder) {
        setWorkoutBuilderMode(true);
        sendMessage(prompt, { workoutBuilder: true, displayContent: starterPrompt.label });
      } else {
        sendMessage(prompt, { displayContent: starterPrompt.label });
      }
    }
  }, [search]);

  const deleteConversation = async (id: string) => {
    if (chatMutation.isPending) return;
    try {
      await apiRequest("DELETE", `/api/coach-p/conversations/${id}`);
      if (conversationId === id || getActiveCoachPConversationId() === id) startNewConversation();
      queryClient.invalidateQueries({ queryKey: ["/api/coach-p/conversations"] });
    } catch {
      setErrorMessage("That conversation could not be deleted.");
    }
  };

  const togglePinConversation = async (conversation: SavedConversation) => {
    if (chatMutation.isPending) return;
    try {
      await apiRequest("PATCH", `/api/coach-p/conversations/${conversation.id}`, { pinned: !conversation.pinned });
      queryClient.invalidateQueries({ queryKey: ["/api/coach-p/conversations"] });
    } catch {
      setErrorMessage("That chat could not be updated.");
    }
  };

  const saveConversationRename = async () => {
    const title = renameDraft.trim();
    if (!conversationToRename || !title || chatMutation.isPending) return;
    try {
      await apiRequest("PATCH", `/api/coach-p/conversations/${conversationToRename.id}`, { title });
      queryClient.invalidateQueries({ queryKey: ["/api/coach-p/conversations"] });
      setConversationToRename(null);
      setRenameDraft("");
    } catch {
      setErrorMessage("That chat could not be renamed.");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#080808] text-white" style={{ height: "100%", boxSizing: "border-box" }}>
      <AlertDialog
        open={Boolean(conversationToDelete)}
        onOpenChange={(open) => !open && setConversationToDelete(null)}
      >
        <AlertDialogContent className="border-zinc-800 bg-zinc-950 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this Coach P chat?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              This permanently removes the conversation and its coaching history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-900 hover:text-white">
              Keep chat
            </AlertDialogCancel>
            <AlertDialogAction
              destructive
              className="bg-red-500 text-white hover:bg-red-400"
              onClick={() => {
                if (conversationToDelete) void deleteConversation(conversationToDelete.id);
                setConversationToDelete(null);
              }}
            >
              Delete chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={Boolean(conversationToRename)}
        onOpenChange={(open) => {
          if (!open) {
            setConversationToRename(null);
            setRenameDraft("");
          }
        }}
      >
        <DialogContent className="border-zinc-800 bg-zinc-950 text-white">
          <DialogHeader>
            <DialogTitle>Rename chat</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Give this Coach P conversation a name you’ll recognize later.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void saveConversationRename();
            }}
          >
            <Input
              value={renameDraft}
              onChange={(event) => setRenameDraft(event.target.value)}
              maxLength={200}
              autoFocus
              placeholder="e.g. Game-day confidence plan"
              className="border-zinc-700 bg-zinc-900 text-white placeholder:text-zinc-600 focus-visible:ring-orange-400/40"
              data-testid="input-coach-p-rename"
            />
            <DialogFooter className="mt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConversationToRename(null)}
                className="border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-900 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!renameDraft.trim() || chatMutation.isPending}
                className="bg-orange-500 text-black hover:bg-orange-400"
                data-testid="button-coach-p-save-rename"
              >
                Save name
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <header className="relative z-40 h-14 shrink-0 bg-[#080808] px-3 flex items-center justify-start sm:px-6">
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full border border-zinc-700/60 bg-transparent text-zinc-400 transition-colors hover:border-zinc-600 hover:bg-white/[0.04] hover:text-white"
              aria-label="Open Coach P conversations"
              data-testid="button-coach-p-history"
            >
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="flex w-[320px] max-w-[85vw] flex-col gap-0 rounded-r-[28px] border-white/[0.07] bg-[#0b0b0c] p-4 text-white shadow-[20px_0_70px_rgba(0,0,0,0.55)] [&>button]:rounded-full [&>button]:bg-white/[0.04] [&>button]:text-zinc-400 [&>button]:opacity-100 [&>button:hover]:bg-white/[0.09] [&>button:hover]:text-white [&>button:focus]:ring-0 [&>button:focus]:ring-offset-0 [&>button:focus-visible]:ring-1 [&>button:focus-visible]:ring-white/30 [&>button:focus-visible]:ring-offset-0"
            style={{
               top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)",
               bottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
               height: "auto",
               maxHeight: "calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 1.5rem)",
              background:
                "radial-gradient(ellipse at 18% 0%, rgba(255,255,255,0.035), transparent 46%), linear-gradient(170deg, #101011 0%, #0a0a0b 40%, #0b0b0c 100%)",
            }}
          >
            <SheetTitle className="sr-only">Saved Coach P conversations</SheetTitle>
            <div className="mb-7 flex shrink-0 items-center">
              <Button
                className="h-11 w-fit justify-start gap-3 rounded-full border border-white/80 bg-gradient-to-br from-white via-zinc-200 to-zinc-500 px-3.5 text-zinc-950 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_0_12px_rgba(255,255,255,0.38)] transition-all hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0c] disabled:opacity-100"
                onClick={startNewConversation}
                disabled={chatMutation.isPending}
                data-testid="button-coach-p-drawer-new"
              >
                <MessageSquarePlus className="h-4 w-4 text-zinc-950" strokeWidth={2.4} />
                <span className="pr-1 font-semibold">New chat</span>
              </Button>
            </div>
            <div className="mb-3 shrink-0 px-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-zinc-500">
                Recent chats
              </p>
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-3">
              {playerConversations.length === 0 ? (
                <p className="px-3 py-5 text-sm leading-relaxed text-zinc-500">
                  Your Coach P conversations will appear here.
                </p>
              ) : (
                playerConversations.map((conversation) => {
                  const isPinned = conversation.pinned;
                  const isActive = conversationId === conversation.id;
                  return (
                    <div
                      key={conversation.id}
                      className={`group relative flex items-center rounded-2xl transition-colors ${
                        isActive
                          ? "bg-[#d5c3a3]/[0.08] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.045)]"
                          : "hover:bg-white/[0.035]"
                      }`}
                    >
                      <button
                        onClick={() => openConversation(conversation.id)}
                        disabled={loadingConversation || chatMutation.isPending}
                        className="min-w-0 flex-1 truncate rounded-2xl px-3 py-3 pr-12 text-left text-sm leading-snug text-zinc-300 transition-[padding,color] group-hover:pr-24 group-focus-within:pr-24 hover:text-white disabled:opacity-50"
                        title={conversation.title}
                        data-testid={`button-coach-p-drawer-conversation-${conversation.id}`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {isActive ? (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4c2a4]" />
                          ) : isPinned ? (
                            <Pin className="h-3 w-3 shrink-0 fill-[#b9a88d] text-[#b9a88d]" />
                          ) : null}
                          <span className="truncate">{conversation.title}</span>
                        </span>
                      </button>
                      <button
                        onClick={() => {
                          setConversationToRename(conversation);
                          setRenameDraft(conversation.title);
                        }}
                        disabled={chatMutation.isPending}
                        className="absolute right-[4.5rem] rounded-full p-2 text-zinc-600 opacity-0 transition-colors hover:bg-white/[0.07] hover:text-zinc-200 group-hover:opacity-100 group-focus-within:opacity-100 disabled:opacity-50"
                        aria-label={`Rename ${conversation.title}`}
                        title="Rename chat"
                        data-testid={`button-coach-p-drawer-rename-${conversation.id}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => void togglePinConversation(conversation)}
                        disabled={chatMutation.isPending}
                        className={`absolute right-2 rounded-full p-2 transition-colors hover:bg-white/[0.07] disabled:opacity-50 ${
                          isPinned ? "text-[#c2b096]" : "text-zinc-700 hover:text-zinc-300"
                        }`}
                        aria-label={isPinned ? `Unpin ${conversation.title}` : `Pin ${conversation.title}`}
                        title={isPinned ? "Unpin chat" : "Pin chat"}
                        data-testid={`button-coach-p-drawer-pin-${conversation.id}`}
                      >
                        {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => setConversationToDelete(conversation)}
                        disabled={chatMutation.isPending}
                        className="absolute right-10 rounded-full p-2 text-zinc-600 opacity-0 transition-colors hover:bg-white/[0.07] hover:text-red-300 group-hover:opacity-100 group-focus-within:opacity-100 disabled:opacity-50"
                        aria-label={`Delete ${conversation.title}`}
                        data-testid={`button-coach-p-drawer-delete-${conversation.id}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </SheetContent>
        </Sheet>
        {quotaLabel && (
          <span
            className="ml-auto min-w-[3.25rem] rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-right font-mono text-xs font-semibold tabular-nums text-zinc-300"
            aria-label={`${currentUsage?.used ?? 0} of ${currentUsage?.limit ?? 0} Coach P messages used`}
            data-testid="text-coach-p-usage"
          >
            {quotaLabel}
          </span>
        )}
      </header>

      <main className="mx-auto flex min-h-0 min-w-0 flex-1 w-full max-w-3xl flex-col px-3 sm:px-6">
        <section
          ref={scrollRef}
          onScroll={handleMessagesScroll}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth transition-[padding] duration-300 ease-out motion-reduce:transition-none ${
            messages.length === 0
              ? composerFocused
                ? "flex flex-col justify-center py-0"
                : "pt-5 pb-5 sm:pt-14"
              : "pt-4 pb-5 sm:pt-7"
          } overflow-x-hidden [scrollbar-color:rgb(63_63_70)_transparent]`}
        >
          <div className="min-w-0 w-full">
            {messages.length === 0 && (loadingConversation || conversationId) ? (
              <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-zinc-500" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Loading your chat…
              </div>
            ) : messages.length === 0 ? (
              <div className="w-full max-w-2xl mx-auto">
                <div className={`flex w-full flex-col items-center justify-center gap-3 py-2 text-center transition-[min-height,margin] duration-300 ease-out motion-reduce:transition-none ${composerFocused ? "mb-5 min-h-20" : "mb-7 min-h-14"}`}>
                  <CoachPIcon size="lg" />
                  <div className="w-full max-w-xl">
                    <h1 className={`w-full break-words text-balance text-center font-semibold leading-tight tracking-tight transition-[font-size] duration-300 ease-out motion-reduce:transition-none ${composerFocused ? "text-2xl sm:text-3xl" : "text-2xl"}`}>
                      {openingQuestion ?? " "}
                    </h1>
                    {openingQuestion && (
                      <div className="-mt-1 flex h-4 justify-end">
                        <button
                          type="button"
                          onClick={() => sendMessage(openingQuestion, { displayContent: openingQuestion })}
                          disabled={chatMutation.isPending || !canSend}
                          className="inline-flex h-4 w-5 items-center justify-center text-zinc-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-40"
                          aria-label={`Ask Coach P: ${openingQuestion}`}
                          title="Ask Coach P this question"
                          data-testid="button-coach-p-ask-opening-question"
                        >
                          <ArrowUp className="h-3.5 w-3.5 rotate-45" strokeWidth={2.4} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div
                  className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
                    !composerFocused && !draft.trim()
                      ? "grid-rows-[1fr] translate-y-0 opacity-100"
                      : "pointer-events-none grid-rows-[0fr] -translate-y-1 opacity-0"
                  }`}
                  aria-hidden={composerFocused || Boolean(draft.trim())}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="grid grid-cols-2 gap-2.5">
                      {visibleStarterPrompts.map(({ label, prompt, icon: Icon, workoutBuilder, theme }) => (
                        <button
                          key={label}
                          type="button"
                          tabIndex={!composerFocused && !draft.trim() ? 0 : -1}
                          onClick={() => {
                            if (workoutBuilder) {
                              setWorkoutBuilderMode(true);
                              sendMessage(prompt, { workoutBuilder: true, displayContent: label });
                            } else {
                              sendMessage(prompt, { displayContent: label });
                            }
                          }}
                          disabled={chatMutation.isPending || (!workoutBuilder && !canSend)}
                          className={`flex min-h-[62px] min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_10px_26px_rgba(0,0,0,.22)] backdrop-blur-2xl transition-[background-color,border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-100/90 disabled:opacity-50 ${
                             theme === "orange"
                              ? "border-orange-100 bg-gradient-to-br from-[#F77818]/75 via-[#DA6A25]/55 to-[#BA622B]/35 shadow-[inset_0_1px_0_rgba(255,244,235,.38),0_10px_28px_rgba(255,106,0,.2)] hover:border-white hover:from-[#FF8A2A]/85 hover:via-[#E8782B]/65 hover:shadow-[inset_0_1px_0_rgba(255,255,255,.45),0_12px_32px_rgba(255,106,0,.28)]"
                              : "border-white/70 bg-gradient-to-br from-white/[0.17] via-white/[0.10] to-zinc-950/45 shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_10px_28px_rgba(255,255,255,.055)] hover:border-white hover:from-white/[0.22] hover:shadow-[inset_0_1px_0_rgba(255,255,255,.36),0_12px_32px_rgba(255,255,255,.08)]"
                          }`}
                          data-testid={`button-coach-p-starter-${label.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          <Icon className={`h-4 w-4 shrink-0 drop-shadow-[0_1px_4px_rgba(255,255,255,.28)] ${theme === "orange" ? "text-orange-50" : "text-white"}`} strokeWidth={2.6} aria-hidden="true" />
                          <span className="min-w-0 flex-1 break-words text-xs font-semibold leading-tight text-white sm:text-[13px]">{label}</span>
                          <ArrowUp className="ml-auto h-3.5 w-3.5 shrink-0 rotate-45 text-white" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5 pb-2">
                {messages.map((message, index) => (
                  <MessageBubble
                    key={`${message.role}-${index}`}
                    message={message}
                    drills={availableCoachDrills}
                    conversationId={conversationId}
                    isStreaming={chatMutation.isPending}
                    messageIndex={index}
                    onEdit={() => beginEditingMessage(index, message.content)}
                  />
                ))}
                {workoutIntake && !workoutPreview && !chatMutation.isPending && (
                  <WorkoutIntakeCard
                    intake={workoutIntake}
                    initialAnswers={workoutAnswers}
                    isSubmitting={chatMutation.isPending}
                    onSubmit={submitWorkoutIntake}
                  />
                )}
                {workoutPreview && !chatMutation.isPending && (
                  profileWorkoutBuilder && workoutPreview.drills.every((drill) => drill.coverDrill) ? (
                    <CoachPProfileWorkoutCard
                      preview={workoutPreview}
                      savedWorkoutId={savedWorkoutId}
                      isSaving={saveWorkoutMutation.isPending}
                      canSave={canSaveWorkout}
                      saveLimitReached={savedWorkoutLimitReached}
                      onSave={() => saveWorkoutMutation.mutate(workoutPreview)}
                      onUpgrade={() => openProOffer("unlimited saved workouts")}
                      onStart={() => {
                        if (savedWorkoutId) navigate(`/log?workoutId=${encodeURIComponent(savedWorkoutId)}`);
                        else {
                          const params = new URLSearchParams({
                            startDrills: workoutPreview.drills.map((drill) => drill.drillId).join(","),
                          });
                          navigate(`/log?${params.toString()}`);
                        }
                      }}
                    />
                  ) : (
                    <WorkoutPreviewCard
                    preview={workoutPreview}
                    answers={workoutAnswers}
                    savedWorkoutId={savedWorkoutId}
                    isSaving={saveWorkoutMutation.isPending}
                    canSave={canSaveWorkout}
                    saveLimitReached={savedWorkoutLimitReached}
                    onSave={() => saveWorkoutMutation.mutate(workoutPreview)}
                    onUpgrade={() => openProOffer("unlimited saved workouts")}
                    canStartWithoutSaving={profileWorkoutBuilder && !welcomeWorkoutMode}
                    showAdjustAnswers={Boolean(workoutAnswers) && !welcomeWorkoutMode}
                    showHubAction={welcomeWorkoutMode}
                    onOpenHub={() => navigate("/hub?preview=onboarding")}
                    onAdjustAnswers={() => {
                      setWorkoutPreview(null);
                      setSavedWorkoutId(null);
                      setProfileWorkoutBuilder(false);
                      setWorkoutBuilderMode(true);
                    }}
                    onStart={() => {
                      if (savedWorkoutId) navigate(`/log?workoutId=${encodeURIComponent(savedWorkoutId)}`);
                      else if (profileWorkoutBuilder) {
                        const params = new URLSearchParams({
                          startDrills: workoutPreview.drills.map((drill) => drill.drillId).join(","),
                        });
                        navigate(`/log?${params.toString()}`);
                      }
                    }}
                    />
                  )
                )}
                {projectBuilderMode && projectPrompt && projectPrompt.options.length > 0 && !chatMutation.isPending && (
                  <div className="ml-12 w-[calc(100%-3rem)] max-w-[94%] space-y-2" aria-label="Project Builder answer choices">
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">Choose one, or type your own answer</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {projectPrompt.options.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => sendMessage(option.label, { projectBuilder: true, projectBuilderAction: "answer" })}
                          className="rounded-xl border border-orange-500/25 bg-orange-500/[0.06] px-3 py-2.5 text-left text-sm text-orange-50 transition-colors hover:border-orange-400/60 hover:bg-orange-500/[0.12] disabled:opacity-50"
                          disabled={chatMutation.isPending}
                          data-testid={`button-project-builder-option-${option.value}`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {chatMutation.isPending && !assistantStreamStartedRef.current && (
                  <div className="flex gap-3 items-center text-zinc-400 text-sm" aria-live="polite">
                    <CoachPIcon />
                    <span className="transition-all">{thinkingStage ?? "Building your answer..."}</span>
                    <span className="inline-flex gap-1" aria-hidden="true">
                      <span className="w-1 h-1 rounded-full bg-orange-400 animate-pulse" />
                      <span className="w-1 h-1 rounded-full bg-orange-400 animate-pulse [animation-delay:150ms]" />
                      <span className="w-1 h-1 rounded-full bg-orange-400 animate-pulse [animation-delay:300ms]" />
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {errorMessage && (
          <div className="flex items-center justify-between gap-3 text-xs text-red-300 py-3">
            <span>{errorMessage}</span>
            {limitReached && (
              <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-200" onClick={() => openProOffer("unlimited Coach P")}>
                View options
              </Button>
            )}
          </div>
        )}

        <div className="z-30 shrink-0 bg-[#080808] pb-9 pt-2">
          {editingMessageIndex !== null && (
            <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-orange-500/20 bg-orange-500/[0.06] px-3 py-2 text-xs text-orange-100/90">
              <span>Editing this message will replace the conversation after it.</span>
              <button
                type="button"
                onClick={cancelEditingMessage}
                className="shrink-0 rounded-full px-2 py-1 font-semibold text-zinc-300 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300/70"
                disabled={chatMutation.isPending}
                data-testid="button-coach-p-cancel-edit"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="relative flex min-h-[48px] items-center gap-2 rounded-[24px] border border-[#BA622B] bg-[#080808] px-2.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,.07),inset_0_0_0_1px_rgba(186,98,43,.12),0_0_18px_rgba(186,98,43,.2),0_8px_28px_rgba(0,0,0,.36)] backdrop-blur-2xl transition-[border-color,box-shadow] focus-within:border-[#D47A3C] focus-within:ring-2 focus-within:ring-[#BA622B]/45">
            <div className="flex min-w-0 flex-1 items-center">
              <Textarea
                ref={composerRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onFocus={() => setComposerFocused(true)}
                onBlur={() => setComposerFocused(false)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage(draft);
                  }
                }}
                placeholder={editingMessageIndex !== null ? "Edit your message..." : projectBuilderMode ? "Or type your own answer..." : profileInsightMode ? "Answer Coach P’s question..." : canSend ? "Ask Coach P anything about your game..." : "Monthly limit reached — send to view Pro options"}
                disabled={chatMutation.isPending}
                className="min-h-[34px] max-h-28 resize-none rounded-none border-0 bg-transparent px-2 py-1.5 text-[15px] text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-0"
                data-testid="textarea-coach-p"
              />
            </div>
              {chatMutation.isPending ? (
                <Button
                  type="button"
                  size="icon"
                  onClick={stopGeneration}
                  aria-label="Stop Coach P response"
                  title="Stop response"
                  className="h-9 w-9 shrink-0 rounded-full border border-white/30 bg-white/[0.08] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,.14)] transition-colors hover:bg-white/[0.16] focus-visible:ring-2 focus-visible:ring-white/70"
                  data-testid="button-stop-coach-p"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="icon"
                  onClick={() => sendMessage(draft)}
                  disabled={!draft.trim()}
                  aria-label={editingMessageIndex !== null ? "Resend edited Coach P message" : "Send message to Coach P"}
                  className={`h-9 w-9 shrink-0 rounded-full border transition-all ${
                    draft.trim()
                      ? "border-orange-100 bg-gradient-to-br from-orange-200 via-orange-400 to-orange-600 text-white shadow-[inset_0_1px_2px_rgba(255,255,255,.72),0_3px_12px_rgba(249,115,22,.32)] hover:brightness-110"
                      : "cursor-not-allowed border-white/80 bg-gradient-to-br from-white via-zinc-200 to-zinc-500 text-zinc-950 shadow-[inset_0_1px_2px_rgba(255,255,255,.9),0_0_12px_rgba(255,255,255,.38)]"
                  } disabled:!opacity-100`}
                  data-testid="button-send-coach-p"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              )}
          </div>
          <p className="mt-1 hidden text-center text-[10px] tracking-wide text-zinc-700 sm:block">Shift + Enter for a new line</p>
        </div>
      </main>
    </div>
  );
}