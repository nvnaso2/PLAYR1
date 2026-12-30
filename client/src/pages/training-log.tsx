import { Fragment, useState, useMemo, useEffect, useRef, startTransition } from "react";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useLocation, useSearch, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest, nativeFetch } from "@/lib/queryClient";
import { useAdmin } from "@/hooks/use-admin";
import { DrillCard } from "@/components/drill-card";
import { WorkoutStartChoice } from "@/components/workout-start-choice";
import { DrillDiagramBuilder } from "@/components/drill-diagram-builder";
import type { DrillDiagram } from "@/components/drill-diagram-builder";
import { BallHandlingDiagramBuilder } from "@/components/ball-handling-diagram-builder";
import type { BallHandlingDiagramData } from "@/components/ball-handling-diagram-builder";
import { track } from "@/lib/track";
import {
  applyWorkoutPlannedTarget,
  getPlannedMetricTarget,
  isDribbleMetric,
  separateDribbleTargetValues,
} from "@/lib/drill-tracking-targets";
import { getDrillVariationShotTarget } from "@/lib/drill-variation-target";
import { 
  Plus, 
  Clock, 
  Target, 
  BarChart3,
  Calendar,
  Play,
  Save,
  X,
  Dumbbell,
  User,
  ArrowLeft,
  Bookmark,
  ChevronRight,
  ChevronDown,
  Layers,
  LibraryBig,
  GraduationCap,
  Goal,
  Sparkles,
  Copy,
  Eye,
  Pencil,
  MoreVertical,
  Timer,
  Check,
  Trophy,
  Crosshair,
  Crown,
  Medal,
  Trash2,
  Globe,
  Upload,
  Video,
  Star,
  BookMarked,
  Heart,
  Search,
  Loader2,
  Share2,
  Info,
} from "lucide-react";
import { format } from "date-fns";
import type { Drill, DrillDiagramData, TrainingLog, DrillMetric, MetricTemplate, Workout, WorkoutDrill, ShotLocationDB, Challenge, UserChallenge } from "@shared/schema";
import { CHALLENGE_CATEGORIES, CHALLENGE_METRICS, DRILL_CATEGORIES, DIFFICULTY_LEVELS, insertDrillSchema, insertWorkoutSchema } from "@shared/schema";
import { HalfCourtMap, ShotChartButton, type ShotData } from "@/components/half-court-map";
import { FreeShotMode, LiveShotCounter } from "@/components/free-shoot-mode";
import { WorkoutShareDialog } from "@/components/workout-share-dialog";
import { DrillTimer } from "@/components/drill-timer";
import { BallHandlingCountdown } from "@/components/ball-handling-countdown";
import { QuickCompleteWorkout } from "@/components/quick-complete-workout";
import { getEstimatedDrillDurationMinutes } from "@shared/drill-duration";
import {
  clearWorkoutDraft,
  readWorkoutDraft,
  saveWorkoutDraft,
  WORKOUT_DRAFT_CHANGE_EVENT,
  WORKOUT_RETURN_TO_KEY,
  normalizeWorkoutReturnTo,
  type FreeShootWorkoutDraft,
} from "@/lib/workout-draft";
import { DrillDetailScreen } from "@/pages/drill";
import { WorkoutPreviewCard } from "@/components/workout-preview-card";
import { WorkoutPreviewDialog } from "@/components/workout-preview-dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { countSavedWorkouts, getSavedWorkoutLimit, isAtSavedWorkoutLimit } from "@shared/workout-limits";
import { DAY_TWO_RANGE_WORKOUT_ID, dayTwoWorkoutArt, dayTwoWorkoutTotals } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID, volumeWorkoutArt, volumeWorkoutCardArt, volumeWorkoutDrills } from "@/lib/day-three-workout-art";
import { isAnalyticsDemoWorkoutId } from "@shared/workout-library-visibility";
import {
  getShootingBaselineDrillKey,
  getShootingBaselineOption,
  type ShootingBaselineVariant,
} from "@shared/shooting-baseline";
import { SHOOTING_BASELINE_WORKOUT_ID } from "@shared/onboarding-workout-ids";

type DrillMetricWithTemplate = DrillMetric & { template: MetricTemplate };
const EMPTY_DRILL_METRICS: DrillMetricWithTemplate[] = [];

type WorkoutWithDrills = {
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
};

type WorkoutDrillEntry = {
  drillId: string;
  drill: Drill;
  courseEntryKey?: string;
  courseVariationIds?: string[];
  courseVariationLabel?: string;
  courseCustomType?: "check" | "custom-shooting";
  courseCustomTitle?: string;
  duration: number;
  plannedSets?: number | null;
  plannedReps?: number | null;
  plannedMetricTargets?: Record<string, number>;
  coachingNotes?: string | null;
  cohortMetricCategory?: "catchAndShoot" | "onTheMove" | "freeThrows";
  notes: string;
  metrics: Record<string, number>;
  drillMetrics: DrillMetricWithTemplate[];
  shotLocation?: string;
  shotsAttempted?: number;
  shotsMade?: number;
  trackToChallengeIds?: string[]; // IDs of challenges to update progress for
};

const CUSTOM_DRILL_CATEGORIES = DRILL_CATEGORIES.filter(
  (category) => category !== "film-session" && category !== "workouts",
);

type WorkoutMode = "complete" | "track";
type ThreeForThreeLaunch = {
  slot: "baseline" | "builder" | "personalized";
  mode: WorkoutMode;
  baselineVariant?: ShootingBaselineVariant;
};
const THREE_FOR_THREE_LAUNCH_STORAGE_KEY = "playr1-three-for-three-launch";

function parseThreeForThreeLaunch(params: URLSearchParams): ThreeForThreeLaunch | null {
  const slot = params.get("challengeSlot");
  if (slot === "baseline") {
    return {
      slot,
      mode: params.get("mode") === "track" ? "track" : "complete",
      baselineVariant: getShootingBaselineOption(params.get("baselineVariant")).id,
    };
  }
  if (slot === "builder" || slot === "personalized") {
    return { slot, mode: params.get("mode") === "track" ? "track" : "complete" };
  }
  return null;
}

function readStoredThreeForThreeLaunch(): ThreeForThreeLaunch | null {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(THREE_FOR_THREE_LAUNCH_STORAGE_KEY) ?? "null");
    if (!value || typeof value !== "object") return null;
    const launch = value as Partial<ThreeForThreeLaunch>;
    if (!["baseline", "builder", "personalized"].includes(launch.slot ?? "")) return null;
    return {
      slot: launch.slot as ThreeForThreeLaunch["slot"],
      mode: launch.mode === "track" ? "track" : "complete",
      ...(launch.slot === "baseline"
        ? { baselineVariant: getShootingBaselineOption(launch.baselineVariant).id }
        : {}),
    };
  } catch {
    return null;
  }
}

const isTrackingWorkoutMode = (mode: WorkoutMode): boolean => mode === "track";
const getWorkoutEntryKey = (entry: WorkoutDrillEntry) => entry.courseEntryKey ?? entry.drillId;

// Use insert schemas from shared/schema.ts with UI-specific extensions
const createDrillFormSchema = insertDrillSchema.pick({
  title: true,
  description: true,
  category: true,
  difficulty: true,
  trackShots: true,
}).extend({
  title: z.string().min(1, "Title is required"),
  durationMinutes: z.number().int().min(1, "Enter at least 1 minute").max(240, "Enter 240 minutes or less").nullable().optional(),
  trackShots: z.boolean().default(false),
  isShared: z.boolean().default(false),
});

type CreateDrillFormData = z.infer<typeof createDrillFormSchema>;

const saveWorkoutFormSchema = insertWorkoutSchema.pick({
  name: true,
  description: true,
  category: true,
}).extend({
  name: z.string().min(1, "Workout name is required"),
});

type SaveWorkoutFormData = z.infer<typeof saveWorkoutFormSchema>;

export default function TrainingLogPage() {
  const { openProOffer } = useProUpgrade();
  const { toast } = useToast();
  const searchParams = useSearch();
  const routeParams = new URLSearchParams(searchParams);
  const threeForThreeLaunch = parseThreeForThreeLaunch(routeParams);
  const [activeThreeForThreeLaunch, setActiveThreeForThreeLaunch] = useState<ThreeForThreeLaunch | null>(
    () => threeForThreeLaunch ?? readStoredThreeForThreeLaunch(),
  );
  const persistThreeForThreeLaunch = (launch: ThreeForThreeLaunch | null) => {
    setActiveThreeForThreeLaunch(launch);
    try {
      if (launch) window.sessionStorage.setItem(THREE_FOR_THREE_LAUNCH_STORAGE_KEY, JSON.stringify(launch));
      else window.sessionStorage.removeItem(THREE_FOR_THREE_LAUNCH_STORAGE_KEY);
    } catch {
      // Challenge progress still works when session storage is unavailable.
    }
  };
  const isCatalogDrillCreate = routeParams.get("catalog") === "1";
  const catalogEditDrillId = routeParams.get("editDrillId");
  const isCatalogDrillEdit = isCatalogDrillCreate && Boolean(catalogEditDrillId);
  const requestedCatalogReturnTo = routeParams.get("returnTo") ?? "";
  const catalogCreateReturnTo = requestedCatalogReturnTo.startsWith("/admin/drill-tags")
    ? requestedCatalogReturnTo
    : "/admin/drill-tags";
  const requestedDrillCategory = routeParams.get("category");
  const createDrillDefaultCategory = DRILL_CATEGORIES.find((category) => category === requestedDrillCategory) ?? "ball-handling";
  const showWorkoutChoiceOnReturn = routeParams.get("workoutChoice") === "1";
  const [location, setLocation] = useLocation();
  const [workoutReturnTo, setWorkoutReturnTo] = useState(() => {
    const params = new URLSearchParams(searchParams);
    const requestedReturnTo = normalizeWorkoutReturnTo(params.get("returnTo"));
    if (requestedReturnTo) return requestedReturnTo;
    const startsFromDeepLink = params.has("workoutId") || params.has("startDrills") || params.has("courseWorkout");
    if (startsFromDeepLink) {
      try {
        return normalizeWorkoutReturnTo(window.sessionStorage.getItem(WORKOUT_RETURN_TO_KEY)) ?? "/hub";
      } catch {
        return "/hub";
      }
    }
    return "/log";
  });
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const { data: catalogEditData, isLoading: isCatalogEditLoading, isError: isCatalogEditError } = useQuery<{
    drill: Drill;
    metrics: Array<{ metricTemplateId: string }>;
  }>({
    queryKey: ["/api/admin/catalog-drill-editor", catalogEditDrillId],
    queryFn: async () => {
      const [drillResponse, metricsResponse] = await Promise.all([
        nativeFetch(`/api/drills/${catalogEditDrillId}`),
        nativeFetch(`/api/drills/${catalogEditDrillId}/metrics`),
      ]);
      if (!drillResponse.ok || !metricsResponse.ok) throw new Error("Failed to load drill details");
      return { drill: await drillResponse.json(), metrics: await metricsResponse.json() };
    },
    enabled: isCatalogDrillEdit && isAdmin && !isAdminLoading,
  });
  const [selectedDrillIds, setSelectedDrillIds] = useState<Set<string>>(new Set());
  const [workoutInProgress, setWorkoutInProgress] = useState(false);
  const [workoutPaused, setWorkoutPaused] = useState(false);
  const [showFreeShotMode, setShowFreeShotMode] = useState(false);
  const [freeShootDraft, setFreeShootDraft] = useState<FreeShootWorkoutDraft | null>(null);
  const [freeShootElapsedMs, setFreeShootElapsedMs] = useState(0);
  const [workoutEntries, setWorkoutEntries] = useState<WorkoutDrillEntry[]>([]);
  const [workoutMode, setWorkoutMode] = useState<WorkoutMode>("track");
  const { data: accountProfile } = useQuery<{ preferredWorkoutLoggingMode?: WorkoutMode | null }>({ queryKey: ["/api/profile"] });
  const { data: courseAvailability, isFetching: courseAvailabilityFetching } = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    staleTime: 0,
    refetchOnMount: "always",
  });
  const coursesAvailable = courseAvailability?.available === true && !courseAvailabilityFetching;
  const preferredWorkoutMode: WorkoutMode = accountProfile?.preferredWorkoutLoggingMode === "complete" ? "complete" : "track";
  const [activeWorkoutTemplateId, setActiveWorkoutTemplateId] = useState<string | null>(null);
  const [activeWorkoutName, setActiveWorkoutName] = useState("Training session");
  const [quickCompletedDrillIds, setQuickCompletedDrillIds] = useState<Set<string>>(new Set());
  const [trackedEntryIndexes, setTrackedEntryIndexes] = useState<Set<number>>(new Set());
  const [selectedTrackRoundByDrill, setSelectedTrackRoundByDrill] = useState<Record<string, number>>({});
  const [metricInputDrafts, setMetricInputDrafts] = useState<Record<string, string>>({});
  const [isCreateDrillOpen, setIsCreateDrillOpen] = useState(() => {
    return routeParams.get("create") === "1" && !isCatalogDrillEdit;
  });
  const [isDrillDiagramOpen, setIsDrillDiagramOpen] = useState(false);
  const [isMoreOptionsOpen, setIsMoreOptionsOpen] = useState(false);
  const [isSaveWorkoutOpen, setIsSaveWorkoutOpen] = useState(false);
  const [isAddDrillToWorkoutOpen, setIsAddDrillToWorkoutOpen] = useState(false);
  const [isStartWorkoutDialogOpen, setIsStartWorkoutDialogOpen] = useState(false);
  const [startWorkoutDrillSearch, setStartWorkoutDrillSearch] = useState("");
  const [addWorkoutDrillSearch, setAddWorkoutDrillSearch] = useState("");
  const [selectedMetricTemplateIds, setSelectedMetricTemplateIds] = useState<string[]>([]);
  const [presetRounds, setPresetRounds] = useState<Array<{ shotLocation?: string; metricValues: Record<string, number> }>>([]);
  const [drillDiagramData, setDrillDiagramData] = useState<DrillDiagramData | null>(null);
  const [drillVideoFile, setDrillVideoFile] = useState<File | null>(null);
  const [drillVideoUploading, setDrillVideoUploading] = useState(false);
  const [drillVideoProgress, setDrillVideoProgress] = useState(0);
  const [activeView, setActiveView] = useState<"library" | "workout">("library");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isMyChallengesOpen, setIsMyChallengesOpen] = useState(false);
  const [isStartingWorkout, setIsStartingWorkout] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has("workoutId") || params.has("startDrills") || params.has("courseWorkout");
  });
  const [previewSavedWorkoutId, setPreviewSavedWorkoutId] = useState<string | null>(null);
  const [startingSavedWorkoutId, setStartingSavedWorkoutId] = useState<string | null>(null);
  const [showFavoriteDialog, setShowFavoriteDialog] = useState(false);
  const [showLoggingPreferencePrompt, setShowLoggingPreferencePrompt] = useState(false);
  const [selectedLoggingPreference, setSelectedLoggingPreference] = useState<WorkoutMode | null>(null);
  const [savingLoggingPreference, setSavingLoggingPreference] = useState<WorkoutMode | null>(null);
  const [postJournalPrompt, setPostJournalPrompt] = useState<{ type: "post-workout"; trainingLogId: string } | null>(null);
  const [completedWorkoutEntries, setCompletedWorkoutEntries] = useState<WorkoutDrillEntry[]>([]);
  const [shareSessionId, setShareSessionId] = useState<string | null>(null);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showCreateWorkoutMode, setShowCreateWorkoutMode] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showChallengeDialog, setShowChallengeDialog] = useState(false);
  const [drillInfoOpen, setDrillInfoOpen] = useState<Drill | null>(null);
  const [newChallenge, setNewChallenge] = useState({
    name: "",
    description: "",
    category: "shooting" as typeof CHALLENGE_CATEGORIES[number],
    metric: "makes" as typeof CHALLENGE_METRICS[number],
    goalType: "total" as "total" | "consecutive" | "timed",
    targetValue: 100,
    timeLimit: undefined as number | undefined
  });
  
  const [isSavingWorkout, setIsSavingWorkout] = useState(false);
  
  // Single workout-level timer state
  const [workoutStartTime, setWorkoutStartTime] = useState<number | null>(null);
  const [workoutElapsedOffsetMs, setWorkoutElapsedOffsetMs] = useState(0);
  const [, setWorkoutTimerTick] = useState(0);
  // Manual duration override — user can type in actual minutes if timer was inaccurate
  // drillId → timestamp (ms) when that drill was first added to the session
  const [drillStartTimes, setDrillStartTimes] = useState<Record<string, number>>({});
  const [pendingProgramCompletion, setPendingProgramCompletion] = useState<{ enrollmentId: string; programItemId: string } | null>(null);
  const [pendingCohortCheckIn, setPendingCohortCheckIn] = useState<number | null>(null);
  const refuseToReplacePausedWorkout = () => {
    if (!workoutPaused && readWorkoutDraft()?.paused !== true) return false;
    toast({
      title: "Resume or discard your paused workout",
      description: "Your progress is saved. Resume or discard it before starting another workout.",
    });
    return true;
  };
  useEffect(() => {
    if (!workoutInProgress && !workoutPaused && accountProfile?.preferredWorkoutLoggingMode) {
      setWorkoutMode(accountProfile.preferredWorkoutLoggingMode);
    }
  }, [accountProfile?.preferredWorkoutLoggingMode, workoutInProgress, workoutPaused]);

  const saveWorkoutLoggingPreference = async (mode: WorkoutMode) => {
    setSavingLoggingPreference(mode);
    try {
      await apiRequest("PUT", "/api/profile/workout-logging-preference", { mode });
      setSelectedLoggingPreference(mode);
      setWorkoutMode(mode);
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({ title: "Preference saved", description: `${mode === "complete" ? "Quick Complete" : "Track Stats"} is now your default.` });
    } catch (error) {
      toast({ title: "Could not save preference", description: error instanceof Error ? error.message : "Try again.", variant: "destructive" });
    } finally {
      setSavingLoggingPreference(null);
    }
  };

  // Restore either an active draft or a workout the player previously paused.
  useEffect(() => {
    const draft = readWorkoutDraft();
    if (!draft) return;

    if (draft.freeShoot) {
      setFreeShootDraft(draft.freeShoot);
      setFreeShootElapsedMs(draft.elapsedOffsetMs);
      setWorkoutPaused(draft.paused);
      setShowFreeShotMode(!draft.paused);
      return;
    }

    setWorkoutEntries(draft.workoutEntries as WorkoutDrillEntry[]);
    setWorkoutInProgress(!draft.paused);
    setWorkoutPaused(draft.paused);
    setWorkoutStartTime(draft.workoutStartTime);
    setWorkoutElapsedOffsetMs(draft.elapsedOffsetMs);
    setDrillStartTimes(draft.drillStartTimes);
    setWorkoutMode(draft.workoutMode);
    setQuickCompletedDrillIds(new Set(draft.quickCompletedDrillIds));
    setTrackedEntryIndexes(new Set(draft.trackedEntryIndexes));
    setSelectedTrackRoundByDrill(draft.selectedTrackRoundByDrill);
    setMetricInputDrafts(draft.metricInputDrafts);
    setActiveWorkoutTemplateId(draft.activeWorkoutTemplateId);
    setActiveWorkoutName(draft.activeWorkoutName);
    setPendingProgramCompletion(draft.pendingProgramCompletion);
    setPendingCohortCheckIn(draft.pendingCohortCheckIn);
    setWorkoutReturnTo(draft.returnTo ?? workoutReturnTo);
    setActiveView(draft.paused ? "library" : "workout");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resume is requested from the app-wide dock so it works from any page.
  useEffect(() => {
    if (new URLSearchParams(searchParams).get("resumeWorkout") !== "1") return;
    const draft = readWorkoutDraft();
    if (draft?.paused && draft.freeShoot) {
      saveWorkoutDraft({
        ...draft,
        paused: false,
        workoutStartTime: Date.now(),
      });
      setFreeShootDraft(draft.freeShoot);
      setFreeShootElapsedMs(draft.elapsedOffsetMs);
      setWorkoutPaused(false);
      setShowFreeShotMode(true);
    } else if (draft?.paused) {
      setWorkoutEntries(draft.workoutEntries as WorkoutDrillEntry[]);
      setDrillStartTimes(draft.drillStartTimes);
      setWorkoutMode(draft.workoutMode);
      setQuickCompletedDrillIds(new Set(draft.quickCompletedDrillIds));
      setTrackedEntryIndexes(new Set(draft.trackedEntryIndexes));
      setSelectedTrackRoundByDrill(draft.selectedTrackRoundByDrill);
      setMetricInputDrafts(draft.metricInputDrafts);
      setActiveWorkoutTemplateId(draft.activeWorkoutTemplateId);
      setActiveWorkoutName(draft.activeWorkoutName);
      setPendingProgramCompletion(draft.pendingProgramCompletion);
      setPendingCohortCheckIn(draft.pendingCohortCheckIn);
      setWorkoutReturnTo(draft.returnTo ?? workoutReturnTo);
      setWorkoutElapsedOffsetMs(draft.elapsedOffsetMs);
      setWorkoutStartTime(Date.now());
      setWorkoutInProgress(true);
      setWorkoutPaused(false);
      setActiveView("workout");
    }
    setLocation("/log", { replace: true });
  }, [searchParams, setLocation]);

  // Keep every active or paused draft current; paused drafts remain available while browsing.
  useEffect(() => {
    if ((workoutInProgress || workoutPaused) && workoutEntries.length > 0) {
      saveWorkoutDraft({
        version: 1,
        paused: workoutPaused,
        workoutEntries,
        workoutStartTime,
        elapsedOffsetMs: workoutElapsedOffsetMs,
        drillStartTimes,
        workoutMode,
        quickCompletedDrillIds: Array.from(quickCompletedDrillIds),
        trackedEntryIndexes: Array.from(trackedEntryIndexes),
        selectedTrackRoundByDrill,
        metricInputDrafts,
        activeWorkoutTemplateId,
        activeWorkoutName,
        pendingProgramCompletion,
        pendingCohortCheckIn,
        returnTo: workoutReturnTo,
      });
    }
  }, [
    workoutInProgress,
    workoutPaused,
    workoutEntries,
    workoutStartTime,
    workoutElapsedOffsetMs,
    drillStartTimes,
    workoutMode,
    quickCompletedDrillIds,
    trackedEntryIndexes,
    selectedTrackRoundByDrill,
    metricInputDrafts,
    activeWorkoutTemplateId,
    activeWorkoutName,
    pendingProgramCompletion,
    pendingCohortCheckIn,
    workoutReturnTo,
  ]);

  // Auto-start the timer the moment a workout begins — no manual button needed
  useEffect(() => {
    if (workoutInProgress && !workoutStartTime) {
      setWorkoutStartTime(Date.now());
    }
  }, [workoutInProgress]);

  // Tick effect — rerenders the header clock every second while timer runs
  useEffect(() => {
    if (!workoutStartTime) return;
    const interval = setInterval(() => setWorkoutTimerTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [workoutStartTime]);

  // Format a millisecond duration into M:SS or H:MM:SS
  const formatMs = (ms: number): string => {
    const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Format a stored minutes value for display — handles 0 from very short sessions
  const formatDuration = (minutes: number): string => {
    if (!minutes || minutes <= 0) return "< 1 min";
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  // Current workout elapsed display (re-renders via workoutTimerTick)
  const workoutElapsed = formatMs(
    workoutElapsedOffsetMs + (workoutStartTime ? Date.now() - workoutStartTime : 0),
  );

  // Converts an absolute timestamp to "X:XX into workout"
  const relativeTime = (timestamp: number): string => {
    if (!workoutStartTime) return "";
    return formatMs(timestamp - workoutStartTime);
  };

  // Stamp a drill's start time (only sets once — preserves original)
  const stampDrillStart = (drillId: string) => {
    setDrillStartTimes(prev => prev[drillId] ? prev : { ...prev, [drillId]: Date.now() });
  };
  
  // Free Shoot / Live Record state
  const [recordingEntryIndex, setRecordingEntryIndex] = useState<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (params.get("freeShoot") !== "1") return;
    setShowFreeShotMode(true);
    params.delete("freeShoot");
    const remainingQuery = params.toString();
    setLocation(remainingQuery ? `/log?${remainingQuery}` : "/log", { replace: true });
  }, [searchParams, setLocation]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (params.get("createChallenge") !== "1" || isAdminLoading) return;
    if (isAdmin) {
      setShowChallengeDialog(true);
    } else {
      setLocation("/log", { replace: true });
    }
  }, [isAdmin, isAdminLoading, searchParams, setLocation]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (params.get("myChallenges") !== "1" || isAdminLoading) return;
    if (isAdmin) {
      setIsMyChallengesOpen(true);
    } else {
      setLocation("/log", { replace: true });
    }
  }, [isAdmin, isAdminLoading, searchParams, setLocation]);

  // View/Edit log state
  const [viewEditLogId, setViewEditLogId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [returnToViewAfterEdit, setReturnToViewAfterEdit] = useState(false);
  const [editLogDuration, setEditLogDuration] = useState(0);
  const [editLogDate, setEditLogDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [editLogTime, setEditLogTime] = useState(() => format(new Date(), "HH:mm"));
  const [isPastSessionOpen, setIsPastSessionOpen] = useState(false);
  const [pastSessionDate, setPastSessionDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [pastSessionTime, setPastSessionTime] = useState(() => format(new Date(), "HH:mm"));
  const [pastSessionDuration, setPastSessionDuration] = useState(30);
  const [editLogNotes, setEditLogNotes] = useState("");
  const [editLogMetrics, setEditLogMetrics] = useState<Record<string, number>>({});
  const [editLogShotLocation, setEditLogShotLocation] = useState<string | null>(null);
  const [editLogShotsAttempted, setEditLogShotsAttempted] = useState<number | null>(null);
  const [editLogShotsMade, setEditLogShotsMade] = useState<number | null>(null);

  // Fetch Handlz drills (admin drills with userId = null) - server filters correctly
  const { data: handlzDrills, isLoading: handlzDrillsLoading, isError: drillsLoadError, refetch: refetchDrills } = useQuery<Drill[]>({
    queryKey: ['/api/drills'],
    select: (drills) => drills.filter(d => d.userId === null),
  });

  // Fetch user's personal drills using the dedicated endpoint
  const { data: personalDrills, isLoading: personalDrillsLoading } = useQuery<Drill[]>({
    queryKey: ['/api/user/my-drills'],
  });

  // Fetch community drills (shared by other users)
  const { data: communityDrills, isLoading: communityDrillsLoading } = useQuery<Drill[]>({
    queryKey: ['/api/drills/community'],
  });

  // Fetch shot locations from Admin Picklists (DB-managed)
  const { data: shotLocationOptions } = useQuery<ShotLocationDB[]>({
    queryKey: ['/api/shot-locations'],
    select: (locs) => locs.filter(l => l.active).sort((a, b) => a.sortOrder - b.sortOrder),
  });
  
  // Combined drills for lookup
  const allDrills = useMemo(() => {
    const combined: Drill[] = [];
    if (handlzDrills) combined.push(...handlzDrills);
    if (personalDrills) combined.push(...personalDrills);
    if (communityDrills) combined.push(...communityDrills);
    return combined;
  }, [handlzDrills, personalDrills, communityDrills]);

  const quickWorkoutEntries = useMemo(
    () => Array.from(new Map(workoutEntries.map((entry) => [getWorkoutEntryKey(entry), entry])).values()),
    [workoutEntries]
  );

  // Handle drill query parameter - auto-start workout with specified drill
  const drillParamHandled = useRef(false);
  
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam === 'workout' || tabParam === 'library') {
      setActiveView(tabParam);
    } else if (tabParam === "history") {
      setIsHistoryOpen(true);
    }
  }, []);

  useEffect(() => {
    // Only handle the drill param once, and wait until drill queries have finished loading
    const isDrillsLoading = handlzDrillsLoading || personalDrillsLoading || communityDrillsLoading;
    if (drillParamHandled.current || isDrillsLoading) return;

    const urlParams = new URLSearchParams(window.location.search);
    const drillId = urlParams.get('drill');
    if (!drillId) return;

    drillParamHandled.current = true;
        if (refuseToReplacePausedWorkout()) {
          setLocation("/log", { replace: true });
          return;
        }

    (async () => {
      try {
        // Try library first; fall back to direct API fetch (e.g. AI-generated daily challenge drills)
        let drill: Drill | undefined = allDrills?.find(d => d.id === drillId);
        if (!drill) {
          const res = await nativeFetch(`/api/drills/${drillId}`);
          if (res.ok) drill = await res.json();
        }
        if (!drill) return;

        const entries = await buildDrillEntries(drillId, drill);
        setActiveWorkoutTemplateId(null);
        setActiveWorkoutName(drill.title);
        setWorkoutMode(preferredWorkoutMode);
        setQuickCompletedDrillIds(new Set());
        setTrackedEntryIndexes(new Set());
        setSelectedTrackRoundByDrill({});
        setMetricInputDrafts({});
        setWorkoutEntries(entries);
        setWorkoutPaused(false);
        setWorkoutElapsedOffsetMs(0);
        setWorkoutStartTime(Date.now());
        setWorkoutInProgress(true);
        setActiveView("workout");
        const now = Date.now();
        setDrillStartTimes(entries.reduce((acc, entry) => ({ ...acc, [entry.drillId]: now }), {} as Record<string, number>));

        // Clear the URL parameter
        setLocation('/log', { replace: true });
      } catch (error) {
        console.error('Failed to start drill workout:', error);
      }
    })();
  }, [handlzDrillsLoading, personalDrillsLoading, communityDrillsLoading, allDrills, setLocation]);

  // Fetch workouts
  const { data: handlzWorkouts, isLoading: handlzWorkoutsLoading } = useQuery<Workout[]>({
    queryKey: ['/api/workouts/handlz'],
  });

  const {
    data: personalWorkouts,
    isLoading: personalWorkoutsLoading,
    isError: personalWorkoutsError,
    refetch: refetchPersonalWorkouts,
  } = useQuery<Array<Workout & { isAssigned?: boolean }>>({
    queryKey: ['/api/workouts/personal'],
  });
  const savedWorkoutCount = countSavedWorkouts(personalWorkouts ?? []);
  const { data: workoutSubscription, isLoading: workoutSubscriptionLoading } = useQuery<{ plan?: string }>({
    queryKey: ['/api/billing/subscription'],
  });
  const savedWorkoutLimit = getSavedWorkoutLimit(workoutSubscription?.plan);
  const savedWorkoutLimitReached = !personalWorkoutsLoading
    && !workoutSubscriptionLoading
    && isAtSavedWorkoutLimit(savedWorkoutCount, savedWorkoutLimit);
  const { data: workoutLibraryData } = useQuery<WorkoutWithDrills[]>({
    queryKey: ["/api/workouts/library"],
  });
  const savedWorkoutCards = useMemo(
    () => (personalWorkouts ?? [])
      .filter((workout) => !workout.isAssigned && !isAnalyticsDemoWorkoutId(workout.id))
      .map((workout, index) => ({
      workout,
      number: String(index + 1),
      drills: workoutLibraryData?.find((entry) => entry.workout.id === workout.id)?.drills ?? [],
      })),
    [personalWorkouts, workoutLibraryData],
  );
  const selectedSavedWorkout = savedWorkoutCards.find(({ workout }) => workout.id === previewSavedWorkoutId) ?? null;

  // Fetch training logs
  type TrainingLogWithMetricsResponse = TrainingLog & { metrics: Array<{ metricId: string; value: string | null }> };
  const { data: logs, isLoading: logsLoading } = useQuery<TrainingLogWithMetricsResponse[]>({
    queryKey: ['/api/training-logs'],
  });
  const [historySessionId, setHistorySessionId] = useState<string | null>(null);

  // Fetch metric templates for displaying stats
  const { data: metricTemplates } = useQuery<MetricTemplate[]>({
    queryKey: ['/api/metric-templates'],
  });

  // Fetch user's active challenges for tracking
  const { data: activeChallenges } = useQuery<Array<UserChallenge & { challenge: Challenge }>>({
    queryKey: ['/api/challenges/my-challenges'],
  });

  const { data: favoriteDrillIds } = useQuery<string[]>({
    queryKey: ['/api/user/favorite-drills'],
  });

  // Group drills by category
  const groupByCategory = (drills: Drill[]) => {
    const grouped: Record<string, Drill[]> = {};
    drills.forEach(drill => {
      const cat = drill.category || 'other';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(drill);
    });
    return grouped;
  };

  
  const drillsLoading = handlzDrillsLoading || personalDrillsLoading || communityDrillsLoading;

  // Get active challenges that match a drill's category
  const getMatchingChallenges = (drillCategory: string) => {
    if (!activeChallenges) return [];
    // Map drill categories to challenge categories
    const categoryMap: Record<string, string> = {
      'shooting': 'shooting',
      'ball-handling': 'ball-handling',
      'passing': 'passing',
      'finishing': 'shooting', // Finishing drills can track to shooting challenges
      'workouts': 'workout',
      'defense': 'workout',
      'film-session': 'workout',
    };
    const challengeCategory = categoryMap[drillCategory] || drillCategory;
    return activeChallenges.filter(uc => 
      !uc.isCompleted && uc.challenge.category === challengeCategory
    );
  };

  // Create drill form
  const createDrillForm = useForm<CreateDrillFormData>({
    resolver: zodResolver(createDrillFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: createDrillDefaultCategory,
      difficulty: "beginner",
      durationMinutes: undefined,
      trackShots: false,
      isShared: false,
    },
  });
  const initializedCatalogEditId = useRef<string | null>(null);
  useEffect(() => {
    if (!isCatalogDrillEdit || !catalogEditDrillId || !catalogEditData || isCatalogEditLoading) return;
    if (initializedCatalogEditId.current === catalogEditDrillId) return;
    initializedCatalogEditId.current = catalogEditDrillId;
    const drill = catalogEditData.drill;
    createDrillForm.reset({
      title: drill.title,
      description: drill.description ?? "",
      category: drill.category,
      difficulty: drill.difficulty,
      durationMinutes: drill.duration != null ? Math.max(1, Math.round(drill.duration / 60)) : undefined,
      trackShots: drill.trackShots ?? false,
      isShared: drill.isShared ?? false,
    });
    setDrillDiagramData(drill.diagramData ?? null);
    setPresetRounds(((drill as Drill & { presetRounds?: Array<{ shotLocation?: string; metricValues: Record<string, number> }> }).presetRounds ?? []));
    setSelectedMetricTemplateIds(catalogEditData.metrics.map((metric) => metric.metricTemplateId));
    setIsCreateDrillOpen(true);
  }, [catalogEditData, catalogEditDrillId, createDrillForm, isCatalogDrillEdit, isCatalogEditLoading]);
  const failedCatalogEditRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isCatalogDrillEdit || !catalogEditDrillId || !isCatalogEditError || isCatalogEditLoading) return;
    if (failedCatalogEditRef.current === catalogEditDrillId) return;
    failedCatalogEditRef.current = catalogEditDrillId;
    toast({ title: "Could not load this drill", variant: "destructive" });
    setLocation(catalogCreateReturnTo);
  }, [catalogCreateReturnTo, catalogEditDrillId, isCatalogDrillEdit, isCatalogEditError, isCatalogEditLoading, setLocation, toast]);
  const createDrillTrackShots = createDrillForm.watch("trackShots");
  const createDrillCategory = createDrillForm.watch("category");
  const isBallHandlingDrill = createDrillCategory === "ball-handling";
  const hasCompatibleDrillDiagram = Boolean(
    drillDiagramData?.elements.length
    && (isBallHandlingDrill ? drillDiagramData.mode === "ball-handling" : drillDiagramData.mode !== "ball-handling"),
  );

  const resetCreateDrillDialog = () => {
    setIsCreateDrillOpen(false);
    setIsDrillDiagramOpen(false);
    setIsMoreOptionsOpen(false);
    createDrillForm.reset();
    setSelectedMetricTemplateIds([]);
    setPresetRounds([]);
    setDrillDiagramData(null);
    setDrillVideoFile(null);
    setDrillVideoUploading(false);
    setDrillVideoProgress(0);
    if (isCatalogDrillCreate) setLocation(catalogCreateReturnTo);
  };

  // Save workout form
  const saveWorkoutForm = useForm<SaveWorkoutFormData>({
    resolver: zodResolver(saveWorkoutFormSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
    },
  });

  // Create drill mutation
  const createDrillMutation = useMutation({
    mutationFn: async (data: CreateDrillFormData) => {
      if (!hasCompatibleDrillDiagram) {
        throw new Error(`Add at least one marker to the ${isBallHandlingDrill ? "ball-handling" : "court"} diagram.`);
      }
      const { durationMinutes, ...drillData } = data;
      let videoUrl: string | null = null;
      if (drillVideoFile) {
        setDrillVideoUploading(true);
        setDrillVideoProgress(10);
        const metaRes = await nativeFetch("/api/user/uploads/request-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: drillVideoFile.name, size: drillVideoFile.size, contentType: drillVideoFile.type || "video/mp4" }),
        });
        if (!metaRes.ok) throw new Error("Failed to get upload URL");
        const { uploadURL, objectPath } = await metaRes.json();
        setDrillVideoProgress(30);
        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          body: drillVideoFile,
          headers: { "Content-Type": drillVideoFile.type || "video/mp4" },
        });
        if (!uploadRes.ok) throw new Error("Video upload failed");
        setDrillVideoProgress(100);
        setDrillVideoUploading(false);
        videoUrl = objectPath;
      }
      const method = isCatalogDrillEdit ? "PUT" : "POST";
      const endpoint = isCatalogDrillCreate
        ? isCatalogDrillEdit
          ? `/api/drills/${catalogEditDrillId}`
          : "/api/drills"
        : "/api/user/drills";
      const tagReviewNeeds = isCatalogDrillEdit && videoUrl && catalogEditData
        ? (catalogEditData.drill.tagReviewNeeds ?? []).filter((need) => need !== "video")
        : undefined;
      const response = await apiRequest(method, endpoint, {
        ...drillData,
        duration: durationMinutes != null ? durationMinutes * 60 : null,
        diagramData: drillDiagramData,
        ...(videoUrl ? { videoUrl } : {}),
        ...(isCatalogDrillEdit ? { presetRounds } : presetRounds.length > 0 ? { presetRounds } : {}),
        ...(tagReviewNeeds ? { tagReviewNeeds } : {}),
      });
      const newDrill = await response.json();
      if (selectedMetricTemplateIds.length > 0 || isCatalogDrillEdit) {
        await apiRequest("POST", `/api/drills/${newDrill.id}/metrics`, { 
          metricTemplateIds: selectedMetricTemplateIds 
        });
      }
      return newDrill;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/my-drills'] });
      if (isCatalogDrillCreate) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/drill-tag-review"] });
      }
      if (isCatalogDrillEdit && catalogEditDrillId) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/catalog-drill-editor", catalogEditDrillId] });
        queryClient.invalidateQueries({ queryKey: ["/api/drills", catalogEditDrillId, "metrics"] });
      }
      toast({ title: isCatalogDrillEdit ? "Drill updated successfully" : "Drill created successfully" });
      resetCreateDrillDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create drill", description: error.message, variant: "destructive" });
      setDrillVideoUploading(false);
      setDrillVideoProgress(0);
    },
  });

  // Save workout mutation
  const saveWorkoutMutation = useMutation({
    mutationFn: async (data: SaveWorkoutFormData & { drillIds?: string[]; asFavorite?: boolean }) => {
      const drillIds = data.drillIds || workoutEntries.map(e => e.drillId);
      const totalDuration = workoutEntries.length > 0
        ? workoutEntries.reduce((sum, e) => sum + e.duration, 0)
        : drillIds.reduce((sum, drillId) => {
          const drill = allDrills?.find((item) => item.id === drillId);
          return sum + (drill ? getEstimatedDrillDurationMinutes(drill) ?? 0 : 0);
        }, 0);
      return await apiRequest("POST", "/api/workouts", {
        name: data.name,
        description: data.description,
        category: data.category === "none" ? null : (data.category || null),
        estimatedDuration: totalDuration,
        drillIds,
        isFavorite: data.asFavorite || false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/workouts/personal'] });
      queryClient.invalidateQueries({ queryKey: ['/api/workouts/library'] });
      toast({ title: "Workout saved successfully" });
      setIsSaveWorkoutOpen(false);
      setShowCreateWorkoutMode(false);
      saveWorkoutForm.reset();
    },
    onError: (error: Error) => {
      if (error.message.includes("WORKOUT_LIMIT_REACHED")) {
        queryClient.invalidateQueries({ queryKey: ['/api/workouts/personal'] });
        toast({
          title: "Free workout limit reached",
          description: "Remove a saved workout or upgrade to Pro for unlimited saves.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Failed to save workout", description: error.message, variant: "destructive" });
    },
  });

  const deleteSavedWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      await apiRequest("DELETE", `/api/workouts/${workoutId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/workouts/personal'] });
      queryClient.invalidateQueries({ queryKey: ['/api/workouts/library'] });
      toast({ title: "Workout removed" });
    },
    onError: () => {
      toast({ title: "Failed to remove workout", variant: "destructive" });
    },
  });

  const favoriteDrillMutation = useMutation({
    mutationFn: async (drillId: string) => {
      return await apiRequest("POST", `/api/user/favorite-drills/${drillId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/favorite-drills'] });
    },
  });

  const unfavoriteDrillMutation = useMutation({
    mutationFn: async (drillId: string) => {
      return await apiRequest("DELETE", `/api/user/favorite-drills/${drillId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/favorite-drills'] });
    },
  });

  const createChallengeMutation = useMutation({
    mutationFn: async (data: typeof newChallenge) => {
      const res = await apiRequest("POST", '/api/challenges', data);
      const challenge = await res.json();
      await apiRequest("POST", `/api/challenges/${challenge.id}/start`);
      return challenge;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/challenges'] });
      queryClient.invalidateQueries({ queryKey: ['/api/challenges/my-challenges'] });
      setShowChallengeDialog(false);
      if (new URLSearchParams(searchParams).get("createChallenge") === "1") {
        setLocation("/log", { replace: true });
      }
      setNewChallenge({
        name: "",
        description: "",
        category: "shooting",
        metric: "makes",
        goalType: "total",
        targetValue: 100,
        timeLimit: undefined
      });
      toast({
        title: "Challenge Started!",
        description: "Your challenge is now active and ready to track!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create challenge. Please try again.",
        variant: "destructive",
      });
    }
  });

  const startChallengeMutation = useMutation({
    mutationFn: async (challengeId: string) => {
      return await apiRequest("POST", `/api/challenges/${challengeId}/start`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/challenges/my-challenges'] });
      toast({
        title: "Challenge Started",
        description: "Good luck with your challenge!",
      });
    }
  });

  const deleteChallengeMutation = useMutation({
    mutationFn: async (challengeId: string) => {
      return await apiRequest("DELETE", `/api/challenges/${challengeId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/challenges'] });
      queryClient.invalidateQueries({ queryKey: ['/api/challenges/my-challenges'] });
      toast({ title: "Challenge deleted" });
    }
  });

  // Create training log mutation
  const createLogMutation = useMutation({
    mutationFn: async (data: { drillId: string; duration: number; notes?: string; score?: number }) => {
      return await apiRequest("POST", "/api/training-logs", data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/assigned-drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });
      track("drill_log_completed", { drillId: variables?.drillId, duration: variables?.duration });
    },
  });

  // Fetch single training log with metrics for view/edit
  type TrainingLogWithMetrics = TrainingLog & { metrics: Array<{ metricId: string; value: string | null; metricName?: string | null }> };
  const { data: viewEditLog, isLoading: viewEditLogLoading } = useQuery<TrainingLogWithMetrics>({
    queryKey: ['/api/training-logs', viewEditLogId],
    enabled: !!viewEditLogId,
  });

  // Update training log mutation
  const updateLogMutation = useMutation({
    mutationFn: async (data: { 
      id: string; 
      duration: number; 
      sessionDate: string;
      sessionTime: string;
      sessionDuration: number;
      timeZone: string;
      notes: string; 
      metrics: Array<{ metricId: string; value: number }>;
      shotLocation?: string | null;
      shotsAttempted?: number | null;
      shotsMade?: number | null;
    }) => {
      return await apiRequest("PUT", `/api/training-logs/${data.id}`, {
        duration: data.duration,
        sessionDate: data.sessionDate,
        sessionTime: data.sessionTime,
        sessionDuration: data.sessionDuration,
        timeZone: data.timeZone,
        notes: data.notes,
        metrics: data.metrics,
        shotLocation: data.shotLocation,
        shotsAttempted: data.shotsAttempted,
        shotsMade: data.shotsMade,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs', viewEditLogId] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/weekly'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/by-category'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shots'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard-training'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/trends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/hub/recommendation'] });
      toast({ title: "Training log updated" });
      setViewEditLogId(null);
      setIsEditMode(false);
      setReturnToViewAfterEdit(false);
    },
    onError: () => {
      toast({ title: "Failed to update log", variant: "destructive" });
    },
  });

  const createPastSessionMutation = useMutation({
    mutationFn: async (data: { date: string; time: string; duration: number; timeZone: string }) =>
      apiRequest("POST", "/api/training-logs/past-session", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/weekly'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/by-category'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shots'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard-training'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/trends'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/hub/recommendation'] });
      setIsPastSessionOpen(false);
      toast({ title: "Past workout added" });
    },
    onError: (error) => {
      toast({
        title: "Could not add past workout",
        description: error instanceof Error ? error.message : "Check the date and duration, then try again.",
        variant: "destructive",
      });
    },
  });

  const deleteLogMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/training-logs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/weekly'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });
      toast({ title: "Training log deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete log", variant: "destructive" });
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (logIds: string[]) => {
      await Promise.all(logIds.map(id => apiRequest("DELETE", `/api/training-logs/${id}`)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/weekly'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });
      toast({ title: "Workout session deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete session", variant: "destructive" });
    },
  });

  // Open log for viewing
  const openViewLog = (logId: string) => {
    setViewEditLogId(logId);
    setIsEditMode(false);
    setReturnToViewAfterEdit(false);
  };

  // Open log for editing
  const openEditLog = (log: TrainingLog) => {
    setViewEditLogId(log.id);
    setIsEditMode(true);
    setReturnToViewAfterEdit(false);
    const sessionLogs = log.workoutSessionId
      ? (logs ?? []).filter((entry) => entry.workoutSessionId === log.workoutSessionId)
      : [log];
    setEditLogDuration(sessionLogs.reduce((total, entry) => total + (entry.duration || 0), 0));
    setEditLogDate(log.completedAt ? format(new Date(log.completedAt), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"));
    setEditLogTime(log.completedAt ? format(new Date(log.completedAt), "HH:mm") : format(new Date(), "HH:mm"));
    setEditLogNotes(log.notes || "");
    setEditLogMetrics({});
    setEditLogShotLocation(log.shotLocation || null);
    setEditLogShotsAttempted(log.shotsAttempted ?? null);
    setEditLogShotsMade(log.shotsMade ?? null);
  };

  // Close view/edit dialog
  const closeViewEdit = () => {
    setViewEditLogId(null);
    setIsEditMode(false);
    setReturnToViewAfterEdit(false);
    setEditLogMetrics({});
    setEditLogShotLocation(null);
    setEditLogShotsAttempted(null);
    setEditLogShotsMade(null);
  };

  // Save edited log
  const saveEditedLog = async () => {
    if (!viewEditLogId || editDrillMetricsLoading) return;

    if (!editLogDate || !editLogTime || !Number.isInteger(editLogDuration) || editLogDuration < 1 || editLogDuration > 300) {
      toast({
        title: "Check the workout details",
        description: "Choose a date and start time, and enter a duration from 1 to 300 minutes.",
        variant: "destructive",
      });
      return;
    }

    const shotsMade = isEditingShootingDrill ? currentEditedShotsMade : editLogShotsMade;
    const shotsAttempted = isEditingShootingDrill ? currentEditedShotsAttempted : editLogShotsAttempted;

    if (shotsMade !== null && shotsAttempted !== null && shotsMade > shotsAttempted) {
      toast({
        title: "Check the shooting results",
        description: "Shots made cannot be greater than attempts.",
        variant: "destructive",
      });
      return;
    }

    const metricsArray = editMetricRows.map((metric) => {
      let value = Number(editLogMetrics[metric.id] ?? 0);
      if (isEditingShootingDrill && metric.id === madeResultMetric?.id) value = Number(shotsMade ?? 0);
      if (isEditingShootingDrill && metric.id === attemptsResultMetric?.id) value = Number(shotsAttempted ?? 0);
      if (isEditingShootingDrill && metric.id === missesResultMetric?.id && shotsMade !== null && shotsAttempted !== null) {
        value = Math.max(0, shotsAttempted - shotsMade);
      }
      return { metricId: metric.id, value };
    });

    updateLogMutation.mutate({
      id: viewEditLogId,
      duration: editLogDuration,
      sessionDate: editLogDate,
      sessionTime: editLogTime,
      sessionDuration: editLogDuration,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      notes: editLogNotes,
      metrics: metricsArray,
      shotLocation: editLogShotLocation,
      shotsAttempted,
      shotsMade,
    });
  };

  const savePastSession = () => {
    if (!pastSessionDate || !pastSessionTime || !Number.isInteger(pastSessionDuration)
      || pastSessionDuration < 1 || pastSessionDuration > 300) {
      toast({
        title: "Check the workout details",
        description: "Choose a date and start time, and enter a duration from 1 to 300 minutes.",
        variant: "destructive",
      });
      return;
    }
    createPastSessionMutation.mutate({
      date: pastSessionDate,
      time: pastSessionTime,
      duration: pastSessionDuration,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    });
  };

  // Look up the DB label for a shot location slug; fall back to slug-to-text
  const getLocationLabel = (slug: string): string => {
    const loc = shotLocationOptions?.find(l => l.slug === slug);
    if (loc) return loc.label;
    return slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Get formatted metrics stats for display on history cards
  const getMetricStats = (log: TrainingLogWithMetricsResponse, drillId: string) => {
    // First, check for new per-log shot fields (preferred)
    if (log.shotsAttempted && log.shotsAttempted > 0) {
      const percentage = Math.round(((log.shotsMade || 0) / log.shotsAttempted) * 100);
      return {
        attempts: log.shotsAttempted,
        made: log.shotsMade || 0,
        percentage,
        location: log.shotLocation
      };
    }
    
    // Fallback to legacy metric-based calculation for backward compatibility
    if (!log.metrics || log.metrics.length === 0) return null;
    
    const drill = allDrills?.find(d => d.id === drillId);
    if (!drill) return null;
    
    // Find metric templates for this drill
    const templateIds = log.metrics.map(m => m.metricId);
    const templates = (metricTemplates || []).filter(t => templateIds.includes(t.id));
    
    let totalAttempts = 0;
    let totalMade = 0;
    
    log.metrics.forEach(m => {
      const template = templates.find(t => t.id === m.metricId);
      if (template && m.value !== null && m.value !== "") {
        const numValue = parseFloat(m.value);
        if (!isNaN(numValue)) {
          // Track shooting stats
          const labelLower = template.label.toLowerCase();
          const nameLower = template.name.toLowerCase();
          if (labelLower.includes('attempt') || nameLower.includes('attempt')) {
            totalAttempts += numValue;
          }
          if ((labelLower.includes('made') || nameLower.includes('made')) && 
              !labelLower.includes('attempt') && !nameLower.includes('attempt')) {
            totalMade += numValue;
          }
        }
      }
    });
    
    // Calculate shooting percentage if we have attempts and made
    if (totalAttempts > 0) {
      const percentage = Math.round((totalMade / totalAttempts) * 100);
      return {
        attempts: totalAttempts,
        made: totalMade,
        percentage,
        location: undefined
      };
    }
    
    return null;
  };

  // Extract shot data for half-court map from a training log
  const getShotMapData = (log: TrainingLogWithMetrics | null): ShotData[] => {
    if (!log) return [];
    
    // First, try new per-round shot location fields from training log
    if (log.shotLocation && log.shotsAttempted) {
      return [{
        location: log.shotLocation,
        made: log.shotsMade || 0,
        attempted: log.shotsAttempted || 0
      }];
    }
    
    // Legacy logs without shot location data cannot display meaningful shot charts
    // since we don't know where the shots were taken
    return [];
  };

  // Aggregate shot data from multiple logs (for workout sessions)
  const aggregateShotData = (logs: TrainingLogWithMetricsResponse[]): ShotData[] => {
    const locationData: Record<string, { made: number; attempted: number }> = {};
    
    logs.forEach(log => {
      // Only aggregate logs that have proper shot location data
      if (log.shotLocation && log.shotsAttempted) {
        if (!locationData[log.shotLocation]) {
          locationData[log.shotLocation] = { made: 0, attempted: 0 };
        }
        locationData[log.shotLocation].made += log.shotsMade || 0;
        locationData[log.shotLocation].attempted += log.shotsAttempted || 0;
      }
      // Legacy logs without shot location are excluded from shot chart aggregation
    });
    
    return Object.entries(locationData).map(([location, data]) => ({
      location,
      made: data.made,
      attempted: data.attempted
    }));
  };

  // Toggle drill selection
  const toggleDrillSelection = (drillId: string) => {
    setSelectedDrillIds(prev => {
      const next = new Set(prev);
      if (next.has(drillId)) {
        next.delete(drillId);
      } else {
        next.add(drillId);
      }
      return next;
    });
  };

  // Fetch drill metrics for a drill
  const fetchDrillMetrics = async (drillId: string): Promise<DrillMetricWithTemplate[]> => {
    try {
      const response = await nativeFetch(`/api/drills/${drillId}/metrics`);
      if (!response.ok) return [];
      return await response.json();
    } catch {
      return [];
    }
  };

  const fetchDrillMetricsBatch = async (
    drillIds: string[],
  ): Promise<Map<string, DrillMetricWithTemplate[]> | null> => {
    const uniqueIds = [...new Set(drillIds.filter(Boolean))];
    if (uniqueIds.length === 0) return new Map();
    try {
      const response = await nativeFetch("/api/drills/batch-metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drillIds: uniqueIds }),
      });
      if (!response.ok) return null;
      const metrics: DrillMetricWithTemplate[] = await response.json();
      const byDrillId = new Map<string, DrillMetricWithTemplate[]>();
      for (const metric of metrics) {
        const existing = byDrillId.get(metric.drillId) ?? [];
        existing.push(metric);
        byDrillId.set(metric.drillId, existing);
      }
      return byDrillId;
    } catch {
      return null;
    }
  };

  const { data: editDrillMetricsData, isLoading: editDrillMetricsLoading } = useQuery<DrillMetricWithTemplate[]>({
    queryKey: ["/api/drills", viewEditLog?.drillId, "metrics", "training-log-edit"],
    queryFn: () => viewEditLog?.drillId ? fetchDrillMetrics(viewEditLog.drillId) : Promise.resolve([]),
    enabled: isEditMode && Boolean(viewEditLog?.drillId),
  });
  const editDrillMetrics = editDrillMetricsData ?? EMPTY_DRILL_METRICS;
  const editMetricRows = useMemo(() => {
    const rows = editDrillMetrics.map((metric) => ({
      id: metric.metricTemplateId,
      name: metric.template.name,
      label: metric.template.label || metric.template.name,
    }));
    const knownIds = new Set(rows.map((row) => row.id));
    (viewEditLog?.metrics || []).forEach((metric) => {
      if (knownIds.has(metric.metricId)) return;
      const template = metricTemplates?.find((item) => item.id === metric.metricId);
      rows.push({
        id: metric.metricId,
        name: template?.name || metric.metricName || "Result",
        label: template?.label || template?.name || metric.metricName || "Result",
      });
      knownIds.add(metric.metricId);
    });
    return rows;
  }, [editDrillMetrics, viewEditLog?.metrics, metricTemplates]);
  const editLogDrill = allDrills.find((drill) => drill.id === viewEditLog?.drillId);
  const isEditingShootingDrill = Boolean(editLogDrill?.trackShots || editLogDrill?.category === "shooting");
  const madeResultMetric = editMetricRows.find((metric) => {
    const name = `${metric.name} ${metric.label}`.toLowerCase();
    return (name.includes("made") || name.includes("make")) && !name.includes("attempt");
  });
  const attemptsResultMetric = editMetricRows.find((metric) => `${metric.name} ${metric.label}`.toLowerCase().includes("attempt"));
  const missesResultMetric = editMetricRows.find((metric) => `${metric.name} ${metric.label}`.toLowerCase().includes("miss"));
  const currentEditedShotsMade = madeResultMetric
    ? Number(editLogMetrics[madeResultMetric.id] ?? 0)
    : editLogShotsMade ?? 0;
  const currentEditedShotsAttempted = attemptsResultMetric
    ? Number(editLogMetrics[attemptsResultMetric.id] ?? 0)
    : missesResultMetric
      ? currentEditedShotsMade + Number(editLogMetrics[missesResultMetric.id] ?? 0)
      : editLogShotsAttempted ?? 0;

  useEffect(() => {
    if (!isEditMode || !viewEditLog || editDrillMetricsLoading) return;

    const initialMetrics: Record<string, number> = {};
    editMetricRows.forEach((metric) => {
      const savedValue = viewEditLog.metrics?.find((saved) => saved.metricId === metric.id)?.value;
      initialMetrics[metric.id] = savedValue == null ? 0 : Number(savedValue);
    });
    if (isEditingShootingDrill) {
      if (madeResultMetric && viewEditLog.shotsMade == null) {
        setEditLogShotsMade(initialMetrics[madeResultMetric.id] ?? null);
      }
      if (attemptsResultMetric && viewEditLog.shotsAttempted == null) {
        setEditLogShotsAttempted(initialMetrics[attemptsResultMetric.id] ?? null);
      }
      if (missesResultMetric && viewEditLog.shotsAttempted == null && viewEditLog.shotsMade == null) {
        setEditLogShotsAttempted(
          (initialMetrics[madeResultMetric?.id ?? ""] ?? 0) + (initialMetrics[missesResultMetric.id] ?? 0),
        );
      }
    }
    setEditLogMetrics(initialMetrics);
  }, [
    isEditMode,
    viewEditLogId,
    viewEditLog,
    editDrillMetricsLoading,
    editMetricRows,
    isEditingShootingDrill,
    madeResultMetric,
    attemptsResultMetric,
    missesResultMetric,
  ]);

  // Start workout with selected drills
  const startWorkoutFromDrills = async (mode: WorkoutMode = preferredWorkoutMode) => {
    if (refuseToReplacePausedWorkout()) return;
    if (selectedDrillIds.size === 0) {
      toast({ title: "Please select at least one drill", variant: "destructive" });
      return;
    }

    const drillIds = Array.from(selectedDrillIds);
    const metricsByDrillId = await fetchDrillMetricsBatch(drillIds);
    const entriesArrays = await Promise.all(
      drillIds.map(id => {
        const drill = allDrills?.find(d => d.id === id);
        return drill
          ? buildDrillEntries(id, drill, undefined, metricsByDrillId ? metricsByDrillId.get(id) ?? [] : undefined)
          : Promise.resolve([]);
      })
    );

    const entries = entriesArrays.flat();
    setActiveWorkoutTemplateId(null);
    setActiveWorkoutName("Open training session");
    setWorkoutMode(mode);
    setQuickCompletedDrillIds(new Set());
    setTrackedEntryIndexes(new Set());
    setSelectedTrackRoundByDrill({});
    setMetricInputDrafts({});
    setWorkoutEntries(entries);
    setPendingProgramCompletion(null);
    setPendingCohortCheckIn(null);
    setWorkoutPaused(false);
    setWorkoutElapsedOffsetMs(0);
    const now = Date.now();
    setWorkoutStartTime(now);
    setDrillStartTimes(entries.reduce((acc, entry) => ({ ...acc, [entry.drillId]: now }), {} as Record<string, number>));
    setWorkoutInProgress(true);
    setActiveView("workout");
  };

  // Preset round builder helpers (used in Create Drill dialog)
  const addPresetRound = () => {
    const metricValues: Record<string, number> = {};
    selectedMetricTemplateIds.forEach(id => { metricValues[id] = 0; });
    setPresetRounds(prev => [...prev, { metricValues }]);
  };
  const removePresetRound = (idx: number) => setPresetRounds(prev => prev.filter((_, i) => i !== idx));
  const updatePresetRoundLocation = (idx: number, slug: string) =>
    setPresetRounds(prev => prev.map((r, i) => i === idx ? { ...r, shotLocation: (slug && slug !== '__any__') ? slug : undefined } : r));
  const updatePresetRoundMetric = (idx: number, templateId: string, val: number) =>
    setPresetRounds(prev => prev.map((r, i) => i === idx ? { ...r, metricValues: { ...r.metricValues, [templateId]: val } } : r));

  // Build entries for a single drill, respecting its presets
  const buildDrillEntries = async (
    drillId: string,
    drill: Drill,
    plannedReps?: number | null,
    preloadedMetrics?: DrillMetricWithTemplate[],
    shotTargetKind?: "makes" | "attempts",
  ): Promise<WorkoutDrillEntry[]> => {
    const drillMetrics = preloadedMetrics ?? await fetchDrillMetrics(drillId);
    const rounds = (drill as any).presetRounds as Array<{ shotLocation?: string; metricValues: Record<string, number> }> | undefined;
    const targetMetric = shotTargetKind === "makes"
      ? drillMetrics.find((metric) => /made|make/i.test(`${metric.template.name} ${metric.template.label}`))
      : drillMetrics.find((metric) => /attempt/i.test(`${metric.template.name} ${metric.template.label}`))
        ?? (shotTargetKind ? undefined : drillMetrics.find((metric) =>
          /dribble|passes/i.test(`${metric.template.name} ${metric.template.label}`)
        ));
    const requestedTarget = Number(plannedReps);
    const hasPlannedTarget = Number.isFinite(requestedTarget) && requestedTarget > 0 && Boolean(targetMetric);

    // Preserve the drill's location split, but honor a workout-specific total when one exists.
    if (rounds && rounds.length > 0) {
      const adjustedRounds = hasPlannedTarget && targetMetric
        ? applyWorkoutPlannedTarget(rounds, targetMetric.metricTemplateId, requestedTarget)
        : rounds;
      return adjustedRounds.map(round => {
        const configuredMetricValues: Record<string, number> = {};
        drillMetrics.forEach(dm => {
          configuredMetricValues[dm.metricTemplateId] = Number(round.metricValues?.[dm.metricTemplateId] ?? 0);
        });
        const { metricValues, plannedMetricTargets } = separateDribbleTargetValues(
          configuredMetricValues,
          drillMetrics.filter((metric) => isDribbleMetric(metric.template)).map((metric) => metric.metricTemplateId),
        );
        return {
          drillId,
          drill,
          duration: getEstimatedDrillDurationMinutes(drill) ?? Math.max(1, Math.round((drill.duration || 300) / 60)),
          notes: "",
          metrics: metricValues,
          drillMetrics,
          ...(Object.keys(plannedMetricTargets).length ? { plannedMetricTargets } : {}),
          ...(round.shotLocation ? { shotLocation: round.shotLocation } : {}),
        };
      });
    }

    // No presets — create one editable round and retain workout-specific targets when supplied.
    const metricValues: Record<string, number> = {};
    drillMetrics.forEach(dm => { metricValues[dm.metricTemplateId] = 0; });
    if (hasPlannedTarget && targetMetric) metricValues[targetMetric.metricTemplateId] = requestedTarget;
    const { metricValues: actualMetricValues, plannedMetricTargets } = separateDribbleTargetValues(
      metricValues,
      drillMetrics.filter((metric) => isDribbleMetric(metric.template)).map((metric) => metric.metricTemplateId),
    );

    let autoShotLocation: string | undefined;
    if (drill.trackShots) {
      const titleLower = drill.title.toLowerCase();
      if (titleLower.includes('free throw')) {
        const ftLocation = shotLocationOptions?.find(loc => loc.classification === 'free-throw');
        autoShotLocation = ftLocation?.slug || 'free-throw';
      }
    }

    return [{
      drillId,
      drill,
      duration: getEstimatedDrillDurationMinutes(drill) ?? Math.max(1, Math.round((drill.duration || 300) / 60)),
      notes: "",
      metrics: actualMetricValues,
      drillMetrics,
      ...(Object.keys(plannedMetricTargets).length ? { plannedMetricTargets } : {}),
      ...(autoShotLocation ? { shotLocation: autoShotLocation } : {}),
    }];
  };

  // Quick start a single drill (for dropdown selection)
  const quickStartDrill = async (drillId: string) => {
    if (refuseToReplacePausedWorkout()) return;
    persistThreeForThreeLaunch(null);
    const drill = allDrills?.find(d => d.id === drillId);
    if (!drill) {
      toast({ title: "Drill not found", variant: "destructive" });
      return;
    }

    const entries = await buildDrillEntries(drillId, drill);
    setActiveWorkoutTemplateId(null);
    setActiveWorkoutName(drill.title);
    setWorkoutMode(preferredWorkoutMode);
    setQuickCompletedDrillIds(new Set());
    setTrackedEntryIndexes(new Set());
    setSelectedTrackRoundByDrill({});
    setMetricInputDrafts({});
    setWorkoutEntries(entries);
    setPendingProgramCompletion(null);
    setPendingCohortCheckIn(null);
    setWorkoutPaused(false);
    setWorkoutElapsedOffsetMs(0);
    setWorkoutStartTime(Date.now());
    setWorkoutInProgress(true);
    setActiveView("workout");
    // Stamp each drill's start time at workout launch
    const now = Date.now();
    setDrillStartTimes(entries.reduce((acc, e) => ({ ...acc, [e.drillId]: acc[e.drillId] ?? now }), {} as Record<string, number>));
  };

  // Start workout from saved workout template
  const startWorkoutFromTemplate = async (workoutId: string): Promise<boolean> => {
    if (refuseToReplacePausedWorkout()) return false;
    persistThreeForThreeLaunch(threeForThreeLaunch);
    try {
      const response = await nativeFetch(`/api/workouts/${workoutId}`);
      if (!response.ok) {
        if (response.status === 403) {
          openProOffer("the full PLAYR1 Workout Library");
          return false;
        }
        throw new Error("Failed to fetch workout");
      }
      const data: WorkoutWithDrills = await response.json();

      const metricsByDrillId = await fetchDrillMetricsBatch(data.drills.map((entry) => entry.drillId));

      track("workout_started", { workoutId, drillCount: data.drills.length });
      const entries = (await Promise.all(data.drills.map(async (wd) => {
        const variation = wd.drill.drillVariations?.find((item) => item.id === wd.variationId);
        const selectedDrill = variation?.videoUrl
          ? { ...wd.drill, videoUrl: variation.videoUrl }
          : wd.drill;
        const variationDuration = variation?.durationSeconds
          ? Math.max(1, Math.ceil(variation.durationSeconds / 60))
          : undefined;
        const baselineDrillKey = workoutId === SHOOTING_BASELINE_WORKOUT_ID
          ? getShootingBaselineDrillKey(wd.drill.title)
          : null;
        const selectedBaseline = getShootingBaselineOption(
          threeForThreeLaunch?.slot === "baseline" ? threeForThreeLaunch.baselineVariant : "standard",
        );
        const selectedReps = baselineDrillKey
          ? selectedBaseline[baselineDrillKey]
          : wd.defaultReps ?? variation?.targetReps;
        const rounds = await buildDrillEntries(
          wd.drillId,
          selectedDrill,
          selectedReps,
          metricsByDrillId ? metricsByDrillId.get(wd.drillId) ?? [] : undefined,
          getDrillVariationShotTarget(variation?.title),
        );
        return rounds.map((entry) => ({
          ...entry,
          duration: wd.drill.category === "ball-handling"
            ? getEstimatedDrillDurationMinutes(wd.drill) ?? 1
            : wd.defaultDuration || variationDuration || entry.duration,
          plannedSets: wd.defaultSets,
          plannedReps: selectedReps,
          coachingNotes: wd.coachingNotes,
          courseVariationLabel: variation?.title,
        }));
      }))).flat();

      setWorkoutMode(workoutId === DAY_TWO_RANGE_WORKOUT_ID ? "complete" : threeForThreeLaunch?.mode ?? preferredWorkoutMode);
      setActiveWorkoutTemplateId(workoutId);
      setActiveWorkoutName(data.workout.name);
      setPendingProgramCompletion(null);
      setPendingCohortCheckIn(null);
      setQuickCompletedDrillIds(new Set());
      setTrackedEntryIndexes(new Set());
      setSelectedTrackRoundByDrill({});
      setMetricInputDrafts({});
      setWorkoutEntries(entries);
      setWorkoutPaused(false);
      setWorkoutElapsedOffsetMs(0);
      setWorkoutStartTime(Date.now());
      setWorkoutInProgress(true);
      setActiveView("workout");
      // Stamp each drill's start time at workout launch
      const now = Date.now();
      setDrillStartTimes(entries.reduce((acc, e) => ({ ...acc, [e.drillId]: acc[e.drillId] ?? now }), {} as Record<string, number>));
      return true;
    } catch {
      persistThreeForThreeLaunch(null);
      toast({ title: "Failed to load workout", variant: "destructive" });
      return false;
    }
  };

  // Coach P and saved workout cards launch through the same saved-template path.
  const [lastTemplateStartKey, setLastTemplateStartKey] = useState<string | null>(null);
  useEffect(() => {
    const workoutId = new URLSearchParams(searchParams).get("workoutId");
    if (!workoutId || workoutId === lastTemplateStartKey) return;
    setLastTemplateStartKey(workoutId);
    setIsStartingWorkout(true);
    void startWorkoutFromTemplate(workoutId).finally(() => {
      setLocation("/log", { replace: true });
      setIsStartingWorkout(false);
    });
  }, [searchParams, lastTemplateStartKey]);

  // Auto-start a workout when navigated with ?startDrills=id1,id2,...
  // (used by Programs "Start workout" deep-link). Idempotent per query value
  // so revisiting with a fresh list re-launches. When `programItemId` and
  // `enrollmentId` are also present we remember them so the program item can
  // be auto-completed once the workout is saved.
  const [lastAutoStartKey, setLastAutoStartKey] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const list = params.get("startDrills");
    const startVariationsParam = params.get("startVariations");
    const courseWorkoutParam = params.get("courseWorkout");
    if (!list && !courseWorkoutParam) return;
    const isDrillsLoading = handlzDrillsLoading || personalDrillsLoading || communityDrillsLoading;
    if (isDrillsLoading) return;
    if (allDrills.length === 0) {
      toast({ title: "Couldn't load the drills for this workout", variant: "destructive" });
      setLocation("/log", { replace: true });
      setIsStartingWorkout(false);
      return;
    }
    const cohortBaseline = params.get("cohortBaseline") === "1";
    const cohortWeek = Number(params.get("cohortWeek"));
    const validCohortWeek = [0, 4, 8].includes(cohortWeek) ? cohortWeek : null;
    const programItemId = params.get("programItemId");
    const enrollmentId = params.get("enrollmentId");
    const saveTemplate = params.get("saveTemplate") === "1";
    let startVariationIds: Record<string, string> = {};
    if (startVariationsParam) {
      try {
        const parsed: unknown = JSON.parse(startVariationsParam);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          startVariationIds = Object.fromEntries(
            Object.entries(parsed).filter((entry): entry is [string, string] =>
              typeof entry[0] === "string" && typeof entry[1] === "string",
            ),
          );
        }
      } catch {
        toast({ title: "Couldn't read the selected shot-count options", variant: "destructive" });
        setLocation("/log", { replace: true });
        setIsStartingWorkout(false);
        return;
      }
    }
    const mode: WorkoutMode = cohortBaseline
      ? "track"
      : params.get("mode") === "complete" ? "complete" : params.get("mode") === "track" ? "track" : threeForThreeLaunch?.mode ?? preferredWorkoutMode;
    const dedupKey = [courseWorkoutParam ?? list, startVariationsParam, programItemId, enrollmentId, mode, saveTemplate ? "save" : "", cohortBaseline ? String(validCohortWeek) : ""].filter(Boolean).join("|");
    if (dedupKey === lastAutoStartKey) return;
    if (refuseToReplacePausedWorkout()) {
      setLastAutoStartKey(dedupKey);
      setLocation("/log", { replace: true });
      setIsStartingWorkout(false);
      return;
    }
    let courseItems: Array<{
      drillId?: string;
      title?: string;
      reps?: number;
      durationSec?: number;
      notes?: string;
      shotLocation?: string;
      cohortMetricCategory?: "catchAndShoot" | "onTheMove" | "freeThrows";
      variationLabel?: string;
      variationIds?: string[];
      entryType?: "check" | "custom-shooting";
    }> | null = null;
    if (courseWorkoutParam) {
      try {
        const parsed: unknown = JSON.parse(courseWorkoutParam);
        if (!Array.isArray(parsed)) throw new Error("Workout details were not a list.");
        courseItems = parsed;
      } catch {
        setLastAutoStartKey(dedupKey);
        toast({ title: "Couldn't open this course workout", description: "The workout details could not be read. Reopen the workout and try again.", variant: "destructive" });
        setLocation("/log", { replace: true });
        setIsStartingWorkout(false);
        return;
      }
    }
    const ids = list?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
    if (ids.length === 0 && (!courseItems || courseItems.length === 0)) {
      setLastAutoStartKey(dedupKey);
      setPendingProgramCompletion(null);
      setLocation("/log", { replace: true });
      setIsStartingWorkout(false);
      return;
    }
    if (cohortBaseline && validCohortWeek === null) {
      setLastAutoStartKey(dedupKey);
      setPendingCohortCheckIn(null);
      toast({ title: "Couldn't open this cohort workout", description: "The checkpoint details were invalid. Reopen Log Shooting from the cohort page.", variant: "destructive" });
      setLocation("/log", { replace: true });
      setIsStartingWorkout(false);
      return;
    }
    setLastAutoStartKey(dedupKey);
    persistThreeForThreeLaunch(threeForThreeLaunch);
    if (programItemId && enrollmentId) {
      setPendingProgramCompletion({ enrollmentId, programItemId });
    } else {
      setPendingProgramCompletion(null);
    }
    setPendingCohortCheckIn(cohortBaseline ? validCohortWeek : null);
    void (async () => {
      try {
      const entries: WorkoutDrillEntry[] = [];
      if (courseItems) {
        const missingTitles: string[] = [];
        for (const [index, item] of courseItems.entries()) {
          const courseEntryKey = `course:${programItemId ?? "workout"}:${index}`;
          if (item.entryType) {
            const templateDrill = allDrills[0];
            const title = item.title?.trim() || `Course activity ${index + 1}`;
            const syntheticId = `course-entry:${programItemId ?? "workout"}:${index}`;
            const customDrill = {
              ...templateDrill,
              id: syntheticId,
              title,
              description: item.notes ?? "",
              category: item.entryType === "custom-shooting" ? "shooting" : "workouts",
              difficulty: "beginner",
              duration: 0,
              trackShots: item.entryType === "custom-shooting",
              diagramData: null,
              thumbnailUrl: null,
              drillVariations: [],
              presetRounds: null,
            } as Drill;
            entries.push({
              drillId: syntheticId,
              drill: customDrill,
              courseEntryKey,
              courseCustomType: item.entryType,
              courseCustomTitle: title,
              duration: 0,
              notes: "",
              metrics: {},
              drillMetrics: [],
              ...(item.notes ? { coachingNotes: item.notes } : {}),
            });
            continue;
          }
          if (!item.drillId) {
            missingTitles.push(item.title ?? `Drill ${index + 1}`);
            continue;
          }
          let drill: Drill | undefined = allDrills.find((candidate) => candidate.id === item.drillId);
          if (!drill) {
            try {
              const response = await nativeFetch(`/api/drills/${item.drillId}`);
              if (response.ok) drill = await response.json();
            } catch {}
          }
          if (!drill) {
            missingTitles.push(item.title ?? `Drill ${index + 1}`);
            continue;
          }
          const courseDrill = item.title ? { ...drill, title: item.title } : drill;
          const builtEntries = await buildDrillEntries(item.drillId, courseDrill, item.reps);
          entries.push(...builtEntries.map((entry) => ({
            ...entry,
            courseEntryKey,
            ...(item.variationIds?.length ? { courseVariationIds: item.variationIds } : {}),
            ...(item.variationLabel ? { courseVariationLabel: item.variationLabel } : {}),
            ...(item.notes ? { coachingNotes: item.notes } : {}),
            ...(item.shotLocation ? { shotLocation: item.shotLocation } : {}),
            ...(item.cohortMetricCategory ? { cohortMetricCategory: item.cohortMetricCategory } : {}),
            ...(item.durationSec !== undefined && drill.category !== "ball-handling"
              ? { duration: Math.round(item.durationSec / 60) }
              : {}),
          })));
        }
        if (missingTitles.length) {
          if (cohortBaseline) {
            setPendingCohortCheckIn(null);
            toast({
              title: "Cohort workout is missing a drill",
              description: `Couldn't load: ${missingTitles.join(", ")}. Reopen Log Shooting after the library issue is fixed.`,
              variant: "destructive",
            });
            return;
          }
          toast({
            title: "Some course drills are unavailable",
            description: `Couldn't load: ${missingTitles.join(", ")}.`,
            variant: "destructive",
          });
        }
      } else {
        const metricsByDrillId = await fetchDrillMetricsBatch(ids);
        let invalidVariationTitle: string | null = null;
        const entriesArrays = await Promise.all(ids.map(async (id) => {
          let drill: Drill | undefined = allDrills.find((candidate) => candidate.id === id);
          if (!drill) {
            try {
              const response = await nativeFetch(`/api/drills/${id}`);
              if (response.ok) drill = await response.json();
            } catch {}
          }
          if (!drill) return [];
          const variationId = startVariationIds[id];
          const variation = variationId
            ? drill.drillVariations?.find((item) => item.id === variationId)
            : undefined;
          if (variationId && !variation) {
            invalidVariationTitle = drill.title;
            return [];
          }
          const selectedDrill = variation?.videoUrl
            ? { ...drill, videoUrl: variation.videoUrl }
            : drill;
          const builtEntries = await buildDrillEntries(
            id,
            selectedDrill,
            variation?.targetReps,
            metricsByDrillId ? metricsByDrillId.get(id) ?? [] : undefined,
            getDrillVariationShotTarget(variation?.title),
          );
          return builtEntries.map((entry) => ({
            ...entry,
            ...(variation ? {
              duration: variation.durationSeconds
                ? Math.max(1, Math.ceil(variation.durationSeconds / 60))
                : entry.duration,
              plannedReps: variation.targetReps ?? null,
              courseVariationLabel: variation.title,
            } : {}),
          }));
        }));
        if (invalidVariationTitle) {
          setPendingProgramCompletion(null);
          toast({
            title: "A shot-count option is no longer available",
            description: `Choose another option for ${invalidVariationTitle}.`,
            variant: "destructive",
          });
          return;
        }
        entries.push(...entriesArrays.flat());
      }
      if (entries.length === 0) {
        setPendingProgramCompletion(null);
        setPendingCohortCheckIn(null);
        toast({ title: "Couldn't find those drills", variant: "destructive" });
        return;
      }
      setWorkoutMode(mode);
      setActiveWorkoutTemplateId(null);
      setActiveWorkoutName(cohortBaseline
        ? "Shooting Cohort Check-In"
        : entries.length === 1 ? entries[0].drill.title : "Training session");
      setQuickCompletedDrillIds(new Set());
      setTrackedEntryIndexes(new Set());
      setSelectedTrackRoundByDrill({});
      setMetricInputDrafts({});
      setWorkoutEntries(entries);
      setWorkoutPaused(false);
      setWorkoutElapsedOffsetMs(0);
      setWorkoutStartTime(Date.now());
      setWorkoutInProgress(true);
      setActiveView("workout");
      if (saveTemplate && entries.length >= 2) {
        setIsSaveWorkoutOpen(true);
      }
      const now = Date.now();
      setDrillStartTimes(
        entries.reduce(
          (acc, e) => ({ ...acc, [e.drillId]: acc[e.drillId] ?? now }),
          {} as Record<string, number>
        )
      );
      } catch (error) {
        console.error("Failed to open the selected workout:", error);
        toast({ title: "Couldn't start this workout", description: "Please go back and try again.", variant: "destructive" });
      } finally {
        setLocation("/log", { replace: true });
        setIsStartingWorkout(false);
      }
    })();
  }, [
    allDrills,
    handlzDrillsLoading,
    personalDrillsLoading,
    communityDrillsLoading,
    searchParams,
    lastAutoStartKey,
    setLocation,
    toast,
  ]);

  // Update workout entry
  const updateEntry = (index: number, field: keyof WorkoutDrillEntry, value: any) => {
    setWorkoutEntries(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Apply a challenge to ALL entries in the workout whose category matches
  const applyChallengeToDrillCategory = (category: string, challengeId: string) => {
    setWorkoutEntries(prev => prev.map(e =>
      e.drill.category === category
        ? { ...e, trackToChallengeIds: challengeId === 'none' ? [] : [challengeId] }
        : e
    ));
  };

  // Update metric value for a workout entry
  const updateMetricValue = (entryIndex: number, metricTemplateId: string, value: number) => {
    setTrackedEntryIndexes((current) => new Set(current).add(entryIndex));
    setWorkoutEntries(prev => {
      const next = [...prev];
      const entry = next[entryIndex];
      next[entryIndex] = { ...entry, metrics: { ...entry.metrics, [metricTemplateId]: value } };
      return next;
    });
  };

  const selectTrackRoundForInput = (drillId: string, entryIndex: number) => {
    setSelectedTrackRoundByDrill((current) => (
      current[drillId] === entryIndex ? current : { ...current, [drillId]: entryIndex }
    ));
  };

  const metricDraftKey = (entryIndex: number, metricTemplateId: string) => `${entryIndex}:${metricTemplateId}`;
  const getMetricInputValue = (entryIndex: number, metricTemplateId: string, value: number | string | undefined) => {
    const key = metricDraftKey(entryIndex, metricTemplateId);
    if (Object.prototype.hasOwnProperty.call(metricInputDrafts, key)) return metricInputDrafts[key];
    return Number(value) > 0 ? String(value) : "";
  };
  const handleMetricInputChange = (entryIndex: number, metricTemplateId: string, rawValue: string) => {
    const value = rawValue.replace(/\D/g, "");
    setMetricInputDrafts((current) => ({ ...current, [metricDraftKey(entryIndex, metricTemplateId)]: value }));
    updateMetricValue(entryIndex, metricTemplateId, Number(value) || 0);
  };
  const completeMetricTarget = (entryIndex: number, metricTemplateId: string, target: number) => {
    setMetricInputDrafts((current) => ({
      ...current,
      [metricDraftKey(entryIndex, metricTemplateId)]: String(target),
    }));
    updateMetricValue(entryIndex, metricTemplateId, target);
  };

  // Remove drill from workout
  const removeFromWorkout = (index: number) => {
    setWorkoutEntries(prev => prev.filter((_, i) => i !== index));
    if (workoutEntries.length <= 1) {
      cancelWorkout();
    }
  };

  // Add another round of the same drill
  const addRound = (index: number) => {
    const entry = workoutEntries[index];
    const newEntry: WorkoutDrillEntry = {
      drillId: entry.drillId,
      drill: entry.drill,
      duration: entry.duration,
      plannedSets: entry.plannedSets,
      plannedReps: entry.plannedReps,
      plannedMetricTargets: entry.plannedMetricTargets,
      notes: "",
      metrics: Object.fromEntries(
        Object.keys(entry.metrics).map(key => [key, 0])
      ),
      drillMetrics: entry.drillMetrics,
    };
    setWorkoutEntries(prev => [
      ...prev.slice(0, index + 1),
      newEntry,
      ...prev.slice(index + 1)
    ]);
    toast({ title: "Round added", description: `Added another round of ${entry.drill.title}` });
  };

  // Add a new drill to the active workout
  const addDrillToWorkout = async (drillId: string) => {
    const drill = allDrills?.find(d => d.id === drillId);
    if (!drill) {
      toast({ title: "Drill not found", variant: "destructive" });
      return;
    }

    const newEntries = await buildDrillEntries(drillId, drill);
    setWorkoutEntries(prev => [...prev, ...newEntries]);
    stampDrillStart(drillId);
    setIsAddDrillToWorkoutOpen(false);
    toast({ title: "Drill added", description: `${drill.title} added to workout` });
  };

  // Helper to get round number for a drill entry
  const getRoundNumber = (index: number): number => {
    const entry = workoutEntries[index];
    let roundNum = 1;
    for (let i = 0; i < index; i++) {
      if (workoutEntries[i].drillId === entry.drillId) {
        roundNum++;
      }
    }
    return roundNum;
  };

  // Helper to get total rounds for a drill
  const getTotalRounds = (drillId: string): number => {
    return workoutEntries.filter(e => e.drillId === drillId).length;
  };

  // Validate required metrics for all entries
  const validateRequiredMetrics = (): boolean => {
    for (const [entryIndex, entry] of workoutEntries.entries()) {
      const requiredMetrics = entry.drillMetrics.filter(dm => dm.isRequired);
      for (const metric of requiredMetrics) {
        const metricLabel = `${metric.template.name} ${metric.template.label}`;
        const isOptionalTimerControl = entry.drill.category === "ball-handling"
          && /time|timer/i.test(metricLabel);
        if (isOptionalTimerControl) continue;
        const isOptionalTimedDribble = entry.drill.category === "ball-handling"
          && trackedEntryIndexes.has(entryIndex)
          && isDribbleMetric(metric.template);
        if (isOptionalTimedDribble) continue;
        const value = entry.metrics[metric.metricTemplateId];
        if (value === undefined || value <= 0) {
          toast({ 
            title: "Missing Required Metrics", 
            description: `Please fill in "${metric.template.label}" for ${entry.drill.title}`,
            variant: "destructive"
          });
          return false;
        }
      }
    }
    return true;
  };

  // Save workout
  const saveWorkout = async () => {
    const completedDayThreeWorkout = activeWorkoutTemplateId === DAY_THREE_VOLUME_WORKOUT_ID;
    const quickEntries = Array.from(
      new Map(workoutEntries.map((entry) => [getWorkoutEntryKey(entry), entry])).values()
    );
    const unfinishedCourseChecks = workoutEntries.filter((entry) =>
      entry.courseCustomType === "check" && !quickCompletedDrillIds.has(getWorkoutEntryKey(entry))
    );
    if (unfinishedCourseChecks.length > 0) {
      toast({
        title: "Complete the workout checklist",
        description: `Mark ${unfinishedCourseChecks.map((entry) => entry.courseCustomTitle).join(", ")} as done before saving.`,
        variant: "destructive",
      });
      return;
    }
    const entriesToSave = workoutMode === "complete"
      ? quickEntries.filter((entry) => quickCompletedDrillIds.has(getWorkoutEntryKey(entry)))
      : workoutEntries.filter((entry) => entry.courseCustomType !== "check" || quickCompletedDrillIds.has(getWorkoutEntryKey(entry)));

    if (
      activeWorkoutTemplateId === SHOOTING_BASELINE_WORKOUT_ID &&
      (["threes", "midrange", "freeThrows"] as const).some((key) =>
        !entriesToSave.some((entry) => getShootingBaselineDrillKey(entry.drill.title) === key),
      )
    ) {
      toast({
        title: "Finish all three baseline drills",
        description: "Complete Catch & Shoot 3's, Mid Range Pull-ups, and Free Throws before saving this workout.",
        variant: "destructive",
      });
      return;
    }

    if (workoutMode === "complete" && entriesToSave.length === 0) {
      toast({
        title: "Check off at least one drill",
        description: "Only checked drills will be saved to your history.",
        variant: "destructive",
      });
      return;
    }
    if (workoutMode === "track" && !validateRequiredMetrics()) return;
    const cohortCheckIn = pendingCohortCheckIn === null ? null : {
      type: pendingCohortCheckIn === 0 ? "baseline" as const : "retest" as const,
      weekNumber: pendingCohortCheckIn,
      metrics: {
        catchAndShoot: { made: 0, attempts: 0 },
        onTheMove: { made: 0, attempts: 0 },
        freeThrows: { made: 0, attempts: 0 },
        confidence: null,
      },
    };
    if (cohortCheckIn) {
      const totalsFor = (category: "catchAndShoot" | "onTheMove" | "freeThrows") =>
        entriesToSave
          .filter((entry) => entry.cohortMetricCategory === category)
          .reduce((total, entry) => {
            const attemptsMetric = entry.drillMetrics.find((metric) =>
              /attempt/i.test(`${metric.template.name} ${metric.template.label}`),
            );
            const madeMetric = entry.drillMetrics.find((metric) => {
              const name = `${metric.template.name} ${metric.template.label}`.toLowerCase();
              return name.includes("made") && !name.includes("attempt");
            });
            const attempts = attemptsMetric
              ? Number(entry.metrics[attemptsMetric.metricTemplateId] ?? 0)
              : Number(entry.shotsAttempted ?? 0);
            const made = madeMetric
              ? Number(entry.metrics[madeMetric.metricTemplateId] ?? 0)
              : Number(entry.shotsMade ?? 0);
            return { made: total.made + made, attempts: total.attempts + attempts };
          }, { made: 0, attempts: 0 });
      cohortCheckIn.metrics.catchAndShoot = totalsFor("catchAndShoot");
      cohortCheckIn.metrics.onTheMove = totalsFor("onTheMove");
      cohortCheckIn.metrics.freeThrows = totalsFor("freeThrows");
      const invalidCategory = Object.entries(cohortCheckIn.metrics)
        .filter(([key]) => key !== "confidence")
        .some(([, metric]) => {
          const shootingMetric = metric as { made: number; attempts: number };
          return shootingMetric.attempts < 1 || shootingMetric.made < 0 || shootingMetric.made > shootingMetric.attempts;
        });
      if (invalidCategory) {
        toast({
          title: "Finish the shooting results",
          description: "Enter makes and attempts for Catch & Shoot, On the Move, and Free Throws before saving this checkpoint.",
          variant: "destructive",
        });
        return;
      }
    }
    if (isSavingWorkout) return;
    setIsSavingWorkout(true);

    try {
      const sessionId = crypto.randomUUID();
      const challengeUpdates: Record<string, number> = {};

      // Total session duration is whatever the workout timer measured. We do NOT
      // try to allocate it across individual drills/rounds — that produced very
      // confusing inflation (each round of the same drill got the full slice and
      // SUM(duration) ended up 2-3× the real session). Instead we put the entire
      // session total on the first entry and zero on the rest, so SUM still equals
      // the real total. If the timer never started, fall back to the estimated
      // total so old behavior is preserved for ad-hoc logs.
      const saveNow = Date.now();
      const totalElapsedMs = workoutElapsedOffsetMs + (workoutStartTime ? saveNow - workoutStartTime : 0);
      const totalSessionMinutes = workoutStartTime || workoutElapsedOffsetMs > 0
          ? Math.max(0, Math.round(totalElapsedMs / 60000))
          : workoutEntries.reduce((s, e) => s + (e.duration || 0), 0);

      // Build bulk payload synchronously (no awaits)
      const bulkEntries = entriesToSave.map((entry, entryIdx) => {
        const isShootingDrill = entry.drill.trackShots || entry.drill.category === "shooting";
        let derivedAttempted: number | undefined = entry.shotsAttempted;
        let derivedMade: number | undefined = entry.shotsMade;
        if (entry.drillMetrics.length > 0) {
          const attemptMetric = entry.drillMetrics.find(dm => {
            const n = dm.template.name.toLowerCase();
            const l = dm.template.label.toLowerCase();
            return n.includes('attempt') || l.includes('attempt');
          });
          const madeMetric = entry.drillMetrics.find(dm => {
            const n = dm.template.name.toLowerCase();
            const l = dm.template.label.toLowerCase();
            return (n.includes('made') || l.includes('made')) && !n.includes('attempt') && !l.includes('attempt');
          });
          if (attemptMetric) derivedAttempted = entry.metrics[attemptMetric.metricTemplateId] || 0;
          if (madeMetric) derivedMade = entry.metrics[madeMetric.metricTemplateId] || 0;
        }

        // Accumulate challenge updates
        if (workoutMode === "track" && entry.trackToChallengeIds && entry.trackToChallengeIds.length > 0) {
          for (const userChallengeId of entry.trackToChallengeIds) {
            const userChallenge = activeChallenges?.find(uc => uc.id === userChallengeId);
            if (!userChallenge) continue;
            const metric = userChallenge.challenge.metric;
            let metricValue = 0;
            if (metric === 'makes') metricValue = derivedMade || 0;
            else if (metric === 'shots') metricValue = derivedAttempted || 0;
            else if (metric === 'time') metricValue = entry.duration || 0;
            else if (metric === 'dribbles') {
              const dribbleMetrics = entry.drillMetrics.filter(dm => {
                const n = dm.template.name.toLowerCase();
                return n.includes('dribble') || n.includes('handle') || n.includes('ball control');
              });
              metricValue = dribbleMetrics.reduce((s, dm) => s + (entry.metrics[dm.metricTemplateId] || 0), 0);
            }
            const countedMetricValue = Math.max(0, Math.round(metricValue));
            if (countedMetricValue > 0) {
              challengeUpdates[userChallengeId] = (challengeUpdates[userChallengeId] || 0) + countedMetricValue;
            }
          }
        }

        const metrics = workoutMode === "track"
          ? Object.entries(entry.metrics).map(([metricId, value]) => ({ metricId, value: Number(value) }))
          : [];
        return {
          drillId: entry.courseCustomType ? null : entry.drillId,
          // Put the entire timer-measured session total on the first entry; others
          // get 0. SUM(duration) across the session = real total time, no inflation.
          duration: entryIdx === 0 ? totalSessionMinutes : 0,
          notes: entry.courseCustomType
            ? [entry.courseCustomTitle, entry.coachingNotes, entry.notes].filter(Boolean).join(" — ") || undefined
            : entry.notes || undefined,
          // Give single-drill sessions the same durable share/history identity
          // as multi-drill sessions.
          workoutSessionId: sessionId,
          shotLocation: workoutMode === "track" && isShootingDrill ? entry.shotLocation : undefined,
          shotsAttempted: workoutMode === "track" ? (derivedAttempted ?? entry.shotsAttempted) : undefined,
          shotsMade: workoutMode === "track" ? (derivedMade ?? entry.shotsMade) : undefined,
          metrics,
        };
      });

      const isShootingBaselineWorkout = activeWorkoutTemplateId === SHOOTING_BASELINE_WORKOUT_ID;
      const baselineVariant = activeThreeForThreeLaunch?.slot === "baseline"
        ? activeThreeForThreeLaunch.baselineVariant
        : "standard";
      const selectedBaseline = getShootingBaselineOption(baselineVariant);
      if (isShootingBaselineWorkout && workoutMode === "track") {
        const baseline = {
          threes: { makes: 0, attempts: 0 },
          midrange: { makes: 0, attempts: 0 },
          freeThrows: { makes: 0, attempts: 0 },
        };
        for (const entry of entriesToSave) {
          const key = getShootingBaselineDrillKey(entry.drill.title);
          if (!key) continue;
          const attemptsMetric = entry.drillMetrics.find((metric) =>
            /attempt/i.test(`${metric.template.name} ${metric.template.label}`),
          );
          const madeMetric = entry.drillMetrics.find((metric) => {
            const label = `${metric.template.name} ${metric.template.label}`.toLowerCase();
            return label.includes("made") && !label.includes("attempt");
          });
          const attempts = attemptsMetric
            ? Number(entry.metrics[attemptsMetric.metricTemplateId] ?? 0)
            : Number(entry.shotsAttempted ?? entry.plannedReps ?? 0);
          const makes = madeMetric
            ? Number(entry.metrics[madeMetric.metricTemplateId] ?? 0)
            : Number(entry.shotsMade ?? 0);
          baseline[key].attempts += attempts;
          baseline[key].makes += makes;
        }
        for (const key of ["threes", "midrange", "freeThrows"] as const) {
          if (baseline[key].attempts < 1) baseline[key].attempts = selectedBaseline[key];
          baseline[key].makes = Math.min(baseline[key].makes, baseline[key].attempts);
        }
        await apiRequest("PUT", "/api/player-setup", { answers: { shootingBaseline: baseline } });
        queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
      }

      // Snapshot pending program completion before we clear state below
      const programCompletion = pendingProgramCompletion;
      setCompletedWorkoutEntries(entriesToSave);

      // Single bulk request + challenge updates all in parallel
      const challengeRequests = Object.entries(challengeUpdates).map(async ([userChallengeId, addedValue]) => {
        const userChallenge = activeChallenges?.find(uc => uc.id === userChallengeId);
        if (!userChallenge) return;
        const newValue = (userChallenge.currentValue || 0) + addedValue;
        await apiRequest("PUT", `/api/challenges/${userChallengeId}/progress`, { currentValue: newValue });
        if (newValue >= userChallenge.challenge.targetValue) {
          await apiRequest("POST", `/api/challenges/${userChallengeId}/complete`);
        }
      });

      const clientDate = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local timezone
      const bulkRes = await apiRequest("POST", "/api/training-logs/bulk", {
        entries: bulkEntries,
        clientDate,
        workoutId: activeWorkoutTemplateId || undefined,
        ...(activeThreeForThreeLaunch ? { challengeSlot: activeThreeForThreeLaunch.slot, challengeMode: workoutMode } : {}),
      });
      if (bulkRes.ok && activeThreeForThreeLaunch) {
        queryClient.invalidateQueries({ queryKey: ["/api/three-for-three"] });
        queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] });
      }
      void Promise.all(challengeRequests).catch((error) => console.error("Challenge progress update failed:", error));

      if (bulkRes.ok && cohortCheckIn) {
        try {
          const progressRes = await apiRequest("POST", "/api/shooting-cohort/progress", cohortCheckIn);
          if (!progressRes.ok) throw new Error("The cohort checkpoint could not be saved.");
          queryClient.invalidateQueries({ queryKey: ["/api/shooting-cohort/progress"] });
          queryClient.invalidateQueries({ queryKey: ["/api/shooting-cohort"] });
          toast({
            title: cohortCheckIn.type === "baseline" ? "Shooting baseline saved" : `${cohortCheckIn.weekNumber === 4 ? "Day 28" : "Day 56"} results saved`,
            description: "The workout is also saved in Training History.",
          });
        } catch (error) {
          console.error("Cohort shooting checkpoint save failed:", error);
          toast({
            title: "Workout saved; cohort progress did not sync",
            description: "Your Training History is saved. Retry Log Shooting to submit the cohort checkpoint.",
            variant: "destructive",
          });
        }
      }

      // Immediately invalidate only what the user sees next
      queryClient.invalidateQueries({ queryKey: ['/api/training-logs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/assigned-drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/custom-workout-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/hub/recommendation'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/streak/weekly-goal'] });

      // Compute summary before state is cleared
      const challengeCount = Object.keys(challengeUpdates).length;
      const drillCount = entriesToSave.length;
      const elapsedLabel = workoutStartTime || workoutElapsedOffsetMs > 0
        ? ` · ${formatMs(workoutElapsedOffsetMs + (workoutStartTime ? Date.now() - workoutStartTime : 0))}`
        : "";

      // Transition UI state — clear heavy workout entries immediately to free memory,
      // then show the completion dialog. Use startTransition so React treats this as
      // a low-priority update and keeps the UI responsive.
      clearWorkoutDraft();
      persistThreeForThreeLaunch(null);
      startTransition(() => {
        setWorkoutEntries([]);
        setWorkoutInProgress(false);
        setWorkoutPaused(false);
        setActiveWorkoutTemplateId(null);
        setActiveWorkoutName("Training session");
        setPendingProgramCompletion(null);
        setPendingCohortCheckIn(null);
        setWorkoutStartTime(null);
        setWorkoutElapsedOffsetMs(0);
        setDrillStartTimes({});
        setQuickCompletedDrillIds(new Set());
        setTrackedEntryIndexes(new Set());
        setSelectedTrackRoundByDrill({});
        setMetricInputDrafts({});
        setWorkoutMode(preferredWorkoutMode);
        setShareSessionId(bulkRes?.ok ? sessionId : null);
        setShowLoggingPreferencePrompt(completedDayThreeWorkout);
        setSelectedLoggingPreference(accountProfile?.preferredWorkoutLoggingMode || null);
        setShowFavoriteDialog(true);
      });

      // Show streak celebration if daily challenge was auto-completed
      const bulkData = bulkRes?.ok ? await bulkRes.json().catch(() => null) : null;
      const streakResult = bulkData?.streakResult;
      const firstLogId = Array.isArray(bulkData?.logs) && bulkData.logs[0]?.id ? bulkData.logs[0].id : undefined;
      if (bulkRes?.ok && firstLogId) {
        setPostJournalPrompt({ type: "post-workout", trainingLogId: firstLogId });
      }
      if (bulkRes?.ok) {
        track("training_session_completed", {
          mode: workoutMode,
          drillCount,
          durationMinutes: totalSessionMinutes,
          workoutId: activeWorkoutTemplateId || undefined,
          programItem: Boolean(programCompletion),
        });
      }

      // Auto-complete the originating program item if this workout was launched
      // from a program/today deep link. Only fire when the bulk save itself
      // succeeded so we never mark a program item complete after a failed save.
      if (programCompletion && bulkRes?.ok) {
        try {
          await apiRequest(
            "POST",
            `/api/programs/enrollments/${programCompletion.enrollmentId}/items/${programCompletion.programItemId}/complete`,
            firstLogId ? { trainingLogId: firstLogId } : {},
          );
          queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
          queryClient.invalidateQueries({ queryKey: ["/api/programs/me"] });
          queryClient.invalidateQueries({ queryKey: ["/api/hub/recommendation"] });
          toast({ title: "Program day updated", description: "Workout marked complete in your program." });
        } catch (e) {
          // Non-fatal — surface gently so the user can still mark it manually
          toast({
            title: "Saved your workout",
            description: "We couldn't auto-mark the program item — open the program and tap complete.",
          });
        } finally {
          setPendingProgramCompletion(null);
        }
      }
      if (streakResult?.streak) {
        const newStreak = streakResult.streak.currentStreak;
        const milestone = streakResult.milestoneReached;
        const activityOnly = streakResult.activityOnly === true;
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ['/api/daily-challenge'] }); // matches all daily-challenge keys regardless of clientDate
          queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
          toast({
            title: milestone
              ? `🏆 ${newStreak}-Day Milestone!`
              : activityOnly
                ? `🔥 Training Streak Updated!`
                : `🔥 Daily Challenge Complete!`,
            description: milestone
              ? `You hit a ${newStreak}-day streak — keep it going!`
              : `${newStreak}-day streak! Keep it up.`,
          });
        }, 600);
      }

      toast({
        title: workoutMode === "complete" ? "Workout Checked Off!" : "Workout Complete!",
        description: challengeCount > 0
          ? `Logged ${drillCount} drill${drillCount > 1 ? 's' : ''} and updated ${challengeCount} challenge${challengeCount > 1 ? 's' : ''}${elapsedLabel}`
          : workoutMode === "complete"
            ? `Saved ${drillCount} completed drill${drillCount > 1 ? 's' : ''} to your history${elapsedLabel}`
            : `Logged ${drillCount} drill${drillCount > 1 ? 's' : ''}${elapsedLabel}`,
      });

      // Defer non-critical stat/challenge invalidations so they don't race with the UI transition
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/stats/overview'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/weekly'] });
        queryClient.invalidateQueries({ queryKey: ['/api/challenges/my-challenges'] });
      }, 800);
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/stats/by-category'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/shots'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/shot-heatmap-baselines'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard-training'] });
        queryClient.invalidateQueries({ queryKey: ['/api/daily-challenge'] });
        queryClient.invalidateQueries({ queryKey: ['/api/streak/me'] });
      }, 1600);
    } catch (error) {
      console.error("Error saving workout:", error);
      toast({ title: "Failed to save workout", variant: "destructive" });
    } finally {
      setIsSavingWorkout(false);
    }
  };

  // Exit pauses the workout and leaves a resumable draft in local storage.
  const pauseWorkout = () => {
    if (workoutEntries.length === 0) {
      cancelWorkout();
      return;
    }

    const now = Date.now();
    const elapsedOffsetMs = workoutElapsedOffsetMs + (workoutStartTime ? now - workoutStartTime : 0);
    const saved = saveWorkoutDraft({
      version: 1,
      paused: true,
      workoutEntries,
      workoutStartTime: null,
      elapsedOffsetMs,
      drillStartTimes,
      workoutMode,
      quickCompletedDrillIds: Array.from(quickCompletedDrillIds),
      trackedEntryIndexes: Array.from(trackedEntryIndexes),
      selectedTrackRoundByDrill,
      metricInputDrafts,
      activeWorkoutTemplateId,
      activeWorkoutName,
      pendingProgramCompletion,
      pendingCohortCheckIn,
      returnTo: workoutReturnTo,
    });
    if (!saved) {
      toast({
        title: "Couldn’t save workout progress",
        description: "Keep this screen open and try again.",
        variant: "destructive",
      });
      return;
    }

    setWorkoutElapsedOffsetMs(elapsedOffsetMs);
    setWorkoutStartTime(null);
    setWorkoutPaused(true);
    setWorkoutInProgress(false);
    setActiveView("library");
    setLocation(normalizeWorkoutReturnTo(workoutReturnTo) ?? "/hub");
  };

  // Explicitly discard a workout and its saved progress.
  const cancelWorkout = () => {
    clearWorkoutDraft();
    persistThreeForThreeLaunch(null);
    setWorkoutInProgress(false);
    setWorkoutPaused(false);
    setWorkoutEntries([]);
    setWorkoutStartTime(null);
    setWorkoutElapsedOffsetMs(0);
    setDrillStartTimes({});
    setQuickCompletedDrillIds(new Set());
    setTrackedEntryIndexes(new Set());
    setSelectedTrackRoundByDrill({});
    setMetricInputDrafts({});
    setWorkoutMode(preferredWorkoutMode);
    setActiveWorkoutTemplateId(null);
    setActiveWorkoutName("Training session");
    setPendingProgramCompletion(null);
    setPendingCohortCheckIn(null);
    setActiveView("library");
  };

  useEffect(() => {
    const resetAfterExternalDiscard = () => {
      if (readWorkoutDraft() || !workoutPaused) return;
      persistThreeForThreeLaunch(null);
      setWorkoutPaused(false);
      setWorkoutInProgress(false);
      setWorkoutEntries([]);
      setWorkoutStartTime(null);
      setWorkoutElapsedOffsetMs(0);
      setDrillStartTimes({});
      setQuickCompletedDrillIds(new Set());
      setTrackedEntryIndexes(new Set());
      setSelectedTrackRoundByDrill({});
      setMetricInputDrafts({});
      setWorkoutMode(preferredWorkoutMode);
      setActiveWorkoutTemplateId(null);
      setActiveWorkoutName("Training session");
      setPendingProgramCompletion(null);
      setPendingCohortCheckIn(null);
      setActiveView("library");
    };
    window.addEventListener(WORKOUT_DRAFT_CHANGE_EVENT, resetAfterExternalDiscard);
    window.addEventListener("storage", resetAfterExternalDiscard);
    return () => {
      window.removeEventListener(WORKOUT_DRAFT_CHANGE_EVENT, resetAfterExternalDiscard);
      window.removeEventListener("storage", resetAfterExternalDiscard);
    };
  }, [preferredWorkoutMode, workoutPaused]);

  // Get drill title helper
  const getDrillTitle = (drillId: string) => {
    const drill = allDrills?.find(d => d.id === drillId);
    return drill?.title || "Unknown Drill";
  };

  const getDrillCategory = (drillId: string) => {
    return allDrills?.find(d => d.id === drillId)?.category || "training";
  };

  const groupSessionLogsByDrill = (sessionLogs: TrainingLogWithMetricsResponse[]) => {
    const groups = new Map<string, TrainingLogWithMetricsResponse[]>();
    sessionLogs.forEach((log) => {
      if (!log.drillId) return;
      const drillId = log.drillId;
      const drillLogs = groups.get(drillId) ?? [];
      drillLogs.push(log);
      groups.set(drillId, drillLogs);
    });
    return Array.from(groups.entries());
  };

  // Group logs by date and then by workout session
  type LogGroup = {
    sessionId: string | null;
    logs: TrainingLogWithMetricsResponse[];
  };
  
  const groupLogsByDateAndSession = (logs: TrainingLogWithMetricsResponse[]) => {
    // First group by date
    const byDate: Record<string, TrainingLogWithMetricsResponse[]> = {};
    logs.forEach(log => {
      const date = format(new Date(log.completedAt!), 'yyyy-MM-dd');
      if (!byDate[date]) byDate[date] = [];
      byDate[date].push(log);
    });
    
    // Then within each date, group by workout session
    const result: Record<string, LogGroup[]> = {};
    Object.entries(byDate).forEach(([date, dayLogs]) => {
      const sessions: Record<string, TrainingLogWithMetricsResponse[]> = {};
      const singles: TrainingLogWithMetricsResponse[] = [];
      
      dayLogs.forEach(log => {
        if (log.workoutSessionId) {
          if (!sessions[log.workoutSessionId]) {
            sessions[log.workoutSessionId] = [];
          }
          sessions[log.workoutSessionId].push(log);
        } else {
          singles.push(log);
        }
      });
      
      result[date] = [];
      // Add grouped sessions first
      Object.entries(sessions).forEach(([sessionId, sessionLogs]) => {
        result[date].push({ sessionId, logs: sessionLogs });
      });
      // Add singles as individual entries
      singles.forEach(log => {
        result[date].push({ sessionId: null, logs: [log] });
      });
    });
    
    return result;
  };

  const groupedLogs = logs ? groupLogsByDateAndSession(logs) : {};

  // Format category name
  const formatCategory = (cat: string) => {
    return cat.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const historyPercentageTextClass = (percentage: number) => {
    if (percentage >= 70) return "text-emerald-800";
    if (percentage >= 50) return "text-orange-800";
    return "text-red-800";
  };
  const historySessionDetails = historySessionId
    ? (logs ?? []).filter((log) => log.workoutSessionId === historySessionId)
    : [];
  const historySessionDrillGroups = groupSessionLogsByDrill(historySessionDetails);
  const historySessionTotals = historySessionDetails.reduce((totals, log) => {
    const stats = getMetricStats(log, log.drillId ?? "");
    if (stats) {
      totals.made += stats.made;
      totals.attempts += stats.attempts;
    }
    return totals;
  }, { made: 0, attempts: 0 });
  const historySessionPercentage = historySessionTotals.attempts > 0
    ? Math.round((historySessionTotals.made / historySessionTotals.attempts) * 100)
    : null;
  const historySessionShotData = aggregateShotData(historySessionDetails);
  const historySessionDuration = formatDuration(
    historySessionDetails.reduce((sum, log) => sum + log.duration, 0),
  );

  const sessionDrillCount = new Set(workoutEntries.map(getWorkoutEntryKey)).size;
  const completedDrillCount = quickCompletedDrillIds.size;
  const isDayThreeWorkout = activeWorkoutTemplateId === DAY_THREE_VOLUME_WORKOUT_ID;
  const isDayTwoWorkout = activeWorkoutTemplateId === DAY_TWO_RANGE_WORKOUT_ID;
  const trackedDrillIds = new Set(
    quickWorkoutEntries
      .filter((entry) => workoutEntries.every((candidate, index) => getWorkoutEntryKey(candidate) !== getWorkoutEntryKey(entry) || trackedEntryIndexes.has(index)))
      .map(getWorkoutEntryKey)
  );
  const quickCompleteDrills = quickWorkoutEntries.map((entry, index) => ({
    id: getWorkoutEntryKey(entry),
    title: entry.courseVariationLabel ? `${entry.drill.title} · ${entry.courseVariationLabel}` : entry.drill.title,
    category: formatCategory(entry.drill.category || ""),
    description: entry.drill.description || "",
    diagramData: entry.drill.diagramData,
    thumbnailUrl: entry.drill.thumbnailUrl,
    summary: isDayTwoWorkout
      ? dayTwoWorkoutTotals[index] ?? `${entry.plannedReps ?? ""} reps`
      : isDayThreeWorkout
        ? volumeWorkoutDrills[index]?.total ?? `${entry.plannedReps ?? ""} shots`
        : entry.courseVariationLabel ?? `${formatCategory(entry.drill.category || "")} · ${entry.drill.difficulty}${entry.drill.category === "ball-handling" ? " · ~1 min" : ""}`,
    complete: workoutMode === "track" ? trackedDrillIds.has(getWorkoutEntryKey(entry)) : quickCompletedDrillIds.has(getWorkoutEntryKey(entry)),
    image: isDayTwoWorkout ? dayTwoWorkoutArt[index] : isDayThreeWorkout ? index === 5 ? volumeWorkoutCardArt : volumeWorkoutArt[index] : undefined,
  }));
  const renderTrackControls = (groupKey: string) => {
    const rows = workoutEntries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => getWorkoutEntryKey(entry) === groupKey);
    if (!rows.length) return null;
    const metricColumns = rows[0].entry.drillMetrics
      .filter((metric) => {
        const metricLabel = `${metric.template.name} ${metric.template.label}`;
        const isBallHandlingTimeMetric = rows[0].entry.drill.category === "ball-handling"
          && /time|timer/i.test(metricLabel);
        return !isBallHandlingTimeMetric
          && (metric.template.type as string) !== "calculated"
          && ((metric.template.type as string) !== "timer" || metric.isRequired);
      })
      .sort((a, b) => Number(/attempt/i.test(`${a.template.name} ${a.template.label}`)) - Number(/attempt/i.test(`${b.template.name} ${b.template.label}`)));
    const dribbleMetrics = metricColumns.filter((metric) => isDribbleMetric(metric.template));
    const selectedIndex = selectedTrackRoundByDrill[groupKey];
    const selectedRow = rows.find(({ index }) => index === selectedIndex)
      ?? rows.find(({ index }) => !trackedEntryIndexes.has(index))
      ?? rows[0];
    const { entry, index } = selectedRow;
    const madeMetric = metricColumns.find((metric) => /made/i.test(`${metric.template.name} ${metric.template.label}`));
    const attemptsMetric = metricColumns.find((metric) => /attempt/i.test(`${metric.template.name} ${metric.template.label}`));
    const hasShotMetricPair = Boolean(madeMetric && attemptsMetric);
    const additionalMetrics = hasShotMetricPair
      ? metricColumns.filter((metric) => metric !== madeMetric && metric !== attemptsMetric && !dribbleMetrics.includes(metric))
      : metricColumns.filter((metric) => !dribbleMetrics.includes(metric));
    const isShootingDrill = entry.drill.trackShots || entry.drill.category === "shooting";
    const locationLabel = (row: typeof rows[number], roundIndex: number) => {
      if (row.entry.courseVariationLabel) return row.entry.courseVariationLabel;
      if (!row.entry.shotLocation) return `Round ${roundIndex + 1}`;
      return getLocationLabel(row.entry.shotLocation)
        .replace(/\s*\(3\)$/i, "")
        .replace(/\bCorner Left\b/i, "L Corner")
        .replace(/\bCorner Right\b/i, "R Corner")
        .replace(/\bWing Left\b/i, "L Wing")
        .replace(/\bWing Right\b/i, "R Wing")
        .replace(/\bTop of Key\b/i, "Top")
        .replace(/\bLeft Elbow\b/i, "L Elbow")
        .replace(/\bRight Elbow\b/i, "R Elbow");
    };
    return (
      <div className="w-full min-w-0">
        <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="grid min-w-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }} role="group" aria-label={`${rows[0].entry.drill.title} spots`}>
            {rows.map((row, roundIndex) => {
              const selected = row.index === index;
              const made = madeMetric ? Number(row.entry.metrics[madeMetric.metricTemplateId] ?? 0) : 0;
              const attempts = attemptsMetric ? Number(row.entry.metrics[attemptsMetric.metricTemplateId] ?? 0) : 0;
              const label = locationLabel(row, roundIndex);
              const progressSummary = dribbleMetrics.length
                ? dribbleMetrics.map((metric) => {
                    const actual = Number(row.entry.metrics[metric.metricTemplateId] ?? 0);
                    const target = getPlannedMetricTarget(row.entry.plannedMetricTargets, metric.metricTemplateId);
                    return target ? `${actual}/${target}` : String(actual);
                  }).join(" · ")
                : hasShotMetricPair || isShootingDrill
                  ? `${made}/${attempts}`
                  : null;
              return (
                <button
                  key={row.index}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${label}${progressSummary ? `, ${progressSummary}` : ""}`}
                  onClick={() => setSelectedTrackRoundByDrill((current) => ({ ...current, [groupKey]: row.index }))}
                  className={`flex min-w-0 flex-col items-center justify-center rounded-md border px-0.5 py-1 transition ${
                    selected ? "border-orange-500 bg-[#111] text-white shadow-[0_2px_0_#a93c0d]" : trackedEntryIndexes.has(row.index) ? "border-orange-400 bg-white text-zinc-900" : "border-zinc-200 bg-white text-zinc-500"
                  }`}
                  data-testid={`track-spot-${row.index}`}
                >
                  <span className="max-w-full truncate text-[7px] font-bold uppercase leading-tight sm:text-[8px]">{label}</span>
                  {progressSummary && <span className={`mt-0.5 font-mono text-[8px] font-bold tabular-nums sm:text-[9px] ${selected ? "text-orange-300" : ""}`}>{progressSummary}</span>}
                </button>
              );
            })}
          </div>
        {dribbleMetrics.length > 0 ? (
          <div className="flex min-w-0 flex-col gap-2">
            {dribbleMetrics.map((metric) => {
              const target = getPlannedMetricTarget(entry.plannedMetricTargets, metric.metricTemplateId);
              const actual = Number(entry.metrics[metric.metricTemplateId] ?? 0);
              const inputId = `track-dribbles-${index}-${metric.metricTemplateId}`;
              return (
                <div key={metric.metricTemplateId} className="flex min-w-0 flex-nowrap items-center gap-2">
                  <div className="mr-auto min-w-0 flex-1">
                    <p className="truncate text-[9px] font-bold uppercase tracking-wider text-zinc-500">{metric.template.label}</p>
                    <p className="font-mono text-xs font-bold tabular-nums text-zinc-900">
                      {target ? `${actual} / ${target} dribbles` : `${actual} dribbles`}
                    </p>
                  </div>
                  {target && entry.drill.category !== "ball-handling" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={actual >= target}
                      onClick={() => completeMetricTarget(index, metric.metricTemplateId, target)}
                      className="h-9 shrink-0 border-orange-200 bg-orange-50 px-3 text-xs font-bold text-orange-800 hover:bg-orange-100 disabled:border-orange-200 disabled:bg-orange-50 disabled:text-orange-800 disabled:opacity-70"
                      data-testid={`button-complete-dribble-target-${index}-${metric.metricTemplateId}`}
                    >
                      {actual >= target ? "Target reached" : `Complete ${target}`}
                    </Button>
                  )}
                  {entry.drill.category === "ball-handling" && (
                    <BallHandlingCountdown
                      onComplete={() => {
                        if (target && target > 0) {
                          completeMetricTarget(index, metric.metricTemplateId, target);
                        } else {
                          setTrackedEntryIndexes((current) => new Set(current).add(index));
                        }
                        selectTrackRoundForInput(groupKey, index);
                      }}
                      data-testid={`ball-handling-timer-${index}`}
                    />
                  )}
                  <label className="sr-only" htmlFor={inputId}>{metric.template.label} completed</label>
                  <Input
                    id={inputId}
                    type="text"
                    inputMode="numeric"
                    aria-label={`${metric.template.label} completed${target ? `, target ${target}` : ""}`}
                    placeholder={target ? String(target) : "Count"}
                    value={getMetricInputValue(index, metric.metricTemplateId, entry.metrics[metric.metricTemplateId])}
                    onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }}
                    onChange={(event) => handleMetricInputChange(index, metric.metricTemplateId, event.target.value)}
                    className="h-9 w-[76px] shrink-0 border-zinc-200 bg-white px-2 text-center font-mono text-sm font-bold tabular-nums text-zinc-950"
                    data-testid={`input-dribbles-${index}-${metric.metricTemplateId}`}
                  />
                </div>
              );
            })}
            {additionalMetrics.map((metric) => (
              <label key={metric.metricTemplateId} className="flex min-w-0 items-center justify-end gap-2">
                <span className="truncate text-[9px] font-bold uppercase text-zinc-500">{metric.template.label}</span>
                <Input
                  type="text"
                  inputMode="numeric"
                  aria-label={metric.template.label}
                  value={getMetricInputValue(index, metric.metricTemplateId, entry.metrics[metric.metricTemplateId])}
                  onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }}
                  onChange={(event) => handleMetricInputChange(index, metric.metricTemplateId, event.target.value)}
                  className="h-8 w-[52px] border-zinc-200 bg-white px-1 text-center font-mono text-xs font-bold tabular-nums text-zinc-950"
                  data-testid={`input-metric-${index}-${metric.metricTemplateId}`}
                />
              </label>
            ))}
          </div>
        ) : hasShotMetricPair || isShootingDrill ? (
          <div className="flex min-w-0 items-center justify-end gap-1 sm:justify-start">
              <label className="sr-only" htmlFor={`track-made-${index}`}>Makes</label>
              <Input id={`track-made-${index}`} type="text" inputMode="numeric" placeholder="Made" aria-label={`${locationLabel(selectedRow, rows.findIndex((row) => row.index === index))} makes`} value={madeMetric ? getMetricInputValue(index, madeMetric.metricTemplateId, entry.metrics[madeMetric.metricTemplateId]) : entry.shotsMade ? String(entry.shotsMade) : ""} onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }} onChange={(event) => {
                const value = event.target.value.replace(/\D/g, "");
                if (madeMetric) handleMetricInputChange(index, madeMetric.metricTemplateId, value);
                else {
                  setTrackedEntryIndexes((current) => new Set(current).add(index));
                  updateEntry(index, "shotsMade", Number(value) || 0);
                }
              }} className="h-9 min-w-0 flex-1 border-zinc-200 bg-white px-2 text-center font-mono text-sm font-bold tabular-nums text-zinc-950 placeholder:text-[10px] placeholder:text-zinc-400 sm:h-8 sm:w-[54px] sm:flex-none" data-testid={`track-made-input-${index}`} />
              <span className="font-heading text-base font-black text-orange-600">/</span>
              <label className="sr-only" htmlFor={`track-attempts-${index}`}>Attempts</label>
              <Input id={`track-attempts-${index}`} type="text" inputMode="numeric" placeholder="Att." aria-label={`${locationLabel(selectedRow, rows.findIndex((row) => row.index === index))} attempts`} value={attemptsMetric ? getMetricInputValue(index, attemptsMetric.metricTemplateId, entry.metrics[attemptsMetric.metricTemplateId]) : entry.shotsAttempted ? String(entry.shotsAttempted) : ""} onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }} onChange={(event) => {
                const value = event.target.value.replace(/\D/g, "");
                if (attemptsMetric) handleMetricInputChange(index, attemptsMetric.metricTemplateId, value);
                else {
                  setTrackedEntryIndexes((current) => new Set(current).add(index));
                  updateEntry(index, "shotsAttempted", Number(value) || 0);
                }
              }} className="h-9 min-w-0 flex-1 border-zinc-200 bg-white px-2 text-center font-mono text-sm font-bold tabular-nums text-zinc-950 placeholder:text-[10px] placeholder:text-zinc-400 sm:h-8 sm:w-[54px] sm:flex-none" data-testid={`track-attempts-input-${index}`} />
              {additionalMetrics.map((metric) => (
                <label key={metric.metricTemplateId} className="min-w-0">
                  <span className="sr-only">{metric.template.label}</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    aria-label={metric.template.label}
                    value={getMetricInputValue(index, metric.metricTemplateId, entry.metrics[metric.metricTemplateId])}
                    onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }}
                    onChange={(event) => handleMetricInputChange(index, metric.metricTemplateId, event.target.value)}
                    className="h-8 w-[42px] border-zinc-200 bg-white px-1 text-center font-mono text-xs font-bold tabular-nums text-zinc-950"
                    data-testid={`input-metric-${index}-${metric.metricTemplateId}`}
                  />
                </label>
              ))}
          </div>
        ) : (
          <div className="grid shrink-0 grid-cols-1 gap-1">
            {additionalMetrics.map((metric) => (
              <label key={metric.metricTemplateId} className="min-w-0">
                <span className="sr-only">{metric.template.label}</span>
                <Input type="text" inputMode="numeric" placeholder={metric.template.label.slice(0, 1)} value={getMetricInputValue(index, metric.metricTemplateId, entry.metrics[metric.metricTemplateId])} onFocus={(event) => { selectTrackRoundForInput(groupKey, index); event.currentTarget.select(); }} onChange={(event) => handleMetricInputChange(index, metric.metricTemplateId, event.target.value)} className="h-8 w-[44px] border-zinc-200 bg-white text-center font-mono text-sm font-bold tabular-nums text-zinc-950" data-testid={`input-metric-${index}-${metric.metricTemplateId}`} />
              </label>
            ))}
          </div>
        )}
        </div>
      </div>
    );
  };

  if (isStartingWorkout) {
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950 p-5 text-zinc-950">
        <div className="w-full max-w-sm rounded-3xl border border-zinc-200 bg-[#fbfaf7] p-7 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-orange-500/25 border-t-orange-500">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-transparent border-t-orange-500" aria-hidden="true" />
          </div>
          <p className="font-mono text-xs font-black uppercase tracking-[.2em] text-orange-600">Getting your workout ready</p>
          <p className="mt-2 font-heading text-2xl font-black uppercase">Loading your drills</p>
          <p className="mt-2 text-sm text-zinc-600">Your workout will open in a moment.</p>
        </div>
      </div>
    );
  }

  // Render drill selection list
  return (
     <div className="mx-auto max-w-6xl space-y-4 p-3 pb-4 sm:space-y-6 sm:p-6 sm:pb-24">
      <div className="flex flex-nowrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-heading uppercase tracking-wide sm:text-4xl" data-testid="text-page-title">Training Log</h1>
          <p className="hidden text-sm text-muted-foreground sm:block">Build workouts, track progress, get better</p>
        </div>
        
        <div className="flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="group h-9 w-9 rounded-full border-[#464741] bg-transparent p-0 text-[#c0bfb6] transition hover:border-white/40 hover:bg-transparent hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,0.10)] data-[state=open]:border-white/40 data-[state=open]:bg-[#090909] data-[state=open]:text-white data-[state=open]:shadow-[0_0_12px_rgba(255,255,255,0.12)]"
                aria-label="Create a drill or workout"
                title="Create"
                data-testid="button-create-menu"
              >
                <Plus className="h-5 w-5 transition-transform group-data-[state=open]:rotate-45" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl border-zinc-800 bg-[#080808] p-1.5 text-zinc-100 shadow-[0_16px_48px_rgba(0,0,0,.7)]">
              <DropdownMenuItem onSelect={() => setIsCreateDrillOpen(true)} className="h-12 cursor-pointer gap-2.5 rounded-lg px-2.5 text-sm text-zinc-100 focus:bg-zinc-900 focus:text-white" data-testid="menu-create-drill">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-[#f26a1b]">
                  <Crosshair className="h-[18px] w-[18px]" />
                </span>
                Create a Drill
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setLocation("/drills?build=1&intent=save")} className="h-12 cursor-pointer gap-2.5 rounded-lg px-2.5 text-sm text-zinc-100 focus:bg-zinc-900 focus:text-white" data-testid="menu-create-workout">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-[#f26a1b]">
                  <Dumbbell className="h-[18px] w-[18px]" />
                </span>
                Create a Workout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type="button"
            variant="outline"
              onClick={() => setIsHistoryOpen(true)}
              aria-pressed={isHistoryOpen}
              aria-label="Open workout history"
            className={`h-9 gap-2 rounded-full border px-3 text-xs font-semibold transition ${
              isHistoryOpen
                ? "border-[#e18153] bg-[#e18153] text-[#1c1b18] hover:bg-[#eb8b5b]"
                : "border-[#464741] bg-transparent text-[#d2d0c7] hover:border-[#8d8d83] hover:bg-transparent"
            }`}
            data-testid="button-view-history"
          >
            <Calendar className="h-4 w-4" />
            History
          </Button>
          <Dialog open={isCreateDrillOpen} onOpenChange={(open) => {
            if (open) setIsCreateDrillOpen(true);
            else resetCreateDrillDialog();
          }}>
            <DialogContent className={isDrillDiagramOpen
              ? "z-[120] box-border flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-[42rem] min-w-0 flex-col gap-0 overflow-hidden rounded-2xl border border-white/15 bg-black p-0 text-zinc-100 shadow-[0_24px_90px_rgba(0,0,0,.72)]"
               : "z-[100] box-border flex max-h-[90dvh] w-[calc(100vw-1.25rem)] max-w-[42rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090909] p-4 text-zinc-100 shadow-[0_24px_90px_rgba(0,0,0,.72)] sm:p-7"}>
              {isDrillDiagramOpen ? (
                <>
                  <DialogHeader className="shrink-0 border-b border-zinc-800 px-4 py-3 pr-14 text-left sm:px-6">
                    <DialogTitle className="font-heading text-lg font-black uppercase tracking-wide text-zinc-50 sm:text-xl">{isBallHandlingDrill ? "Arrange the ball-handling diagram" : "Arrange the court"}</DialogTitle>
                    <DialogDescription className="sr-only">{isBallHandlingDrill ? "Add a ball and annotations, then drag them into place." : "Add court markers, then drag the handles to resize, rotate, or bend the diagram."}</DialogDescription>
                  </DialogHeader>
                  <div className="min-h-0 overflow-auto p-2">
                    {isBallHandlingDrill ? (
                      <BallHandlingDiagramBuilder
                        value={drillDiagramData?.mode === "ball-handling" ? { ...drillDiagramData, mode: "ball-handling", elements: drillDiagramData.elements.filter((element) => element.type === "ball" || element.type === "arrow" || element.type === "height") as BallHandlingDiagramData["elements"] } : null}
                        onChange={(value) => setDrillDiagramData(value)}
                      />
                    ) : (
                      <DrillDiagramBuilder value={drillDiagramData?.mode === "ball-handling" ? null : drillDiagramData as DrillDiagram | null} onChange={setDrillDiagramData} />
                    )}
                  </div>
                    <DialogFooter className="shrink-0 border-t border-zinc-800 px-3 py-2 sm:px-5 sm:py-3">
                      <Button type="button" onClick={() => setIsDrillDiagramOpen(false)} className="w-full rounded-full bg-[#f26a1b] font-bold text-black hover:bg-[#ff7a2f] sm:w-auto" data-testid="button-done-drill-diagram">Done</Button>
                  </DialogFooter>
                </>
              ) : (
                <>
              <DialogHeader className="mx-auto w-full max-w-xl min-w-0 text-center">
                <DialogTitle className="font-heading text-2xl font-black uppercase tracking-wide text-zinc-50 sm:text-3xl">
                  {isCatalogDrillEdit ? "Edit Drill" : "Create Your Own Drill"}
                </DialogTitle>
                <DialogDescription className="sr-only">Create a custom drill and choose its tracking settings.</DialogDescription>
              </DialogHeader>
              <Form {...createDrillForm}>
                <form onSubmit={createDrillForm.handleSubmit(d => createDrillMutation.mutate(d))} className="mx-auto flex min-h-0 w-full min-w-0 max-w-xl flex-1 flex-col">
                  <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-0.5 pb-1">
                    <div className="w-full min-w-0 space-y-4 py-4">
                      <div className="space-y-2">
                        <FormLabel htmlFor="input-drill-title" className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">Drill name</FormLabel>
                        <Input id="input-drill-title" value={createDrillForm.watch("title") ?? ""} onChange={(event) => createDrillForm.setValue("title", event.currentTarget.value, { shouldDirty: true, shouldValidate: true })} className="h-11 rounded-xl border-white/10 bg-[#0d0d0d] px-4 text-base text-zinc-100 placeholder:text-zinc-600 focus-visible:border-white/40 focus-visible:ring-white/10" placeholder="e.g., Baseline crossover series" data-testid="input-drill-title" />
                        {createDrillForm.formState.errors.title?.message && <p className="text-sm text-red-400">{createDrillForm.formState.errors.title.message}</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="min-w-0 space-y-1">
                          <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-400">Category</span>
                          <select aria-label="Category" value={createDrillForm.watch("category")} onChange={(event) => createDrillForm.setValue("category", event.currentTarget.value, { shouldDirty: true, shouldValidate: true })} className="h-9 w-full min-w-0 appearance-none rounded-lg border border-white/10 bg-[#0d0d0d] px-3 text-xs text-zinc-100 outline-none focus:border-white/40 focus:ring-2 focus:ring-white/10" data-testid="select-drill-category">
                            {CUSTOM_DRILL_CATEGORIES.map((category) => <option key={category} value={category} className="bg-zinc-950">{formatCategory(category)}</option>)}
                          </select>
                        </label>
                        <label className="min-w-0 space-y-1">
                          <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-400">Difficulty</span>
                          <select aria-label="Difficulty" value={createDrillForm.watch("difficulty")} onChange={(event) => createDrillForm.setValue("difficulty", event.currentTarget.value, { shouldDirty: true, shouldValidate: true })} className="h-9 w-full min-w-0 appearance-none rounded-lg border border-white/10 bg-[#0d0d0d] px-3 text-xs text-zinc-100 outline-none focus:border-white/40 focus:ring-2 focus:ring-white/10" data-testid="select-drill-difficulty">
                            {DIFFICULTY_LEVELS.map((level) => <option key={level} value={level} className="bg-zinc-950">{level.charAt(0).toUpperCase() + level.slice(1)}</option>)}
                          </select>
                        </label>
                      </div>
                      <label className="block space-y-2">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">Estimated time (minutes) <span className="font-normal tracking-normal text-zinc-500">(optional)</span></span>
                        <Input
                          id="input-drill-duration-minutes"
                          type="number"
                          min={1}
                          max={240}
                          step={1}
                          value={createDrillForm.watch("durationMinutes") ?? ""}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            createDrillForm.setValue("durationMinutes", value === "" ? undefined : Number(value), {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }}
                          className="h-11 rounded-xl border-white/10 bg-[#0d0d0d] px-4 text-base text-zinc-100 placeholder:text-zinc-600 focus-visible:border-white/40 focus-visible:ring-white/10"
                          placeholder="e.g. 10"
                          data-testid="input-drill-duration-minutes"
                        />
                        {createDrillForm.formState.errors.durationMinutes?.message && <p className="text-sm text-red-400">{createDrillForm.formState.errors.durationMinutes.message}</p>}
                      </label>
                      <div className="space-y-2">
                        <FormLabel htmlFor="input-drill-description" className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">Description <span className="font-normal tracking-normal text-zinc-500">(optional)</span></FormLabel>
                        <Textarea id="input-drill-description" value={createDrillForm.watch("description") ?? ""} onChange={(event) => createDrillForm.setValue("description", event.currentTarget.value, { shouldDirty: true })} className="min-h-24 resize-y rounded-xl border-white/10 bg-[#0d0d0d] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus-visible:border-white/40 focus-visible:ring-white/10" placeholder="What should the player focus on?" data-testid="input-drill-description" />
                      </div>
                      <section className="space-y-2.5">
                        <div className="flex items-end justify-between gap-3">
                          <FormLabel className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">{isBallHandlingDrill ? "Ball-handling diagram" : "Court diagram"}</FormLabel>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsDrillDiagramOpen(true)}
                          className="h-11 w-full justify-between rounded-xl border-white/10 bg-[#0d0d0d] px-4 text-left text-sm font-semibold text-zinc-100 hover:border-white/30 hover:bg-white/[0.03] hover:text-white"
                          data-testid="button-open-drill-diagram"
                        >
                          <span>{drillDiagramData?.elements.length ? `Edit ${isBallHandlingDrill ? "ball-handling" : "court"} diagram` : `Arrange ${isBallHandlingDrill ? "ball-handling" : "court"} diagram`}</span>
                          <ChevronRight className="h-4 w-4 text-zinc-400" />
                        </Button>
                      </section>

                      <div className="space-y-2" data-testid="custom-drill-video">
                        <FormLabel className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">
                          Drill Video <span className="font-normal tracking-normal text-zinc-500">(optional)</span>
                        </FormLabel>
                        {isCatalogDrillEdit && catalogEditData?.drill.videoUrl && !drillVideoFile && (
                          <p className="text-xs text-zinc-400">Current video attached</p>
                        )}
                        {drillVideoFile ? (
                          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-3">
                            <Video className="h-5 w-5 shrink-0 text-zinc-400" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{drillVideoFile.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {(drillVideoFile.size / (1024 * 1024)).toFixed(1)} MB
                              </p>
                              {drillVideoUploading && <Progress value={drillVideoProgress} className="mt-1 h-1.5" />}
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                              onClick={() => setDrillVideoFile(null)}
                              disabled={drillVideoUploading}
                              data-testid="button-remove-drill-video"
                              aria-label="Remove drill video"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#0d0d0d] p-3 transition hover:border-white/35">
                            <Upload className="h-4 w-4 text-zinc-400" />
                            <span className="text-sm text-zinc-400">Choose a video</span>
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) setDrillVideoFile(file);
                                event.target.value = "";
                              }}
                              data-testid="input-drill-video"
                            />
                          </label>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsMoreOptionsOpen(true)}
                        className="h-11 w-full justify-between rounded-xl border-white/10 bg-[#0d0d0d] px-4 text-sm font-semibold text-zinc-100 hover:border-white/30 hover:bg-white/[0.03] hover:text-white"
                        data-testid="button-open-more-options"
                      >
                        <span>More options</span>
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      </Button>

                      <Dialog open={isMoreOptionsOpen} onOpenChange={setIsMoreOptionsOpen}>
                        <DialogContent
                          overlayClassName="z-[130] bg-black/75"
                          className="z-[140] max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-xl overflow-y-auto border border-white/10 bg-[#090909] p-4 text-zinc-100 shadow-[0_24px_90px_rgba(0,0,0,.72)] sm:p-6"
                          data-testid="dialog-more-drill-options"
                        >
                          <DialogHeader className="pr-8 text-left">
                            <DialogTitle className="font-heading text-xl font-black uppercase tracking-wide">More Options</DialogTitle>
                            <DialogDescription className="sr-only">Choose tracking, sharing, and preset round options for this drill.</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-5">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <FormField
                                control={createDrillForm.control}
                                name="trackShots"
                                render={({ field }) => (
                                  <FormItem className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/30 px-3 py-2.5">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value}
                                        onCheckedChange={(checked) => {
                                          field.onChange(checked);
                                          if (!checked) setPresetRounds((rounds) => rounds.map((round) => ({ ...round, shotLocation: undefined })));
                                        }}
                                        data-testid="checkbox-track-shots"
                                      />
                                    </FormControl>
                                    <FormLabel className="!mt-0 text-sm">Track Shot Locations</FormLabel>
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={createDrillForm.control}
                                name="isShared"
                                render={({ field }) => (
                                  <FormItem className="flex items-center justify-between gap-2.5 rounded-lg border border-white/10 bg-black/30 px-3 py-2.5">
                                    <FormLabel className="!mt-0 text-sm">Share with Community</FormLabel>
                                    <FormControl>
                                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-share-community" />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            </div>

                            <div className="space-y-2">
                              <FormLabel className="text-sm">Tracking Metrics</FormLabel>
                              <div className="flex flex-wrap gap-2">
                                {metricTemplates && metricTemplates.length > 0 ? (
                                  metricTemplates.map((template) => {
                                    const isSelected = selectedMetricTemplateIds.includes(template.id);
                                    return (
                                      <Badge
                                        key={template.id}
                                        variant="outline"
                                        className={`cursor-pointer select-none transition-colors ${
                                          isSelected
                                            ? "border-[#f26a1b] bg-[#f26a1b] text-black hover:bg-[#ff7a2f]"
                                            : "border-zinc-700 bg-transparent text-zinc-300 hover:border-[#f26a1b]/60 hover:bg-[#f26a1b]/10"
                                        }`}
                                        onClick={() => {
                                          setSelectedMetricTemplateIds((previous) => {
                                            if (isSelected) {
                                              setPresetRounds((rounds) => rounds.map((round) => {
                                                const next = { ...round.metricValues };
                                                delete next[template.id];
                                                return { ...round, metricValues: next };
                                              }));
                                              return previous.filter((id) => id !== template.id);
                                            }
                                            return [...previous, template.id];
                                          });
                                        }}
                                        data-testid={`metric-badge-${template.name.toLowerCase().replace(/\s+/g, '-')}`}
                                      >
                                        {isSelected && <Check className="mr-1 h-3 w-3" />}
                                        {template.label || template.name}
                                      </Badge>
                                    );
                                  })
                                ) : (
                                  <p className="text-xs text-muted-foreground">No metric templates available</p>
                                )}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <FormLabel>Preset Rounds <span className="text-xs font-normal text-muted-foreground">(optional)</span></FormLabel>
                                <Button type="button" size="sm" variant="outline" onClick={addPresetRound} data-testid="button-add-preset-round">
                                  <Plus className="mr-1 h-3.5 w-3.5" /> Add Round
                                </Button>
                              </div>

                              {presetRounds.length > 0 && (
                                <div className="min-w-0 space-y-2">
                                  {presetRounds.map((round, roundIndex) => (
                                    <div key={roundIndex} className="min-w-0 space-y-2 rounded-lg border border-white/10 bg-black/30 p-2.5">
                                      <div className="flex items-center justify-between">
                                        <Badge variant="secondary" className="text-xs">Round {roundIndex + 1}</Badge>
                                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removePresetRound(roundIndex)} data-testid={`button-remove-preset-round-${roundIndex}`} aria-label={`Remove round ${roundIndex + 1}`}>
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                      <div className="grid min-w-0 grid-cols-2 gap-2">
                                        {createDrillTrackShots && (
                                          <label className="min-w-0 space-y-1">
                                            <span className="block truncate text-[10px] font-medium text-muted-foreground">Location</span>
                                            <Select value={round.shotLocation || "__any__"} onValueChange={(value) => updatePresetRoundLocation(roundIndex, value)}>
                                              <SelectTrigger className="h-8 w-full min-w-0 text-xs" data-testid={`select-preset-round-loc-${roundIndex}`}>
                                                <SelectValue placeholder="Location" />
                                              </SelectTrigger>
                                              <SelectContent className="z-[160]">
                                                <SelectItem value="__any__">Any</SelectItem>
                                                {(shotLocationOptions ?? []).map((location) => (
                                                  <SelectItem key={location.slug} value={location.slug}>{location.label}</SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </label>
                                        )}
                                        {selectedMetricTemplateIds.map((templateId) => {
                                          const template = metricTemplates?.find((item) => item.id === templateId);
                                          return (
                                            <label key={templateId} className="min-w-0 space-y-1">
                                              <span className="block truncate text-[10px] font-medium text-muted-foreground">{template?.label || template?.name || "Metric"}</span>
                                              <Input
                                                type="number"
                                                min={0}
                                                placeholder="0"
                                                value={round.metricValues[templateId] ?? ""}
                                                onChange={(event) => updatePresetRoundMetric(roundIndex, templateId, event.target.value === "" ? 0 : Number(event.target.value))}
                                                className="h-8 w-full min-w-0 text-center text-sm"
                                                data-testid={`input-preset-round-${roundIndex}-metric-${templateId}`}
                                                aria-label={`${template?.label || template?.name || "Metric"} for round ${roundIndex + 1}`}
                                              />
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <DialogFooter>
                            <Button type="button" onClick={() => setIsMoreOptionsOpen(false)} className="rounded-full bg-[#f26a1b] font-bold text-black hover:bg-[#ff7a2f]">
                              Done
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>

                  <DialogFooter className="mt-3 flex-shrink-0 flex-col-reverse border-t border-zinc-800 pt-4 sm:flex-row">
                    <Button className="w-full rounded-full border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-900 sm:w-auto" type="button" variant="outline" onClick={resetCreateDrillDialog}>
                      Cancel
                    </Button>
                    <Button className="w-full rounded-full bg-[#f26a1b] font-bold text-black hover:bg-[#ff7a2f] sm:w-auto" type="submit" disabled={createDrillMutation.isPending || drillVideoUploading || !hasCompatibleDrillDiagram} data-testid="button-save-drill">
                      {drillVideoUploading ? "Uploading..." : createDrillMutation.isPending ? (isCatalogDrillEdit ? "Saving..." : "Creating...") : isCatalogDrillEdit ? "Save Drill" : "Create Drill"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
                </>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main Content Area */}
      {activeView === "library" && !workoutInProgress && (
        <div className="space-y-5 sm:space-y-6">
          {!showCreateWorkoutMode ? (
            <>
              <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3" aria-label="Training actions">
                <WorkoutStartChoice
                  initiallyOpen={showWorkoutChoiceOnReturn}
                  onRegular={() => setLocation("/drills?build=1&fromStartChoice=1&returnTo=%2Flog")}
                  onPro={() => setLocation("/drills?build=pro&fromStartChoice=1&returnTo=%2Flog")}
                />

                <button
                  type="button"
                  className="group flex min-h-[94px] cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
                  onClick={() => {
                    if (refuseToReplacePausedWorkout()) return;
                    setFreeShootDraft(null);
                    setFreeShootElapsedMs(0);
                    setShowFreeShotMode(true);
                  }}
                  data-testid="action-free-shoot"
                  aria-label="Start free shoot"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12">
                    <Goal className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} />
                  </span>
                  <span>
                    <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">Free Shoot</span>
                    <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">Tap zones to log shots live</span>
                  </span>
                </button>

                <Link
                  href="/courses"
                  className="group flex min-h-[94px] min-w-0 cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
                  data-testid="action-courses"
                  aria-label={coursesAvailable ? "Open Courses" : "Courses coming soon"}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12">
                    <GraduationCap className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} />
                  </span>
                  <span>
                    <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">{coursesAvailable ? "Courses" : "Courses · Coming soon"}</span>
                    <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">{coursesAvailable ? "Follow a training plan" : "Browse upcoming courses"}</span>
                  </span>
                </Link>

                <Link
                  href="/drills"
                  className="group flex min-h-[94px] min-w-0 cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
                  data-testid="action-drill-library"
                  aria-label="Open Drill Library"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12">
                    <LibraryBig className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} />
                  </span>
                  <span>
                    <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">Drill Library</span>
                    <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">Browse every drill</span>
                  </span>
                </Link>
              </section>

              <section data-testid="section-saved-workouts">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <h3 className="flex min-h-9 items-center gap-2 text-sm font-semibold uppercase tracking-wider text-foreground">
                    <Bookmark className="h-4 w-4 text-primary" />
                    <span>Saved Workouts</span>
                    <Badge variant="secondary" className="normal-case tracking-normal" data-testid="badge-saved-workout-count">
                      {savedWorkoutLimit === null ? savedWorkoutCount : `${savedWorkoutCount}/${savedWorkoutLimit}`}
                    </Badge>
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setLocation("/workout-library")}
                    className="h-8 gap-1.5 rounded-full border-zinc-700 bg-transparent px-3 text-xs text-zinc-200 transition hover:border-white/40 hover:bg-transparent hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,0.10)]"
                    data-testid="button-open-workout-library"
                  >
                    <Dumbbell className="h-3.5 w-3.5 text-white" />
                    Workout Library
                  </Button>
                </div>

                {savedWorkoutLimitReached && (
                  <div className="mt-2 flex">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openProOffer("unlimited saved workouts")}
                      className="h-9 min-w-[112px] rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3 text-[11px] font-black tracking-[0.04em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,0.35)] transition hover:brightness-110 hover:shadow-[0_0_24px_rgba(249,115,22,0.5)] focus-visible:ring-2 focus-visible:ring-orange-200/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] sm:h-10 sm:px-4"
                      data-testid="button-upgrade-saved-workouts"
                    >
                      <Crown className="mr-1.5 h-3.5 w-3.5 shrink-0 text-zinc-950" aria-hidden="true" />
                      Upgrade to Pro
                    </Button>
                  </div>
                )}

                {personalWorkoutsLoading ? (
                  <div className="mt-3 flex snap-x gap-3 overflow-hidden" aria-label="Loading saved workouts">
                    <Skeleton className="aspect-[3/4] w-[168px] shrink-0 rounded-xl sm:w-[190px]" />
                    <Skeleton className="aspect-[3/4] w-[168px] shrink-0 rounded-xl sm:w-[190px]" />
                    <Skeleton className="aspect-[3/4] w-[168px] shrink-0 rounded-xl sm:w-[190px]" />
                  </div>
                ) : personalWorkoutsError ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                    <p className="text-sm text-muted-foreground">Saved workouts couldn’t be loaded.</p>
                    <Button type="button" size="sm" variant="outline" onClick={() => void refetchPersonalWorkouts()}>
                      Try again
                    </Button>
                  </div>
                ) : savedWorkoutCards.length ? (
                  <div
                    className="mt-3 flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-3 pr-1"
                    data-testid="saved-workout-cards"
                    aria-label="Saved workout cards"
                  >
                    {savedWorkoutCards.map(({ workout, number, drills }) => (
                      <WorkoutPreviewCard
                        key={`saved-workout-${workout.id}`}
                        className="w-[168px] shrink-0 snap-start sm:w-[190px]"
                        name={workout.name}
                        description={workout.description}
                        number={number}
                        estimatedDuration={workout.estimatedDuration}
                        drills={drills}
                        onStart={() => setPreviewSavedWorkoutId(workout.id)}
                        startLabel="Preview"
                        startAriaLabel={`Preview ${workout.name}`}
                        articleTestId={`saved-workout-${workout.id}`}
                        startTestId={`button-preview-saved-workout-${workout.id}`}
                        footerActions={!workout.isAssigned ? (
                          <>
                            <span
                              className="inline-flex h-8 w-8 items-center justify-center text-white"
                              role="img"
                              aria-label={`${workout.name} is saved`}
                              title="Saved workout"
                            >
                              <Bookmark className="h-4 w-4" fill="currentColor" />
                            </span>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  aria-label={`Remove ${workout.name}`}
                                  data-testid={`button-delete-saved-workout-${workout.id}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remove saved workout?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    “{workout.name}” will be removed from Saved Workouts. This won’t delete any training history.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="border-white/15 bg-zinc-900 hover:border-white/30 hover:bg-zinc-800 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                                    Keep workout
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    destructive
                                    onClick={() => deleteSavedWorkoutMutation.mutate(workout.id)}
                                    className="border-red-700 bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                  >
                                    Remove
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        ) : undefined}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 flex min-h-40 flex-col items-center justify-center px-4 py-6 text-center">
                    <Bookmark className="mb-3 h-8 w-8 text-white/45" aria-hidden="true" />
                    <p className="font-heading text-base font-black uppercase tracking-wide text-white">No saved workouts yet</p>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                      Save a PLAYR1 workout from the library or build your own.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setLocation("/workout-library")}
                        className="border-white/20 bg-transparent text-white hover:border-white/50 hover:bg-white/[0.05] hover:text-white focus-visible:ring-white/60"
                      >
                        Workout Library
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setLocation("/drills?build=1&intent=save")}
                        className="border-white/20 bg-transparent text-white hover:border-white/50 hover:bg-white/[0.05] hover:text-white focus-visible:ring-white/60"
                      >
                        Build a workout
                      </Button>
                    </div>
                  </div>
                )}
                <WorkoutPreviewDialog
                  workout={selectedSavedWorkout ? {
                    name: selectedSavedWorkout.workout.name,
                    description: selectedSavedWorkout.workout.description,
                    number: selectedSavedWorkout.number,
                    estimatedDuration: selectedSavedWorkout.workout.estimatedDuration,
                    drills: selectedSavedWorkout.drills,
                  } : null}
                  open={Boolean(selectedSavedWorkout)}
                  isStarting={startingSavedWorkoutId === selectedSavedWorkout?.workout.id}
                  onOpenChange={(open) => { if (!open) setPreviewSavedWorkoutId(null); }}
                  onStart={() => {
                    if (!selectedSavedWorkout) return;
                    const workoutId = selectedSavedWorkout.workout.id;
                    setStartingSavedWorkoutId(workoutId);
                    void startWorkoutFromTemplate(workoutId).then((started) => {
                      if (started) setPreviewSavedWorkoutId(null);
                    }).finally(() => setStartingSavedWorkoutId(null));
                  }}
                />
              </section>

              {/* Favorite Drills Section */}
              {(() => {
                const favDrills = (allDrills || []).filter(d => favoriteDrillIds?.includes(d.id));
                if (!favDrills.length) return null;
                return (
                  <section className="space-y-2 sm:space-y-3" data-testid="section-favorite-drills">
                    <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      <Heart className="h-4 w-4 fill-current text-primary" />
                      Favorite Drills
                    </h3>
                    <div className="grid max-h-[18vh] grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-none sm:overflow-visible sm:pr-0">
                      {favDrills.map(drill => (
                        <Card
                          key={`fav-drill-${drill.id}`}
                          className="cursor-pointer hover-elevate group"
                          onClick={() => quickStartDrill(drill.id)}
                          data-testid={`fav-drill-${drill.id}`}
                        >
                          <CardContent className="flex min-h-[56px] items-center gap-2 p-2 sm:gap-3 sm:p-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 sm:h-9 sm:w-9">
                              <Target className="h-4 w-4 text-orange-500" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="truncate text-xs font-medium sm:text-sm">{drill.title}</h4>
                              <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
                                {formatCategory(drill.category)} · {drill.difficulty}
                              </p>
                            </div>
                            <Play className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </section>
                );
              })()}

              {/* Create Challenge Dialog */}
              <Dialog
                open={showChallengeDialog}
                onOpenChange={(open) => {
                  setShowChallengeDialog(open);
                  if (!open && new URLSearchParams(searchParams).get("createChallenge") === "1") {
                    setLocation("/log", { replace: true });
                  }
                }}
              >
                      <DialogContent className="border-black/10 bg-white text-zinc-950">
                  <DialogHeader>
                    <DialogTitle>Create a New Challenge</DialogTitle>
                    <DialogDescription>Set a goal and track your progress</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Challenge Name</Label>
                      <Input
                        placeholder="e.g., 100 Three-Pointers"
                        value={newChallenge.name}
                        onChange={(e) => setNewChallenge({ ...newChallenge, name: e.target.value })}
                        data-testid="input-challenge-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        placeholder="Describe your challenge..."
                        value={newChallenge.description}
                        onChange={(e) => setNewChallenge({ ...newChallenge, description: e.target.value })}
                        data-testid="input-challenge-description"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select value={newChallenge.category} onValueChange={(v) => setNewChallenge({ ...newChallenge, category: v as typeof newChallenge.category })}>
                          <SelectTrigger data-testid="select-challenge-category"><SelectValue /></SelectTrigger>
                          <SelectContent className="border-black/10 bg-white text-zinc-900">
                            {CHALLENGE_CATEGORIES.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Metric</Label>
                        <Select value={newChallenge.metric} onValueChange={(v) => setNewChallenge({ ...newChallenge, metric: v as typeof newChallenge.metric })}>
                          <SelectTrigger data-testid="select-challenge-metric"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CHALLENGE_METRICS.map((metric) => (
                              <SelectItem key={metric} value={metric}>
                                {metric.charAt(0).toUpperCase() + metric.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Goal Type</Label>
                        <Select value={newChallenge.goalType} onValueChange={(v) => setNewChallenge({ ...newChallenge, goalType: v as typeof newChallenge.goalType })}>
                          <SelectTrigger data-testid="select-challenge-goal-type"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="total">Total</SelectItem>
                            <SelectItem value="consecutive">Consecutive</SelectItem>
                            <SelectItem value="timed">Timed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Target Value</Label>
                        <Input
                          type="number"
                          value={newChallenge.targetValue}
                          onChange={(e) => setNewChallenge({ ...newChallenge, targetValue: parseInt(e.target.value) || 0 })}
                          data-testid="input-challenge-target"
                        />
                      </div>
                    </div>
                    {newChallenge.goalType === "timed" && (
                      <div className="space-y-2">
                        <Label>Time Limit (minutes)</Label>
                        <Input
                          type="number"
                          placeholder="e.g., 30"
                          value={newChallenge.timeLimit ?? ""}
                          onChange={(e) => setNewChallenge({ ...newChallenge, timeLimit: e.target.value ? parseInt(e.target.value) : undefined })}
                          data-testid="input-challenge-time-limit"
                        />
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button
                      onClick={() => createChallengeMutation.mutate(newChallenge)}
                      disabled={!newChallenge.name || createChallengeMutation.isPending}
                      data-testid="button-submit-challenge"
                    >
                      {createChallengeMutation.isPending ? "Creating..." : "Create & Start"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {/* Start Workout Dialog */}
              <Dialog open={isStartWorkoutDialogOpen} onOpenChange={(open) => { setIsStartWorkoutDialogOpen(open); if (!open) setStartWorkoutDrillSearch(""); }}>
                <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
                  <DialogHeader>
                    <DialogTitle>Start Workout</DialogTitle>
                    <DialogDescription>Select drills to add to your workout</DialogDescription>
                  </DialogHeader>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search drills..."
                      value={startWorkoutDrillSearch}
                      onChange={(e) => setStartWorkoutDrillSearch(e.currentTarget.value)}
                      autoComplete="off"
                      className="pl-9"
                      data-testid="input-start-workout-search"
                    />
                  </div>
                  {selectedDrillIds.size > 0 && (
                    <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
                      <span className="text-sm text-muted-foreground">{selectedDrillIds.size} drill{selectedDrillIds.size !== 1 ? 's' : ''} selected</span>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          onClick={() => {
                            setIsStartWorkoutDialogOpen(false);
                            setStartWorkoutDrillSearch("");
                            startWorkoutFromDrills("complete");
                          }}
                          data-testid="button-start-quick-complete"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Quick Complete
                        </Button>
                        <Button
                          size="sm"
                          className="gap-1.5"
                          onClick={() => {
                            setIsStartWorkoutDialogOpen(false);
                            setStartWorkoutDrillSearch("");
                            startWorkoutFromDrills("track");
                          }}
                          data-testid="button-start-track-stats"
                        >
                          <Target className="w-3.5 h-3.5" />
                          Track Stats
                        </Button>
                      </div>
                    </div>
                  )}
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                    {drillsLoadError ? (
                      <div className="py-6 text-center">
                        <p className="text-sm text-muted-foreground mb-3">Unable to load drills.</p>
                        <button onClick={() => refetchDrills()} className="text-xs text-primary underline">Try again</button>
                      </div>
                    ) : drillsLoading ? (
                      <div className="space-y-3">
                        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
                      </div>
                    ) : (() => {
                      const searchLower = startWorkoutDrillSearch.toLowerCase().trim();
                      const filtered = searchLower
                        ? (allDrills || []).filter(d =>
                            d.title.toLowerCase().includes(searchLower) ||
                            d.category.toLowerCase().includes(searchLower) ||
                            d.difficulty.toLowerCase().includes(searchLower) ||
                            (d.description && d.description.toLowerCase().includes(searchLower))
                          )
                        : (allDrills || []);

                      if (filtered.length === 0) {
                        return (
                          <div className="text-center py-8">
                            <Search className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                            <p className="text-sm text-muted-foreground">
                              {searchLower ? "No drills match your search" : "No drills available"}
                            </p>
                          </div>
                        );
                      }

                      return filtered.map(drill => {
                        const isSelected = selectedDrillIds.has(drill.id);
                        return (
                          <div
                            key={drill.id}
                            className={`flex items-center justify-between p-3 rounded-md border cursor-pointer hover-elevate ${isSelected ? 'border-primary bg-primary/5' : ''}`}
                            onClick={() => toggleDrillSelection(drill.id)}
                            data-testid={`start-drill-option-${drill.id}`}
                          >
                            <div>
                              <h4 className="font-medium text-sm uppercase">{drill.title}</h4>
                              <p className="text-xs text-muted-foreground">
                                {formatCategory(drill.category)} - {drill.difficulty}{drill.category === "ball-handling" ? " · ~1 min" : ""}
                              </p>
                            </div>
                            {isSelected ? (
                              <Check className="w-5 h-5 text-primary shrink-0" />
                            ) : (
                              <Plus className="w-4 h-4 text-muted-foreground shrink-0" />
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            /* Create Workout Mode */
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-500" />
                      Create a Workout
                    </CardTitle>
                    <CardDescription>Select at least 2 drills to combine into a workout</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setShowCreateWorkoutMode(false); setSelectedDrillIds(new Set()); }} data-testid="button-cancel-create-workout">
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1.5"
                      disabled={selectedDrillIds.size < 2}
                      onClick={() => { setIsSaveWorkoutOpen(true); }}
                      data-testid="button-save-new-workout"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save ({selectedDrillIds.size})
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {drillsLoading ? (
                  <div className="space-y-4">
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : (() => {
                  const allDrillsByCategory = groupByCategory(allDrills || []);
                  const toggleCategory = (category: string) => {
                    setExpandedCategories(prev => {
                      const next = new Set(prev);
                      if (next.has(category)) next.delete(category);
                      else next.add(category);
                      return next;
                    });
                  };
                  return (
                    <div className="space-y-2">
                      {Object.entries(allDrillsByCategory).map(([category, categoryDrills]) => {
                        const isCollapsed = !expandedCategories.has(category);
                        const selectedCount = categoryDrills.filter(d => selectedDrillIds.has(d.id)).length;
                        return (
                          <div key={category} className="border rounded-md">
                            <button
                              type="button"
                              onClick={() => toggleCategory(category)}
                              className="flex items-center justify-between gap-2 w-full p-3 text-left hover-elevate rounded-md"
                            >
                              <div className="flex items-center gap-2">
                                {isCollapsed ? <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
                                <span className="font-semibold text-sm uppercase tracking-wide">{formatCategory(category)}</span>
                                <Badge variant="outline" className="text-xs">{categoryDrills.length}</Badge>
                              </div>
                              {selectedCount > 0 && <Badge variant="default" className="text-xs">{selectedCount} selected</Badge>}
                            </button>
                            {!isCollapsed && (
                              <div className="grid gap-2 px-3 pb-3">
                                {categoryDrills.map(drill => (
                                  <div
                                    key={drill.id}
                                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer hover-elevate ${selectedDrillIds.has(drill.id) ? 'border-primary bg-primary/5' : ''}`}
                                    onClick={() => toggleDrillSelection(drill.id)}
                                  >
                                    <Checkbox checked={selectedDrillIds.has(drill.id)} onCheckedChange={() => toggleDrillSelection(drill.id)} className="mt-1" />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-start justify-between gap-2 flex-wrap">
                                        <span className="font-medium">{drill.title}</span>
                                        <Badge variant="secondary" className="shrink-0">{drill.difficulty}</Badge>
                                      </div>
                                      {drill.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{drill.description}</p>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* Save Workout Dialog (for Create Workout mode) */}
          <Dialog open={isSaveWorkoutOpen && showCreateWorkoutMode} onOpenChange={(open) => { if (!open) setIsSaveWorkoutOpen(false); }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Workout</DialogTitle>
                <DialogDescription>Give your workout a name and save it</DialogDescription>
              </DialogHeader>
              <Form {...saveWorkoutForm}>
                <form onSubmit={saveWorkoutForm.handleSubmit(d => saveWorkoutMutation.mutate({ ...d, drillIds: Array.from(selectedDrillIds), asFavorite: true }))} className="space-y-4">
                  <FormField control={saveWorkoutForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Workout Name</FormLabel>
                      <FormControl><Input placeholder="e.g., Morning Ball Handling" {...field} data-testid="input-create-workout-name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={saveWorkoutForm.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl><Textarea placeholder="Describe this workout..." {...field} value={field.value ?? ''} data-testid="input-create-workout-desc" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={saveWorkoutForm.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category (Optional)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                        <FormControl><SelectTrigger data-testid="select-create-workout-category"><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {DRILL_CATEGORIES.map(cat => <SelectItem key={cat} value={cat}>{formatCategory(cat)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  {savedWorkoutLimitReached && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-500/20 bg-orange-500/[0.06] p-3">
                      <p className="text-xs text-muted-foreground">Free accounts can save up to 3 workouts.</p>
                      <Button type="button" size="sm" variant="outline" onClick={() => openProOffer("unlimited saved workouts")}>
                        Upgrade to Pro
                      </Button>
                    </div>
                  )}
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsSaveWorkoutOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={saveWorkoutMutation.isPending || savedWorkoutLimitReached} data-testid="button-confirm-create-workout">
                      {saveWorkoutMutation.isPending ? "Saving..." : "Save Workout"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Save as Favorite Dialog (after completing workout) */}
      <Dialog open={showFavoriteDialog} onOpenChange={(open) => {
        setShowFavoriteDialog(open);
        if (!open) {
          setShowLoggingPreferencePrompt(false);
          setWorkoutEntries([]);
          setCompletedWorkoutEntries([]);
          setSelectedDrillIds(new Set());
          setPostJournalPrompt(null);
          setActiveView("library");
        }
      }}>
        <DialogContent className="max-w-md overflow-hidden border border-zinc-800 bg-black p-0 text-white shadow-2xl sm:rounded-[28px]" data-testid="dialog-workout-complete">
          <div className="relative overflow-hidden px-5 pb-5 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
            <DialogHeader className="sr-only">
              <DialogTitle>Workout complete</DialogTitle>
              <DialogDescription>Choose your default workout logging mode or continue to the workout options.</DialogDescription>
            </DialogHeader>

            {showLoggingPreferencePrompt && (
              <section className="border-b border-zinc-800 pb-4" aria-label="Choose your default workout logging mode">
                <p className="mb-3 text-center text-sm font-semibold text-white">Which workout logging style do you prefer?</p>
                <div className="flex w-full items-center rounded-xl border border-black/10 bg-zinc-100 p-1" aria-label="Default workout logging mode">
                  {([
                    { mode: "complete" as const, label: "Quick Complete", Icon: Check },
                    { mode: "track" as const, label: "Track Stats", Icon: BarChart3 },
                  ]).map(({ mode, label, Icon }, index) => {
                    const selected = selectedLoggingPreference === mode;
                    return (
                      <Fragment key={mode}>
                        {index > 0 && <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-zinc-300" />}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={savingLoggingPreference !== null}
                          onClick={() => void saveWorkoutLoggingPreference(mode)}
                          className={`h-11 flex-1 font-mono text-[11px] font-extrabold uppercase tracking-[.14em] ${
                            selected
                              ? "bg-zinc-950 text-white shadow-sm hover:bg-zinc-800 hover:text-white"
                              : "text-zinc-500 hover:bg-white hover:text-black"
                          }`}
                          aria-pressed={selected}
                          data-testid={`button-default-mode-${mode}`}
                        >
                          {savingLoggingPreference === mode ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Icon className={`mr-1.5 h-4 w-4 ${mode === "complete" ? "text-orange-500" : ""}`} />}
                          {label}
                        </Button>
                      </Fragment>
                    );
                  })}
                </div>
                {selectedLoggingPreference && <p className="mt-2 text-center text-[11px] text-zinc-400">Saved as your account default.</p>}
              </section>
            )}

            {postJournalPrompt && (
              <button
                type="button"
                onClick={() => {
                  const target = `/journal?type=post-workout&trainingLogId=${encodeURIComponent(postJournalPrompt.trainingLogId)}`;
                  setShowFavoriteDialog(false);
                  setLocation(target);
                }}
                className="group relative mt-6 flex w-full flex-col items-center justify-center gap-4 rounded-2xl border border-zinc-800 bg-black px-5 py-7 text-center transition hover:border-zinc-600 hover:bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                data-testid="button-reflect-after-workout"
              >
                <span className="relative flex h-20 w-20 items-center justify-center rounded-[22px] border border-[#f2e6cc] bg-[#eee1c4]">
                  <span className="absolute inset-y-2 left-3 w-px bg-[#9c8765]/60" />
                  <BookMarked className="h-10 w-10 text-[#423727]" strokeWidth={1.8} />
                  <span className="absolute right-4 top-0 h-5 w-2 rounded-b-sm bg-orange-600" />
                </span>
                <span className="font-heading text-xl font-black uppercase tracking-wide text-white sm:text-2xl">Open your journal</span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-black shadow-sm transition-colors group-hover:bg-orange-400 group-focus-visible:outline-none group-focus-visible:ring-2 group-focus-visible:ring-orange-300">
                  Reflect now
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            )}

            <div className="relative mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  if (completedWorkoutEntries.length === 1) {
                    favoriteDrillMutation.mutate(completedWorkoutEntries[0].drillId);
                    toast({ title: "Saved as favorite" });
                    setShowFavoriteDialog(false);
                  } else {
                    setSelectedDrillIds(new Set(completedWorkoutEntries.map((entry) => entry.drillId)));
                    setShowFavoriteDialog(false);
                    setIsSaveWorkoutOpen(true);
                  }
                }}
                className="h-12 border-white/15 bg-[#111] text-xs font-bold uppercase tracking-wide text-white hover:border-orange-400/50 hover:bg-[#181818] hover:text-white"
                data-testid="button-save-favorite"
              >
                <Star className="mr-2 h-4 w-4 text-orange-400" />
                Save as favorite
              </Button>
              <Button
                variant="outline"
                disabled={!shareSessionId}
                onClick={() => {
                  setShowFavoriteDialog(false);
                  setShowShareDialog(true);
                }}
                className="h-12 border-white/15 bg-[#111] text-xs font-bold uppercase tracking-wide text-white hover:border-orange-400/50 hover:bg-[#181818] hover:text-white disabled:opacity-40"
                data-testid="button-share-workout"
              >
                <Share2 className="mr-2 h-4 w-4 text-orange-400" />
                Share workout
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Workout Dialog */}
      <WorkoutShareDialog
        open={showShareDialog}
        overlayAbove={isHistoryOpen}
        onOpenChange={(open) => {
          setShowShareDialog(open);
          if (!open) setShareSessionId(null);
        }}
        workoutSessionId={shareSessionId}
        defaultTab={shareSessionId ? "workout" : "week"}
      />

      {/* Save Workout Dialog (after completing multi-drill workout) */}
      <Dialog open={isSaveWorkoutOpen && !showCreateWorkoutMode && !workoutInProgress} onOpenChange={(open) => {
        if (!open) {
          setIsSaveWorkoutOpen(false);
          setWorkoutEntries([]);
          setSelectedDrillIds(new Set());
          setActiveView("library");
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as Favorite Workout</DialogTitle>
            <DialogDescription>Name this workout to save it as a favorite</DialogDescription>
          </DialogHeader>
          <Form {...saveWorkoutForm}>
            <form onSubmit={saveWorkoutForm.handleSubmit(d => {
              const drillIds = workoutEntries.map(e => e.drillId);
              saveWorkoutMutation.mutate({ ...d, drillIds, asFavorite: true });
              setWorkoutEntries([]);
              setSelectedDrillIds(new Set());
              setActiveView("library");
            })} className="space-y-4">
              <FormField control={saveWorkoutForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Workout Name</FormLabel>
                  <FormControl><Input placeholder="e.g., Morning Ball Handling" {...field} data-testid="input-fav-workout-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={saveWorkoutForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl><Textarea placeholder="Describe this workout..." {...field} value={field.value ?? ''} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              {savedWorkoutLimitReached && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-500/20 bg-orange-500/[0.06] p-3">
                  <p className="text-xs text-muted-foreground">Free accounts can save up to 3 workouts.</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => openProOffer("unlimited saved workouts")}>
                    Upgrade to Pro
                  </Button>
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => {
                  setIsSaveWorkoutOpen(false);
                  setWorkoutEntries([]);
                  setSelectedDrillIds(new Set());
                  setActiveView("library");
                }}>Skip</Button>
                <Button type="submit" disabled={saveWorkoutMutation.isPending || savedWorkoutLimitReached} data-testid="button-confirm-fav-workout">
                  {saveWorkoutMutation.isPending ? "Saving..." : "Save Favorite Workout"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Active Workout View — full screen takeover */}
      {activeView === "workout" && workoutInProgress && (
        <QuickCompleteWorkout
          workoutName={activeWorkoutName}
          drills={quickCompleteDrills}
          elapsed={workoutElapsed}
          saving={isSavingWorkout}
          mode={workoutMode}
          isDayTwo={isDayTwoWorkout}
          onPause={pauseWorkout}
          onToggle={(drillId) => {
            setQuickCompletedDrillIds((current) => {
              const next = new Set(current);
              if (next.has(drillId)) next.delete(drillId);
              else next.add(drillId);
              return next;
            });
          }}
          onShowInfo={(drillId) => {
            const drill = quickWorkoutEntries.find((entry) => entry.drillId === drillId)?.drill;
            if (drill) setDrillInfoOpen(drill);
          }}
          onQuickComplete={() => setWorkoutMode("complete")}
          onTrackStats={() => setWorkoutMode("track")}
          onSave={saveWorkout}
          canSave={workoutMode === "track" ? workoutEntries.length > 0 : quickCompletedDrillIds.size > 0}
          renderTrackControls={renderTrackControls}
        />
      )}
      {false && activeView === "workout" && workoutInProgress && isTrackingWorkoutMode(workoutMode) && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#f5f4f0] text-[#181818]" data-testid="workout-fullscreen" data-workout-mode="track">
          <div className="pointer-events-none fixed inset-0 opacity-[0.16]" aria-hidden="true">
            <svg className="h-full w-full" viewBox="0 0 560 1100" preserveAspectRatio="none">
              <g fill="none" stroke="#aaa69f" strokeWidth="2">
                <circle cx="280" cy="560" r="238" />
                <path d="M42 560H518M280 322V798M68 365C175 451 175 669 68 755M492 365C385 451 385 669 492 755" />
                <path d="M-70 170C135 110 425 112 630 170M-85 930C115 990 445 990 645 930" />
              </g>
            </svg>
          </div>
          <div className="relative mx-auto max-w-4xl space-y-4 px-4 pb-28 pt-4 sm:px-7 sm:pb-32 sm:pt-7">
        <Card className="space-y-4 border-0 bg-transparent shadow-none">
          <CardHeader className="space-y-4 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-[0_12px_34px_rgba(0,0,0,.07)] sm:p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-orange-600">Workout in progress</p>
                  <CardTitle className="mt-1 flex items-center gap-2 font-heading text-3xl font-black uppercase leading-none text-zinc-950 sm:text-5xl">
                    {activeWorkoutName}
                  </CardTitle>
                  <CardDescription className="mt-3 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                    <Timer className="h-4 w-4 text-orange-600" />
                    <span data-testid="workout-elapsed-timer">{workoutElapsed}</span>
                    <span className="text-zinc-300">·</span>
                    <span>{sessionDrillCount} drills</span>
                  </CardDescription>
                </div>
                <Button type="button" variant="outline" onClick={cancelWorkout} className="h-10 shrink-0 gap-1.5 border-black/10 bg-white px-3 text-xs font-bold uppercase tracking-wide text-zinc-600 hover:border-black/25 hover:bg-zinc-50 hover:text-black" data-testid="button-cancel-workout">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Exit</span>
                </Button>
              </div>
                <div className="flex w-full items-center rounded-xl border border-black/10 bg-zinc-100 p-1" aria-label="Workout logging mode">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className={`flex-1 ${workoutMode === "complete" ? "bg-white text-black shadow-sm hover:bg-zinc-200 hover:text-black" : "text-zinc-500 hover:bg-white hover:text-black"}`}
                    onClick={() => setWorkoutMode("complete")}
                    aria-pressed={workoutMode === "complete"}
                    data-testid="button-mode-quick-complete"
                  >
                    <Check className="mr-1.5 h-4 w-4" />
                    Quick Complete
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className={`flex-1 ${workoutMode === "track" ? "bg-zinc-950 text-white shadow-sm hover:bg-zinc-800" : "text-zinc-500 hover:bg-white hover:text-black"}`}
                    onClick={() => setWorkoutMode("track")}
                    aria-pressed={workoutMode === "track"}
                    data-testid="button-mode-track-stats"
                  >
                    <Target className="mr-1.5 h-4 w-4" />
                    Track Stats
                  </Button>
                </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-black/10 pt-3">
                {workoutEntries.length >= 2 && savedWorkoutLimitReached && (
                  <Button
                    variant="outline"
                    onClick={() => openProOffer("PLAYR1 Pro training features")}
                    className="gap-2"
                    data-testid="button-upgrade-save-workout"
                  >
                    <Bookmark className="w-4 h-4" />
                    Upgrade to save
                  </Button>
                )}
                {workoutEntries.length >= 2 && !savedWorkoutLimitReached && (
                  <Dialog open={isSaveWorkoutOpen} onOpenChange={setIsSaveWorkoutOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="gap-2" data-testid="button-save-as-workout">
                        <Bookmark className="w-4 h-4" />
                        Save as Workout
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Save Workout Template</DialogTitle>
                        <DialogDescription>
                          Save this combination of drills for quick access later
                        </DialogDescription>
                      </DialogHeader>
                      <Form {...saveWorkoutForm}>
                        <form onSubmit={saveWorkoutForm.handleSubmit(d => saveWorkoutMutation.mutate(d))} className="space-y-4">
                          <FormField
                            control={saveWorkoutForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Workout Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g., Morning Ball Handling" {...field} data-testid="input-workout-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={saveWorkoutForm.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description (Optional)</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Describe this workout..." {...field} value={field.value ?? ''} data-testid="input-workout-description" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={saveWorkoutForm.control}
                            name="category"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Category (Optional)</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-workout-category">
                                      <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    {DRILL_CATEGORIES.map(cat => (
                                      <SelectItem key={cat} value={cat}>
                                        {formatCategory(cat)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsSaveWorkoutOpen(false)}>
                              Cancel
                            </Button>
                            <Button type="submit" disabled={saveWorkoutMutation.isPending || savedWorkoutLimitReached} data-testid="button-confirm-save-workout">
                              {saveWorkoutMutation.isPending ? "Saving..." : "Save Workout"}
                            </Button>
                          </DialogFooter>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {workoutMode === "complete" ? (
              <div className="space-y-4" data-testid="quick-complete-checklist">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-black">
                      <Check className="h-5 w-5" strokeWidth={3} />
                    </div>
                    <div>
                       <h3 className="font-heading text-base uppercase tracking-wide text-white">Check off what you finish</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        No numbers are required. Checked drills will be saved to History and count toward your training activity.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {quickWorkoutEntries.map((entry) => {
                    const entryKey = getWorkoutEntryKey(entry);
                    const completed = quickCompletedDrillIds.has(entryKey);
                    return (
                      <button
                        key={entryKey}
                        type="button"
                        onClick={() => {
                          setQuickCompletedDrillIds((current) => {
                            const next = new Set(current);
                            if (next.has(entryKey)) next.delete(entryKey);
                            else next.add(entryKey);
                            return next;
                          });
                        }}
                        className={`flex min-h-20 w-full items-center gap-4 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                          completed
                            ? "border-emerald-500/70 bg-emerald-500/10"
                            : "border-zinc-700 bg-zinc-950 hover:border-zinc-500"
                        }`}
                        aria-pressed={completed}
                        data-testid={`quick-complete-drill-${entryKey}`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                          completed
                            ? "border-emerald-400 bg-emerald-500 text-black"
                            : "border-zinc-500 bg-black text-transparent"
                        }`}>
                          <Check className="h-5 w-5" strokeWidth={3} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block font-heading text-sm uppercase tracking-wide ${completed ? "text-emerald-300" : "text-white"}`}>
                            {entry.courseVariationLabel ? `${entry.drill.title} · ${entry.courseVariationLabel}` : entry.drill.title}
                          </span>
                          <span className="mt-1 block text-xs capitalize text-zinc-400">
                            {entry.courseCustomType === "check"
                              ? "Workout checklist"
                              : entry.courseCustomType === "custom-shooting"
                                ? "Log your shots"
                                : `${formatCategory(entry.drill.category)} · ${entry.drill.difficulty}`}
                          </span>
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          {completed ? "Done" : "Tap to finish"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
            <div className="space-y-6">
              {/* Group entries by drill for table display */}
              {(() => {
                const drillGroups = new Map<string, { drill: Drill; entries: Array<{ entry: WorkoutDrillEntry; index: number }> }>();
                workoutEntries.forEach((entry, index) => {
                  const groupKey = getWorkoutEntryKey(entry);
                  if (!drillGroups.has(groupKey)) {
                    drillGroups.set(groupKey, { drill: entry.drill, entries: [] });
                  }
                  drillGroups.get(groupKey)!.entries.push({ entry, index });
                });
                
                return Array.from(drillGroups.entries()).map(([groupKey, group], drillIdx) => {
                  const firstEntry = group.entries[0].entry;
                  const metricColumns = firstEntry.drillMetrics
                    .filter(dm => (dm.template.type as string) !== 'calculated' && ((dm.template.type as string) !== 'timer' || dm.isRequired))
                    .sort((a, b) => {
                      const isAttemptA = a.template.name.toLowerCase().includes('attempt') || a.template.label.toLowerCase().includes('attempt');
                      const isAttemptB = b.template.name.toLowerCase().includes('attempt') || b.template.label.toLowerCase().includes('attempt');
                      return Number(isAttemptA) - Number(isAttemptB);
                    });
                  const isShootingDrill = group.drill.trackShots && firstEntry.courseCustomType !== "custom-shooting";

                  // Compute "started at / ended at" relative to workout timer.
                  // Only show these when drills were added at meaningfully different times
                  // (i.e. mid-workout adds > 60 s apart from each other).  When all drills
                  // were pre-selected they share the same stamp, so we skip the display.
                  const estMinutes = firstEntry.duration || (group.drill.duration ? Math.round(group.drill.duration / 60) : null);
                  
                  const drillArt = isDayTwoWorkout ? dayTwoWorkoutArt[drillIdx] : isDayThreeWorkout ? volumeWorkoutArt[drillIdx] : undefined;
                  return (
                    <article key={groupKey} className="overflow-hidden rounded-2xl border border-black/10 bg-white/95 shadow-[0_8px_24px_rgba(0,0,0,.05)]" data-testid={`drill-table-${groupKey}`}>
                      <div className="space-y-4 border-b border-black/10 p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                            {drillArt ? (
                              <span className="flex h-[76px] w-[88px] shrink-0 items-center justify-center overflow-hidden sm:h-[92px] sm:w-[112px]">
                                <img src={drillArt} alt="" className="max-h-full max-w-full object-contain mix-blend-multiply" />
                              </span>
                            ) : (
                              <span className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-xl bg-[#f3f1ed] font-heading text-2xl font-black text-orange-600 sm:h-[76px] sm:w-[76px] sm:text-3xl">
                                {String(drillIdx + 1).padStart(2, "0")}
                              </span>
                            )}
                            <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-orange-700">
                                Drill {String(drillIdx + 1).padStart(2, '0')}
                              </span>
                              <Badge variant="outline" className="border-black/10 bg-zinc-50 text-zinc-600">
                                {formatCategory(group.drill.category)}
                              </Badge>
                              <span className="text-xs text-zinc-500">
                                {group.entries.length} round{group.entries.length !== 1 ? 's' : ''}
                                {estMinutes ? ` · ~${estMinutes} min` : ''}
                                {firstEntry.plannedSets ? ` · ${firstEntry.plannedSets} sets` : ''}
                                {firstEntry.plannedReps ? ` · ${firstEntry.plannedReps} reps` : ''}
                              </span>
                            </div>
                            <h2 className="font-heading text-lg font-black uppercase leading-tight text-zinc-950 sm:text-2xl">{group.drill.title}</h2>
                            {firstEntry.courseVariationLabel && <p className="text-xs font-bold uppercase tracking-wide text-orange-700">{firstEntry.courseVariationLabel}</p>}
                            {firstEntry.courseCustomType === "check" && firstEntry.coachingNotes && <p className="text-sm text-zinc-600">{firstEntry.coachingNotes}</p>}
                            {firstEntry.courseCustomType === "custom-shooting" && <p className="text-sm text-zinc-600">Log any shots you complete. There is no preset target.</p>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {firstEntry.courseCustomType !== "check" && firstEntry.courseCustomType !== "custom-shooting" && <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-10 w-10 border-black/10 bg-white text-zinc-600 hover:bg-orange-50 hover:text-orange-700"
                              onClick={() => setDrillInfoOpen(group.drill)}
                              data-testid={`button-drill-info-${groupKey}`}
                              title="View drill details"
                              aria-label={`View details for ${group.drill.title}`}
                            >
                              <Info className="h-4 w-4" />
                            </Button>}
                            {firstEntry.courseCustomType === "check" ? (
                              <Button
                                type="button"
                                variant={quickCompletedDrillIds.has(groupKey) ? "default" : "outline"}
                                onClick={() => setQuickCompletedDrillIds((current) => {
                                  const next = new Set(current);
                                  if (next.has(groupKey)) next.delete(groupKey);
                                  else next.add(groupKey);
                                  return next;
                                })}
                                className="h-10 gap-2 border-emerald-300 px-3 text-emerald-800"
                                aria-pressed={quickCompletedDrillIds.has(groupKey)}
                                data-testid={`button-course-check-${groupKey}`}
                              >
                                <Check className="h-4 w-4" />
                                {quickCompletedDrillIds.has(groupKey) ? "Done" : "Mark done"}
                              </Button>
                            ) : firstEntry.courseCustomType !== "custom-shooting" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => addRound(group.entries[group.entries.length - 1].index)}
                              className="h-10 gap-1.5 border-orange-200 bg-orange-50 px-3 text-orange-700 hover:bg-orange-100"
                              data-testid={`button-add-round-${groupKey}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add round
                            </Button>
                            ) : null}
                          </div>
                        </div>

                      </div>

                      {firstEntry.courseCustomType === "check" ? null : <div className="space-y-2 p-2 sm:p-3">
                        {group.entries.map(({ entry, index }, roundIdx) => (
                          <section
                            key={index}
                            className="grid items-end gap-1.5 rounded-xl border border-black/[0.08] bg-[#f7f6f3] px-2 py-2 sm:gap-2 sm:px-3"
                            style={{
                              gridTemplateColumns: `34px ${isShootingDrill ? "minmax(88px,1.25fr)" : ""} repeat(${metricColumns.length + (entry.courseCustomType === "custom-shooting" ? 2 : 0)}, minmax(52px,.75fr)) 26px`,
                            }}
                            data-testid={`workout-row-${index}`}
                            aria-label={`Round ${roundIdx + 1} of ${group.drill.title}`}
                          >
                            <span className="flex h-9 items-center justify-center rounded-lg bg-white font-mono text-[8px] font-bold leading-tight text-zinc-600">
                              {entry.courseVariationLabel?.split(" · ")[0] || String(roundIdx + 1).padStart(2, "0")}
                            </span>
                            {isShootingDrill && (
                              <div className="min-w-0">
                                <label className="mb-1 block truncate text-[8px] font-bold uppercase tracking-wider text-zinc-500" htmlFor={`select-location-${index}`}>Shot spot</label>
                                <Select value={entry.shotLocation || ""} onValueChange={(value) => updateEntry(index, "shotLocation", value)}>
                                  <SelectTrigger id={`select-location-${index}`} className="h-9 min-w-0 border-black/10 bg-white px-2 text-[10px]" data-testid={`select-location-${index}`}>
                                    <SelectValue placeholder="Choose spot" />
                                  </SelectTrigger>
                                  <SelectContent position="popper" sideOffset={4} className="max-h-[50vh] overflow-y-auto border-black/10 bg-white text-zinc-900">
                                    {(shotLocationOptions || []).map((location) => (
                                      <SelectItem key={location.slug} value={location.slug}>
                                        <span className="flex items-center gap-2">{location.label}<Badge variant="outline" className="px-1 py-0 text-[9px]">{location.classification === "free-throw" ? "FT" : location.classification === "2-pointer" ? "2PT" : "3PT"}</Badge></span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            )}
                            {metricColumns.map((metric) => (
                              <div key={metric.metricTemplateId} className="min-w-0">
                                <label className="mb-1 block truncate text-[8px] font-bold uppercase tracking-wider text-zinc-500" htmlFor={`metric-${index}-${metric.metricTemplateId}`}>
                                  {metric.template.label.replace(/^Shots?\s*/i, "")}
                                </label>
                                {(metric.template.type as string) === "timer" ? (
                                  <DrillTimer value={entry.metrics[metric.metricTemplateId] || 0} onChange={(seconds) => updateMetricValue(index, metric.metricTemplateId, seconds)} data-testid={`timer-metric-${index}-${metric.metricTemplateId}`} />
                                ) : (
                                  <Input
                                    id={`metric-${index}-${metric.metricTemplateId}`}
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    aria-label={`${metric.template.label} for round ${roundIdx + 1}`}
                                    value={entry.metrics[metric.metricTemplateId] || ""}
                                    onChange={(event) => updateMetricValue(index, metric.metricTemplateId, parseFloat(event.target.value) || 0)}
                                    className="h-9 border-black/10 bg-white px-1 text-center font-mono text-sm font-bold tabular-nums text-zinc-950"
                                    placeholder="0"
                                    data-testid={`input-metric-${index}-${metric.metricTemplateId}`}
                                  />
                                )}
                              </div>
                            ))}
                            {entry.courseCustomType === "custom-shooting" && (
                              <>
                                <div className="min-w-0">
                                  <label className="mb-1 block truncate text-[8px] font-bold uppercase tracking-wider text-zinc-500" htmlFor={`custom-made-${index}`}>Made</label>
                                  <Input
                                    id={`custom-made-${index}`}
                                    type="text"
                                    inputMode="numeric"
                                    placeholder="0"
                                    aria-label="Custom drill shots made"
                                    value={entry.shotsMade ?? ""}
                                    onFocus={(event) => event.currentTarget.select()}
                                    onChange={(event) => {
                                      setTrackedEntryIndexes((current) => new Set(current).add(index));
                                      updateEntry(index, "shotsMade", Number(event.target.value.replace(/\D/g, "")) || 0);
                                    }}
                                    className="h-9 border-black/10 bg-white px-1 text-center font-mono text-sm font-bold tabular-nums text-zinc-950"
                                    data-testid={`input-custom-made-${index}`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <label className="mb-1 block truncate text-[8px] font-bold uppercase tracking-wider text-zinc-500" htmlFor={`custom-attempts-${index}`}>Attempts</label>
                                  <Input
                                    id={`custom-attempts-${index}`}
                                    type="text"
                                    inputMode="numeric"
                                    placeholder="0"
                                    aria-label="Custom drill shots attempted"
                                    value={entry.shotsAttempted ?? ""}
                                    onFocus={(event) => event.currentTarget.select()}
                                    onChange={(event) => {
                                      setTrackedEntryIndexes((current) => new Set(current).add(index));
                                      updateEntry(index, "shotsAttempted", Number(event.target.value.replace(/\D/g, "")) || 0);
                                    }}
                                    className="h-9 border-black/10 bg-white px-1 text-center font-mono text-sm font-bold tabular-nums text-zinc-950"
                                    data-testid={`input-custom-attempts-${index}`}
                                  />
                                </div>
                              </>
                            )}
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-6 text-zinc-400 hover:bg-red-50 hover:text-red-600" onClick={() => removeFromWorkout(index)} aria-label={`Remove round ${roundIdx + 1} of ${group.drill.title}`} data-testid={`button-remove-${index}`}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </section>
                        ))}
                      </div>}
                    </article>
                  );
                });
              })()}
              
              {/* Add Drill Button */}
              <Button 
                variant="outline" 
                className="w-full gap-2 border-dashed border-black/20 bg-white text-zinc-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                onClick={() => setIsAddDrillToWorkoutOpen(true)}
                data-testid="button-add-drill-to-workout"
              >
                <Plus className="w-4 h-4" />
                Add Drill to Workout
              </Button>
              
              {/* Add Drill Dialog */}
              <Dialog open={isAddDrillToWorkoutOpen} onOpenChange={(open) => { setIsAddDrillToWorkoutOpen(open); if (!open) setAddWorkoutDrillSearch(""); }}>
                <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
                  <DialogHeader>
                    <DialogTitle>Add Drill to Workout</DialogTitle>
                    <DialogDescription>Select a drill to add to your active workout</DialogDescription>
                  </DialogHeader>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search drills..."
                      value={addWorkoutDrillSearch}
                      onChange={(e) => setAddWorkoutDrillSearch(e.currentTarget.value)}
                      autoComplete="off"
                      className="pl-9"
                      data-testid="input-add-drill-search"
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                    {(() => {
                      const searchLower = addWorkoutDrillSearch.toLowerCase().trim();
                      const filtered = searchLower
                        ? (allDrills || []).filter(d =>
                            d.title.toLowerCase().includes(searchLower) ||
                            d.category.toLowerCase().includes(searchLower) ||
                            d.difficulty.toLowerCase().includes(searchLower) ||
                            (d.description && d.description.toLowerCase().includes(searchLower))
                          )
                        : (allDrills || []);

                      if (filtered.length === 0) {
                        return (
                          <div className="text-center py-8">
                            <Search className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                            <p className="text-sm text-muted-foreground">
                              {searchLower ? "No drills match your search" : "No drills available"}
                            </p>
                          </div>
                        );
                      }

                      return filtered.map(drill => (
                        <div
                          key={drill.id}
                          className="flex items-center justify-between p-3 rounded-md border hover-elevate cursor-pointer"
                          onClick={() => { addDrillToWorkout(drill.id); setAddWorkoutDrillSearch(""); }}
                          data-testid={`add-drill-option-${drill.id}`}
                        >
                          <div>
                            <h4 className="font-medium text-sm uppercase">{drill.title}</h4>
                            <p className="text-xs text-muted-foreground">
                              {formatCategory(drill.category)} - {drill.difficulty}{drill.category === "ball-handling" ? " · ~1 min" : ""}
                            </p>
                          </div>
                          <Plus className="w-4 h-4 text-muted-foreground" />
                        </div>
                      ));
                    })()}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            )}
          </CardContent>
        </Card>
          <div className="fixed inset-x-0 bottom-0 z-[45] border-t border-black/10 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,.08)] backdrop-blur-md sm:px-7">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-heading text-lg font-black uppercase leading-none text-zinc-950">{sessionDrillCount} drill{sessionDrillCount === 1 ? "" : "s"} · {workoutElapsed}</p>
                <p className="mt-1 truncate text-[11px] text-zinc-500">Your stats and session time will be saved to Training History.</p>
              </div>
              <Button
                onClick={saveWorkout}
                className="min-h-12 shrink-0 gap-2 bg-orange-500 px-5 font-mono text-[10px] font-extrabold uppercase tracking-[.12em] text-black shadow-[0_3px_0_#a93c0d] transition hover:bg-orange-400 disabled:opacity-45 sm:px-7 sm:text-xs"
                disabled={isSavingWorkout}
                data-testid="button-finish-workout"
              >
                {isSavingWorkout ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isSavingWorkout ? "Saving…" : "Save Workout"}
              </Button>
            </div>
          </div>
          </div>
        </div>
      )}

      {drillInfoOpen && (
        <DrillDetailScreen drill={drillInfoOpen} onClose={() => setDrillInfoOpen(null)} />
      )}

      <Dialog
        open={isMyChallengesOpen}
        onOpenChange={(open) => {
          setIsMyChallengesOpen(open);
          if (!open && new URLSearchParams(searchParams).get("myChallenges") === "1") {
            setLocation("/log", { replace: true });
          }
        }}
      >
        <DialogContent className="max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto border-zinc-800 bg-[#080808] p-4 text-zinc-100 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading uppercase tracking-wide">My Challenges</DialogTitle>
            <DialogDescription>Track progress on your active challenges.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3" data-testid="my-challenges-dialog">
            {(activeChallenges ?? []).filter((challenge) => !challenge.isCompleted).length > 0 ? (
              (activeChallenges ?? []).filter((challenge) => !challenge.isCompleted).map((challenge) => {
                const progressPercent = Math.min(
                  100,
                  Math.round(((challenge.currentValue || 0) / (challenge.challenge.targetValue || 1)) * 100),
                );
                const updateChallengeProgress = (input: HTMLInputElement) => {
                  const currentValue = Number.parseInt(input.value, 10);
                  if (!Number.isFinite(currentValue) || currentValue < 0) return;
                  apiRequest("PUT", `/api/challenges/${challenge.id}/progress`, { currentValue })
                    .then(() => {
                      queryClient.invalidateQueries({ queryKey: ["/api/challenges/my-challenges"] });
                      input.value = "";
                      toast({ title: "Progress updated" });
                    });
                };

                return (
                  <Card key={challenge.id} className="overflow-hidden border-zinc-800 bg-zinc-950 shadow-none" data-testid={`challenge-item-${challenge.id}`}>
                    <CardContent className="space-y-3 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-zinc-100">{challenge.challenge.name}</p>
                            <Badge className="border-orange-500/30 bg-orange-500/20 text-xs text-orange-400">Active</Badge>
                          </div>
                          {challenge.challenge.description && (
                            <p className="mt-1 text-xs text-zinc-500">{challenge.challenge.description}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant="outline" className="border-zinc-700/80 text-[10px] text-zinc-400">{challenge.challenge.category}</Badge>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${challenge.challenge.name}`}
                            className="h-8 w-8"
                            onClick={() => deleteChallengeMutation.mutate(challenge.challengeId)}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{challenge.currentValue || 0} / {challenge.challenge.targetValue} {challenge.challenge.metric}</span>
                          <span>{progressPercent}%</span>
                        </div>
                        <Progress value={progressPercent} />
                      </div>
                      <form
                        className="flex items-center gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const input = event.currentTarget.elements.namedItem("progress") as HTMLInputElement | null;
                          if (input) updateChallengeProgress(input);
                        }}
                      >
                        <Input
                          name="progress"
                          type="number"
                          min={0}
                          placeholder="Update progress"
                          className="h-9 max-w-40 border-zinc-700/70 bg-zinc-950/60 text-xs"
                          data-testid={`input-challenge-progress-${challenge.id}`}
                        />
                        <Button type="submit" size="sm" variant="outline" className="h-9 text-xs" data-testid={`button-update-challenge-${challenge.id}`}>
                          Set
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <p className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 text-center text-sm text-zinc-500">
                No active challenges.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* History View */}
      <Dialog
        open={isHistoryOpen}
        onOpenChange={(open) => {
          setIsHistoryOpen(open);
          if (!open && new URLSearchParams(searchParams).get("tab") === "history") {
            setLocation("/log", { replace: true });
          }
        }}
      >
        <DialogContent
          className="fixed left-2 right-2 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-[100] flex h-auto max-h-none w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl border border-zinc-800 bg-black p-0 text-zinc-100 shadow-[0_18px_55px_rgba(0,0,0,0.65)] sm:left-1/2 sm:right-auto sm:top-1/2 sm:bottom-auto sm:h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:max-w-4xl sm:translate-x-[-50%] sm:translate-y-[-50%]"
          closeButtonClassName="right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/90 text-white opacity-100 shadow-lg hover:bg-zinc-800 focus:ring-2 focus:ring-orange-400 focus:ring-offset-2 focus:ring-offset-black"
          data-testid="training-history"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Workout history</DialogTitle>
            <DialogDescription>Browse training records by date and open workouts to review their drills and rounds.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-14 sm:px-6 sm:pb-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-heading text-sm font-black uppercase tracking-[0.14em] text-white">Training History</h2>
            <Button
              type="button"
              onClick={() => {
                setPastSessionDate(format(new Date(), "yyyy-MM-dd"));
                setPastSessionTime(format(new Date(), "HH:mm"));
                setPastSessionDuration(30);
                setIsPastSessionOpen(true);
              }}
              className="h-9 shrink-0 gap-2 rounded-full bg-[#ff7a1a] px-3 text-xs font-bold text-black hover:bg-[#ff9147]"
              data-testid="button-log-past-session"
            >
              <Plus className="h-4 w-4" />
              Log Past Session
            </Button>
          </div>
          {logsLoading ? (
            <div className="space-y-5" data-testid="training-history-loading">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="border-[#dedbd4] bg-[#fbfaf7] shadow-none">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-11 w-11 rounded-lg bg-[#e8e4dc]" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-1/3 bg-[#e8e4dc]" />
                        <Skeleton className="h-3 w-1/2 bg-[#e8e4dc]" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : logs && logs.length > 0 ? (
            <div className="space-y-5 sm:space-y-8">
              {Object.entries(groupedLogs)
                .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
                .map(([date, logGroups]) => {
                  const totalLogs = logGroups.reduce((sum, group) => (
                    sum + group.logs.filter((log) => Boolean(log.drillId)).length
                  ), 0);
                  return (
                    <div key={date} className="relative">
                      <div className="mb-2 flex items-center gap-3 sm:mb-3">
                        <div className="h-px flex-1 bg-white/20" />
                        <Calendar className="h-3.5 w-3.5 text-[#ff7a1a]" />
                        <h3 className="font-heading text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                          {format(new Date(date), 'EEEE, MMMM d, yyyy')}
                        </h3>
                        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wide text-zinc-300">
                          {totalLogs} drill{totalLogs > 1 ? 's' : ''}
                        </span>
                        <div className="h-px flex-1 bg-white/20" />
                      </div>
                      <div className="space-y-2 sm:space-y-3">
                        {logGroups.map((group) => (
                          group.sessionId ? (() => {
                            let sessionTotalAttempts = 0;
                            let sessionTotalMade = 0;
                            group.logs.forEach(log => {
                              const stats = getMetricStats(log, log.drillId ?? "");
                              if (stats) {
                                sessionTotalAttempts += stats.attempts;
                                sessionTotalMade += stats.made;
                              }
                            });
                            const sessionPercentage = sessionTotalAttempts > 0 
                              ? Math.round((sessionTotalMade / sessionTotalAttempts) * 100) 
                              : null;
                            
                            const sessionShotData = aggregateShotData(group.logs);
                            const uniqueDrillCount = groupSessionLogsByDrill(group.logs).length;
                            const totalRounds = group.logs.filter((log) => Boolean(log.drillId)).length;
                            const sessionDuration = formatDuration(group.logs.reduce((sum, log) => sum + log.duration, 0));
                            const sessionDate = group.logs[0]?.completedAt
                              ? new Date(group.logs[0].completedAt)
                              : new Date(date);
                            
                            return (
                              <Card
                                key={group.sessionId}
                                className="cursor-pointer border-black/10 bg-white text-zinc-900 shadow-[0_8px_24px_rgba(0,0,0,.22)] transition-colors hover:border-orange-500/50"
                                data-testid={`card-session-${group.sessionId}`}
                                onClick={() => setHistorySessionId(group.sessionId)}
                              >
                                <CardHeader className="p-2.5 sm:p-4">
                                  <div className="flex items-start gap-2">
                                    <div className="min-w-0 flex-1 space-y-2">
                                      <button
                                        type="button"
                                        className="flex w-full items-center gap-2 rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setHistorySessionId(group.sessionId);
                                        }}
                                        data-testid={`trigger-session-${group.sessionId}`}
                                      >
                                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#111111] text-white shadow-sm" aria-label={`Workout day ${format(sessionDate, "d")}`}>
                                          <span className="font-heading text-lg font-black">{format(sessionDate, "d")}</span>
                                        </span>
                                        <span className="font-heading text-xs font-bold uppercase tracking-[0.12em] text-zinc-900">
                                          Workout Session
                                        </span>
                                        <span className="min-w-0 truncate text-[11px] font-semibold text-zinc-500">
                                          {uniqueDrillCount > 0
                                            ? `${uniqueDrillCount} drill${uniqueDrillCount > 1 ? "s" : ""} · ${totalRounds} round${totalRounds > 1 ? "s" : ""}`
                                            : "Duration recorded"}
                                        </span>
                                      </button>
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-11 text-xs text-zinc-500">
                                        {sessionPercentage !== null && (
                                          <button
                                            type="button"
                                            className="rounded-sm font-bold tabular-nums text-zinc-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              setHistorySessionId(group.sessionId);
                                            }}
                                          >
                                            {sessionTotalMade}/{sessionTotalAttempts} shots
                                          </button>
                                        )}
                                        {sessionShotData.length > 0 ? (
                                          <span className="shrink-0" onClick={(event) => event.stopPropagation()}>
                                            <ShotChartButton
                                              shotData={sessionShotData}
                                              title="Workout Shot Chart"
                                              testId={`button-shot-chart-workout-${group.sessionId}`}
                                              tone="minimal"
                                            />
                                          </span>
                                        ) : sessionPercentage !== null ? (
                                          <span className={`font-bold tabular-nums ${historyPercentageTextClass(sessionPercentage)}`}>
                                            {sessionPercentage}%
                                          </span>
                                        ) : null}
                                        {sessionPercentage !== null && <span aria-hidden="true">·</span>}
                                        <button
                                          type="button"
                                          className="rounded-sm text-zinc-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            setHistorySessionId(group.sessionId);
                                          }}
                                        >
                                          {sessionDuration}
                                        </button>
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-zinc-500 hover:bg-orange-50 hover:text-orange-600"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setShareSessionId(group.sessionId);
                                          setShowShareDialog(true);
                                        }}
                                        title="Share workout"
                                        aria-label="Share workout"
                                        data-testid={`button-share-session-${group.sessionId}`}
                                      >
                                        <Share2 className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-[#716c63] hover:bg-red-50 hover:text-red-700"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          if (confirm("Delete this entire workout session and all its rounds?")) {
                                            deleteSessionMutation.mutate(group.logs.map((log) => log.id));
                                          }
                                        }}
                                        disabled={deleteSessionMutation.isPending}
                                        aria-label="Delete workout session"
                                        data-testid={`button-delete-session-${group.sessionId}`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                </CardHeader>
                              </Card>
                            );
                          })() : (
                            group.logs.map((log) => {
                              const stats = getMetricStats(log, log.drillId ?? "");
                              return (
                              <Card 
                                key={log.id} 
                                className="cursor-pointer border-black/10 bg-white text-zinc-900 shadow-[0_8px_24px_rgba(0,0,0,.22)] transition-colors hover:border-orange-500/50"
                                data-testid={`card-log-${log.id}`}
                                onClick={() => openViewLog(log.id)}
                              >
                                <CardContent className="p-3 sm:p-4">
                                  <div className="flex items-center gap-2 sm:gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111111] text-white shadow-sm sm:h-10 sm:w-10">
                                      <Target className="h-4 w-4 sm:h-5 sm:w-5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono text-[9px] font-bold uppercase tracking-wide text-orange-600">
                                          {formatCategory(getDrillCategory(log.drillId ?? ""))}
                                        </span>
                                      </div>
                                      <h4 className="truncate text-sm font-semibold text-zinc-900" data-testid={`text-log-drill-${log.id}`}>
                                        {getDrillTitle(log.drillId ?? "")}
                                      </h4>
                                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 sm:gap-2">
                                        <span className="flex items-center gap-1">
                                          <Clock className="w-3 h-3" />
                                          {formatDuration(log.duration)}
                                        </span>
                                        {stats && (
                                          <>
                                            <span className="font-medium tabular-nums text-[#25231f]">{stats.made}/{stats.attempts} shots</span>
                                            <span className={`text-xs font-bold tabular-nums ${historyPercentageTextClass(stats.percentage)}`} data-testid={`text-percentage-${log.id}`}>
                                              {stats.percentage}%
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-zinc-500 hover:bg-orange-50 hover:text-orange-600"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setShareSessionId(group.sessionId || log.id);
                                          setShowShareDialog(true);
                                        }}
                                        title="Share workout story"
                                        data-testid={`button-share-log-${log.id}`}
                                      >
                                        <Share2 className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-zinc-500 hover:bg-orange-50 hover:text-orange-600"
                                        onClick={(e) => { e.stopPropagation(); openEditLog(log); }}
                                        data-testid={`button-edit-log-${log.id}`}
                                      >
                                        <Pencil className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-[#716c63] hover:bg-red-50 hover:text-red-700"
                                        onClick={(e) => { e.stopPropagation(); if (confirm('Delete this training log?')) deleteLogMutation.mutate(log.id); }}
                                        data-testid={`button-delete-log-${log.id}`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                  {log.notes && (
                                    <p className="mt-3 line-clamp-2 border-t border-black/10 pt-3 text-sm text-zinc-500">
                                      {log.notes}
                                    </p>
                                  )}
                                </CardContent>
                              </Card>
                            );})
                          )
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="rounded-xl border border-black/10 bg-white p-5 text-center text-sm text-zinc-500">
              No workout history yet.
            </p>
          )}
          </div>
          <Dialog
            open={historySessionId !== null}
            onOpenChange={(open) => {
              if (!open) setHistorySessionId(null);
            }}
          >
            <DialogContent
              overlayClassName="z-[110] bg-black/65"
              className="z-[120] flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl border border-black/10 bg-white p-0 text-zinc-900 shadow-[0_24px_70px_rgba(0,0,0,.55)]"
              data-testid="dialog-workout-session-details"
            >
              <DialogHeader className="shrink-0 border-b border-black/10 bg-zinc-50 px-4 py-4 pr-12 text-left sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111111] font-heading text-xl font-black leading-none text-white shadow-sm" aria-label={historySessionDetails[0]?.completedAt ? `Workout day ${format(new Date(historySessionDetails[0].completedAt), "d")}` : "Workout date"}>
                    <span>
                      {historySessionDetails[0]?.completedAt ? format(new Date(historySessionDetails[0].completedAt), "d") : "—"}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <DialogTitle className="font-heading text-lg font-black uppercase tracking-wide">
                      Workout Session
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                      Review all drills, rounds, and shooting results from this workout.
                    </DialogDescription>
                    <p className="mt-1 text-xs font-medium text-zinc-500">
                      {historySessionDetails[0]?.completedAt
                        ? format(new Date(historySessionDetails[0].completedAt), "EEEE, MMMM d, yyyy")
                        : "Workout details"}
                    </p>
                  </div>
                </div>
              </DialogHeader>
              {historySessionDetails.length > 0 ? (
                <>
                  <div className="shrink-0 border-b border-black/10 px-4 py-3 sm:px-6">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      {historySessionTotals.attempts > 0 && (
                        <span className="font-bold tabular-nums">
                          {historySessionTotals.made}/{historySessionTotals.attempts} shots
                        </span>
                      )}
                      {historySessionShotData.length > 0 ? (
                        <ShotChartButton
                          shotData={historySessionShotData}
                          title="Workout Shot Chart"
                          testId={`button-shot-chart-workout-details-${historySessionId}`}
                          tone="minimal"
                        />
                      ) : historySessionPercentage !== null ? (
                        <span className={`font-bold tabular-nums ${historyPercentageTextClass(historySessionPercentage)}`}>
                          {historySessionPercentage}%
                        </span>
                      ) : null}
                      {historySessionTotals.attempts > 0 && <span aria-hidden="true">·</span>}
                      <span className="text-zinc-500">{historySessionDuration}</span>
                      <span aria-hidden="true" className="text-zinc-300">·</span>
                      <span className="text-zinc-500">
                        {historySessionDrillGroups.length} drill{historySessionDrillGroups.length === 1 ? "" : "s"} · {historySessionDetails.length} round{historySessionDetails.length === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                    {historySessionDrillGroups.map(([drillId, drillLogs]) => {
                      const drillStats = drillLogs.reduce((totals, log) => {
                        const stats = getMetricStats(log, log.drillId ?? "");
                        if (stats) {
                          totals.made += stats.made;
                          totals.attempts += stats.attempts;
                        }
                        return totals;
                      }, { made: 0, attempts: 0 });
                      const drillPercentage = drillStats.attempts > 0
                        ? Math.round((drillStats.made / drillStats.attempts) * 100)
                        : null;
                      const drillShotData = aggregateShotData(drillLogs);
                      const drillDuration = formatDuration(drillLogs.reduce((sum, log) => sum + log.duration, 0));

                      return (
                        <section
                          key={drillId}
                          className="rounded-xl border border-black/10 bg-zinc-50 p-3 sm:p-4"
                          data-testid={`history-session-drill-${drillId}`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#111111] text-white">
                              <Target className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-sm font-bold text-zinc-900">{getDrillTitle(drillId)}</h3>
                              <p className="mt-1 text-xs text-zinc-500">
                                {formatCategory(getDrillCategory(drillId))} · {drillLogs.length} round{drillLogs.length === 1 ? "" : "s"} · {drillDuration}
                              </p>
                              {drillStats.attempts > 0 && (
                                <p className="mt-1 text-xs text-zinc-500">
                                  <span className="font-semibold tabular-nums text-zinc-900">
                                    {drillStats.made}/{drillStats.attempts} shots
                                  </span>
                                  {drillPercentage !== null && (
                                    <span className={`ml-2 font-bold tabular-nums ${historyPercentageTextClass(drillPercentage)}`}>
                                      {drillPercentage}%
                                    </span>
                                  )}
                                </p>
                              )}
                            </div>
                            {drillShotData.length > 0 && (
                              <ShotChartButton
                                shotData={drillShotData}
                                title={`${getDrillTitle(drillId)} Shot Chart`}
                                testId={`button-shot-chart-drill-details-${drillId}`}
                                tone="minimal"
                              />
                            )}
                          </div>
                          <div className="mt-3 space-y-1 border-t border-black/10 pt-2">
                            {drillLogs.map((log, roundIndex) => {
                              const roundStats = getMetricStats(log, log.drillId ?? "");
                              return (
                                <div
                                  key={log.id}
                                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-orange-50"
                                  data-testid={`round-item-${log.id}`}
                                >
                                  <button
                                    type="button"
                                    className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-left text-xs text-zinc-500"
                                    onClick={() => openViewLog(log.id)}
                                    aria-label={`View round ${roundIndex + 1} details`}
                                  >
                                    <span className="font-semibold text-zinc-900">Round {roundIndex + 1}</span>
                                    {roundStats?.location && <span>{getLocationLabel(roundStats.location)}</span>}
                                    {roundStats && (
                                      <>
                                        <span className="font-medium tabular-nums text-zinc-900">
                                          {roundStats.made}/{roundStats.attempts} shots
                                        </span>
                                        <span className={`font-bold tabular-nums ${historyPercentageTextClass(roundStats.percentage)}`}>
                                          {roundStats.percentage}%
                                        </span>
                                      </>
                                    )}
                                    <span>{formatDuration(log.duration)}</span>
                                  </button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 shrink-0 text-zinc-500 hover:bg-orange-50 hover:text-orange-600"
                                    onClick={() => openEditLog(log)}
                                    aria-label={`Edit round ${roundIndex + 1}`}
                                    data-testid={`button-edit-round-${log.id}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 shrink-0 text-[#716c63] hover:bg-red-50 hover:text-red-700"
                                    onClick={() => {
                                      if (confirm("Delete this round?")) deleteLogMutation.mutate(log.id);
                                    }}
                                    aria-label={`Delete round ${roundIndex + 1}`}
                                    data-testid={`button-delete-round-${log.id}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                    {historySessionDrillGroups.length === 0 && (
                      <p className="rounded-xl border border-black/10 bg-zinc-50 p-4 text-sm text-zinc-500">
                        Session duration only; no drill or stat details were recorded.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="p-6 text-sm text-[#716c63]">No workout records remain.</p>
              )}
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>

      <Dialog open={isPastSessionOpen} onOpenChange={setIsPastSessionOpen}>
        <DialogContent
          overlayClassName="z-[130] bg-black/65"
          className="z-[140] max-w-md border border-black/10 bg-white text-zinc-900 shadow-[0_24px_70px_rgba(0,0,0,.55)]"
          data-testid="dialog-past-session"
        >
          <DialogHeader>
            <DialogTitle className="font-heading font-black uppercase tracking-wide">Log a Past Session</DialogTitle>
            <DialogDescription>Record when you trained and how long the session lasted.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="input-past-session-date" className="text-sm font-medium">Workout date</label>
              <Input
                id="input-past-session-date"
                type="date"
                max={format(new Date(), "yyyy-MM-dd")}
                value={pastSessionDate}
                onChange={(event) => setPastSessionDate(event.target.value)}
                data-testid="input-past-session-date"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="input-past-session-time" className="text-sm font-medium">Start time</label>
              <Input
                id="input-past-session-time"
                type="time"
                value={pastSessionTime}
                onChange={(event) => setPastSessionTime(event.target.value)}
                data-testid="input-past-session-time"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="input-past-session-duration" className="text-sm font-medium">Total duration (minutes)</label>
              <Input
                id="input-past-session-duration"
                type="number"
                min={1}
                max={300}
                step={1}
                value={pastSessionDuration}
                onChange={(event) => setPastSessionDuration(Number.parseInt(event.target.value, 10) || 0)}
                data-testid="input-past-session-duration"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsPastSessionOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={savePastSession}
              disabled={createPastSessionMutation.isPending}
              className="bg-[#ff7a1a] font-bold text-black hover:bg-[#ff9147]"
              data-testid="button-save-past-session"
            >
              {createPastSessionMutation.isPending ? "Saving…" : "Save Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View/Edit Log Dialog */}
      <Dialog open={!!viewEditLogId} onOpenChange={(open) => { if (!open) closeViewEdit(); }}>
        <DialogContent
          overlayClassName={isHistoryOpen ? "z-[130] bg-black/65" : undefined}
          className={`max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl sm:rounded-2xl ${
            isHistoryOpen
              ? "z-[140] border-[#e5e7eb] bg-white p-5 text-[#25231f] shadow-[0_24px_80px_rgba(0,0,0,.55)]"
              : ""
          }`}
        >
          <DialogHeader className={isHistoryOpen ? "border-b border-[#e5e7eb] pb-4" : ""}>
            <DialogTitle className="flex items-center gap-2">
              {isEditMode
                ? <Pencil className={`h-5 w-5 ${isHistoryOpen ? "text-[#c2410c]" : ""}`} />
                : <Eye className={`h-5 w-5 ${isHistoryOpen ? "text-[#c2410c]" : ""}`} />}
              {isEditMode
                ? viewEditLog?.workoutSessionId ? "Edit Workout Session" : "Edit Training Log"
                : "Training Log Details"}
            </DialogTitle>
            <DialogDescription className={isHistoryOpen ? "text-[#716c63]" : ""}>
              {viewEditLog?.workoutSessionId
                ? "Date, start time, and duration apply to every drill in this session."
                : viewEditLog && getDrillTitle(viewEditLog.drillId ?? "")}
            </DialogDescription>
          </DialogHeader>
          
          {viewEditLogLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : viewEditLog ? (
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>Total duration (min)</label>
                  {isEditMode ? (
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={300}
                      step={1}
                      value={editLogDuration || ''}
                      onChange={(e) => setEditLogDuration(parseInt(e.target.value) || 0)}
                      placeholder="30"
                      className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f] placeholder:text-[#8a8176] focus-visible:ring-[#c2410c]" : ""}
                      data-testid="input-edit-duration"
                    />
                  ) : (
                    <div className={`flex items-center gap-2 text-lg font-semibold ${isHistoryOpen ? "text-[#25231f]" : ""}`}>
                      <Clock className={`h-4 w-4 ${isHistoryOpen ? "text-[#8a8176]" : "text-muted-foreground"}`} />
                      {viewEditLog.duration} min
                    </div>
                  )}
                </div>
                {isEditMode && (
                  <>
                    <div className="space-y-2">
                      <label htmlFor="input-edit-session-date" className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>Workout date</label>
                      <Input
                        id="input-edit-session-date"
                        type="date"
                        max={format(new Date(), "yyyy-MM-dd")}
                        value={editLogDate}
                        onChange={(event) => setEditLogDate(event.target.value)}
                        className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f]" : ""}
                        data-testid="input-edit-session-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="input-edit-session-time" className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>Start time</label>
                      <Input
                        id="input-edit-session-time"
                        type="time"
                        value={editLogTime}
                        onChange={(event) => setEditLogTime(event.target.value)}
                        className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f]" : ""}
                        data-testid="input-edit-session-time"
                      />
                    </div>
                  </>
                )}
              </div>

              {!viewEditLog.workoutSessionId && (
                <div className="space-y-2">
                  <label className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>Notes</label>
                  {isEditMode ? (
                    <Textarea
                      value={editLogNotes}
                      onChange={(e) => setEditLogNotes(e.target.value)}
                      placeholder="Add notes..."
                      className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f] placeholder:text-[#8a8176] focus-visible:ring-[#c2410c]" : ""}
                      data-testid="input-edit-notes"
                    />
                  ) : (
                    <p className={`min-h-[60px] rounded-md border p-3 text-sm ${isHistoryOpen ? "border-[#e5e7eb] bg-white text-[#716c63]" : "border bg-muted/30 text-muted-foreground"}`}>
                      {viewEditLog.notes || "No notes"}
                    </p>
                  )}
                </div>
              )}

              {isEditingShootingDrill && isEditMode && (
                <div className={`space-y-3 border-t pt-4 ${isHistoryOpen ? "border-[#e5e7eb]" : ""}`}>
                  <label className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>Shot Tracking</label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className={`text-xs ${isHistoryOpen ? "text-[#716c63]" : "text-muted-foreground"}`}>Location</label>
                      <Select
                        value={editLogShotLocation || ""}
                        onValueChange={(val) => setEditLogShotLocation(val)}
                      >
                        <SelectTrigger
                          className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f]" : ""}
                          data-testid="select-edit-shot-location"
                        >
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent
                          position="popper"
                          sideOffset={4}
                          className={isHistoryOpen ? "z-[160] border-[#e5e7eb] bg-white text-[#25231f]" : ""}
                        >
                          {(shotLocationOptions || []).map(loc => (
                            <SelectItem key={loc.slug} value={loc.slug}>
                              <div className="flex items-center gap-2">
                                {loc.label}
                                <Badge variant="outline" className="px-1.5 text-xs">
                                  {loc.classification === "free-throw" ? "FT" :
                                   loc.classification === "2-pointer" ? "2PT" : "3PT"}
                                </Badge>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {!madeResultMetric && (
                      <div className="space-y-1">
                        <label className={`text-xs ${isHistoryOpen ? "text-[#716c63]" : "text-muted-foreground"}`}>Made</label>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={editLogShotsMade ?? ""}
                          onChange={(e) => setEditLogShotsMade(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
                          placeholder="0"
                          className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f] placeholder:text-[#8a8176] focus-visible:ring-[#c2410c]" : ""}
                          data-testid="input-edit-shots-made"
                        />
                      </div>
                    )}
                    {!attemptsResultMetric && !missesResultMetric && (
                      <div className="space-y-1">
                        <label className={`text-xs ${isHistoryOpen ? "text-[#716c63]" : "text-muted-foreground"}`}>Attempts</label>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={editLogShotsAttempted ?? ""}
                          onChange={(e) => setEditLogShotsAttempted(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
                          placeholder="0"
                          className={isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f] placeholder:text-[#8a8176] focus-visible:ring-[#c2410c]" : ""}
                          data-testid="input-edit-shots-attempted"
                        />
                      </div>
                    )}
                  </div>
                  {currentEditedShotsAttempted > 0 && (
                    <div className={`text-sm ${isHistoryOpen ? "text-[#716c63]" : "text-muted-foreground"}`}>
                      Shooting: {Math.round((currentEditedShotsMade / currentEditedShotsAttempted) * 100)}%
                    </div>
                  )}
                </div>
              )}

              {(editMetricRows.length > 0 || (isEditMode && editDrillMetricsLoading)) && (
                <div className={`space-y-3 border-t pt-4 ${isHistoryOpen ? "border-[#e5e7eb]" : ""}`}>
                  <label className={`text-sm font-medium ${isHistoryOpen ? "text-[#514b43]" : ""}`}>
                    {isEditMode ? "Results" : "Recorded Results"}
                  </label>
                  {isEditMode && editDrillMetricsLoading ? (
                    <p className={`text-sm ${isHistoryOpen ? "text-[#716c63]" : "text-muted-foreground"}`}>Loading drill results…</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {editMetricRows.map((metric) => (
                        <div key={metric.id} className={`flex items-center justify-between gap-4 rounded-lg border px-3 py-2.5 ${isHistoryOpen ? "border-[#e5e7eb] bg-white" : "border-border bg-muted/30"}`}>
                          <span className={`text-sm ${isHistoryOpen ? "text-[#514b43]" : "text-muted-foreground"}`}>{metric.label}</span>
                          {isEditMode ? (
                            <Input
                              type="number"
                              min="0"
                              step="any"
                              value={editLogMetrics[metric.id] ?? 0}
                              onChange={(e) => setEditLogMetrics((current) => ({
                                ...current,
                                [metric.id]: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
                              }))}
                              className={`w-24 text-right tabular-nums ${isHistoryOpen ? "border-[#d2c6b6] bg-white text-[#25231f] focus-visible:ring-[#c2410c]" : ""}`}
                              aria-label={`Edit ${metric.label}`}
                              data-testid={`input-edit-metric-${metric.id}`}
                            />
                          ) : (
                            <span className={`font-semibold tabular-nums ${isHistoryOpen ? "text-[#25231f]" : ""}`}>
                              {Number(viewEditLog.metrics?.find((saved) => saved.metricId === metric.id)?.value ?? 0)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Shot Chart Button - only show if there's shot location data */}
              {(() => {
                const shotData = getShotMapData(viewEditLog);
                if (shotData.length > 0 && !isEditMode) {
                  return (
                    <div className={`border-t pt-4 ${isHistoryOpen ? "border-[#e5e7eb]" : ""}`}>
                      <ShotChartButton shotData={shotData} title={`${getDrillTitle(viewEditLog.drillId ?? "")} Shot Chart`} testId={`button-shot-chart-log-${viewEditLog.id}`} tone={isHistoryOpen ? "minimal" : undefined} />
                    </div>
                  );
                }
                return null;
              })()}

              <div className={`border-t pt-4 text-xs ${isHistoryOpen ? "border-[#e5e7eb] text-[#8a8176]" : "text-muted-foreground"}`}>
                Completed: {viewEditLog.completedAt ? format(new Date(viewEditLog.completedAt), 'PPpp') : 'Unknown'}
              </div>
            </div>
          ) : null}

          <DialogFooter className={`gap-2 ${isHistoryOpen ? "border-t border-[#e5e7eb] pt-4" : ""}`}>
            {isEditMode ? (
              <>
                <Button
                  variant="outline"
                  className={isHistoryOpen ? "border-[#cfc4b5] bg-white/70 text-[#514b43] hover:bg-white" : ""}
                  onClick={() => {
                    if (returnToViewAfterEdit) {
                      setIsEditMode(false);
                      setReturnToViewAfterEdit(false);
                    } else {
                      closeViewEdit();
                    }
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={saveEditedLog}
                  disabled={updateLogMutation.isPending || editDrillMetricsLoading}
                  className={isHistoryOpen ? "bg-gradient-to-b from-[#ff7a1a] to-[#f45b08] font-bold text-black shadow-[0_3px_0_#a63c08] hover:brightness-105" : ""}
                  data-testid="button-save-edit"
                >
                  {updateLogMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={closeViewEdit}>
                  Close
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (viewEditLogId && confirm('Delete this training log?')) {
                      deleteLogMutation.mutate(viewEditLogId, {
                        onSuccess: () => closeViewEdit(),
                      });
                    }
                  }}
                  disabled={deleteLogMutation.isPending}
                  data-testid="button-delete-log-dialog"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
                <Button onClick={() => {
                  if (viewEditLog) {
                    setIsEditMode(true);
                    setReturnToViewAfterEdit(true);
                    setEditLogDuration(viewEditLog.duration);
                    setEditLogNotes(viewEditLog.notes || "");
                    setEditLogShotLocation(viewEditLog.shotLocation || null);
                    setEditLogShotsAttempted(viewEditLog.shotsAttempted ?? null);
                    setEditLogShotsMade(viewEditLog.shotsMade ?? null);
                    setEditLogMetrics({});
                  }
                }} className={`gap-2 ${isHistoryOpen ? "bg-gradient-to-b from-[#ff7a1a] to-[#f45b08] font-bold text-black shadow-[0_3px_0_#a63c08] hover:brightness-105" : ""}`} data-testid="button-start-edit">
                  <Pencil className="w-4 h-4" />
                  Edit
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Free Shoot Mode — full-screen overlay */}
      {showFreeShotMode && (
        <FreeShotMode
          initialShots={freeShootDraft?.shots}
          initialSessionDate={freeShootDraft?.sessionDate}
          initialDurationInput={freeShootDraft?.durationInput}
          initialElapsedMs={freeShootElapsedMs}
          onClose={() => {
            clearWorkoutDraft();
            setFreeShootDraft(null);
            setFreeShootElapsedMs(0);
            setWorkoutPaused(false);
            setWorkoutInProgress(false);
            setShowFreeShotMode(false);
          }}
          onSaveAndExit={(draft) => {
            const existingDraft = readWorkoutDraft();
            if (existingDraft?.paused && !existingDraft.freeShoot) {
              toast({
                title: "A workout is already paused",
                description: "Resume or discard it before saving Free Shoot.",
                variant: "destructive",
              });
              return false;
            }
            const saved = saveWorkoutDraft({
              version: 1,
              paused: true,
              workoutEntries: [],
              workoutStartTime: Date.now(),
              elapsedOffsetMs: draft.elapsedMs,
              drillStartTimes: {},
              workoutMode: "track",
              quickCompletedDrillIds: [],
              trackedEntryIndexes: [],
              selectedTrackRoundByDrill: {},
              metricInputDrafts: {},
              activeWorkoutTemplateId: null,
              activeWorkoutName: "Free Shoot",
              pendingProgramCompletion: null,
              pendingCohortCheckIn: null,
              returnTo: null,
              freeShoot: {
                shots: draft.shots,
                sessionDate: draft.sessionDate,
                durationInput: draft.durationInput,
              },
            });
            if (!saved) {
              toast({
                title: "Could not save Free Shoot",
                description: "Your session is still open. Try saving again.",
                variant: "destructive",
              });
              return false;
            }
            setFreeShootDraft({
              shots: draft.shots,
              sessionDate: draft.sessionDate,
              durationInput: draft.durationInput,
            });
            setFreeShootElapsedMs(draft.elapsedMs);
            setWorkoutInProgress(false);
            setWorkoutPaused(true);
            setShowFreeShotMode(false);
            toast({ title: "Free Shoot saved", description: "Resume it from the workout dock when you’re ready." });
            return true;
          }}
        />
      )}

      {/* Live Shot Counter — for recording shots on a specific drill entry */}
      {recordingEntryIndex !== null && workoutEntries[recordingEntryIndex] && (
        <LiveShotCounter
          location={workoutEntries[recordingEntryIndex].shotLocation || "free-throw"}
          locationLabel={
            workoutEntries[recordingEntryIndex].shotLocation
              ? getLocationLabel(workoutEntries[recordingEntryIndex].shotLocation!)
              : "Select Location First"
          }
          initialMade={workoutEntries[recordingEntryIndex].shotsMade || 0}
          initialAttempted={workoutEntries[recordingEntryIndex].shotsAttempted || 0}
          onDone={(made, attempted) => {
            const idx = recordingEntryIndex;
            // Update entry fields directly
            updateEntry(idx, "shotsMade", made);
            updateEntry(idx, "shotsAttempted", attempted);
            // Also update metric inputs if drill has matching metrics
            const entry = workoutEntries[idx];
            entry.drillMetrics.forEach(dm => {
              const n = dm.template.name.toLowerCase();
              const l = dm.template.label.toLowerCase();
              if (n.includes("attempt") || l.includes("attempt")) {
                updateMetricValue(idx, dm.metricTemplateId, attempted);
              } else if ((n.includes("made") || l.includes("made")) && !n.includes("attempt")) {
                updateMetricValue(idx, dm.metricTemplateId, made);
              }
            });
            setRecordingEntryIndex(null);
          }}
          onClose={() => setRecordingEntryIndex(null)}
        />
      )}
    </div>
  );
}
