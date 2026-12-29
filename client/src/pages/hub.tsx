import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import logoLandscape from "@assets/PNG_image_auth_trimmed.png";
import dayTwoCourtImageCropped from "@/assets/day2-shooting-court-cropped.png";
import { DayTwoWorkoutPreview } from "@/components/day-two-workout-preview";
import { VolumeWorkoutPreview } from "@/components/volume-workout-preview";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID, volumeWorkoutCardArt } from "@/lib/day-three-workout-art";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DrillCard } from "@/components/drill-card";
import { WorkoutPreviewCard } from "@/components/workout-preview-card";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useToast } from "@/hooks/use-toast";
import type { WorkoutCoverDrill } from "@/components/workout-cover";
import { HubTodayCarousel, type HubTodaySlide } from "@/components/hub/today-carousel";
import { TrainingStreakIndicator } from "@/components/hub/training-streak-indicator";
import { ThreeForThreeProfileAction } from "@/components/hub/three-for-three-profile-action";
import { CoachPIcon } from "@/components/coach-p-icon";
import { apiRequest, getObjectUrl, nativeFetch, periodStartTs, queryClient } from "@/lib/queryClient";
import { prefetchHubDestinations } from "@/lib/hub-prefetch";
import {
  HUB_STAT_DEFINITIONS,
  HUB_STAT_ACCENTS,
  HUB_STAT_STORAGE_KEY,
  readHubStatOrder,
  type HubStatKey,
  type HubStatOrder,
} from "@/lib/dashboard-stats";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Pencil,
  Flame,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  ArrowUp,
  Target,
  Dumbbell,
  Clock3,
  X,
  CheckCircle2,
  Gift,
  Crown,
  Loader2,
  Play,
  PlayCircle,
  UserRound,
  MessageCircle,
  BookOpen,
  BookMarked,
  BarChart3,
  Layers3,
  LockKeyhole,
} from "lucide-react";
import type { Drill, Program, ProgramEnrollment, ProgramItem, Workout, WorkoutDrill } from "@shared/schema";
import { selectDailyDrillSuggestions } from "@shared/daily-drill-recommendations";
import {
  SHOOTING_BASELINE_DRILL_TITLES,
  SHOOTING_BASELINE_OPTIONS,
  type ShootingBaselineVariant,
} from "@shared/shooting-baseline";
import {
  selectDailyProWorkout,
} from "@shared/daily-pro-workout";
import { getEstimatedDrillDurationSeconds, getEstimatedDrillDurationMinutes } from "@shared/drill-duration";
import { getDailyCoachPrompt } from "@/lib/coach-p-hub-prompts";
import { localDateKey } from "@/lib/local-date-key";
import { selectHubGameInsightQuiz } from "@/lib/hub-game-insight";
import { writeLeadMagnetDraft } from "@/lib/lead-magnet-drafts";
import type { LeadMagnetAnswers, LeadMagnetId } from "@shared/lead-magnet-submissions";
import {
  useShootingCohortFounderVideosQuery,
  useShootingCohortMessagesQuery,
  useShootingCohortQuery,
} from "@/lib/shooting-cohort-api";
import { OnboardingPreviewMenu } from "@/components/onboarding-preview-menu";
import { BottomTabBar } from "@/components/bottom-tab-bar";
import { Day4HubActionSurface } from "@/components/onboarding-day4/day4-components";
import { DayFiveHubActionSurface, DayFiveProfileStep, DayFiveWorkoutPreview, mergeDayFiveProfileDraft, readDayFiveProfileDraft, type DayFiveProfileDraft } from "@/components/onboarding-day5/day5-components";
import { DaySixHubActionSurface } from "@/components/onboarding-day6/day6-components";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID, SHOOTING_BASELINE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import { FREE_SAVED_WORKOUT_LIMIT } from "@shared/workout-limits";
import {
  PLAYER_SETUP_GOALS,
  PLAYER_SETUP_SITUATIONS,
  PLAYER_SETUP_SKILLS,
  PLAYER_SETUP_RANK_FIELDS,
  makeUniqueRankings,
  type PlayerSetupSkillRankings,
} from "@/lib/player-setup-answers";

type WeeklyStatPoint = { date: string; minutes: number; sessions: number };
type WeeklyTrendPoint = {
  shotsMade: number;
  shotsAttempted: number;
  threesMade: number;
  threesAttempted: number;
  freeThrowsMade: number;
  freeThrowsAttempted: number;
  layupsMade: number;
  layupsAttempted: number;
  midRangeMade: number;
  midRangeAttempted: number;
};
type CategoryStatPoint = { category: string; minutes: number; sessions: number };
type PreviewShotKey = "threes" | "midrange" | "freeThrows";
type HubCourseEnrollment = ProgramEnrollment & {
  program: Program;
  completedItemCount?: number;
  totalItemCount?: number;
};
type HubCourseDetail = {
  program: Program;
  items: ProgramItem[];
  enrollment: ProgramEnrollment | null;
  completions: Array<{ programItemId: string }>;
};
type HubWorkoutDetail = {
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
};
type HubWorkoutLibraryEntry = {
  workout: Workout;
  drills: Array<WorkoutDrill & { drill: Drill }>;
};
type HubCohortAssignment = {
  id: string;
  workoutId: string;
  cohortWeek?: number | null;
  cohortDay?: string | null;
  status: string;
  createdAt: string;
  workout?: {
    workout?: { id: string; name: string; description?: string | null; estimatedDuration?: number | null };
    drills?: Array<WorkoutDrill & { drill: Drill }>;
  } | null;
};
type HubThreeForThree = {
  startedAt: string;
  endsAt: string;
  completions: Record<string, { completedAt: string; loggingMode: "track" | "complete" }>;
  completedCount: number;
  active: boolean;
  expired: boolean;
  profileCompleted: boolean;
  rewardGrantedAt?: string;
  rewardCelebrationShownAt?: string;
  expiryNoticeShownAt?: string;
  keepProNoticeShownAt?: string;
  rewardType?: string;
};
type HubStatsSnapshot = {
  overview: any;
  weeklyStats: WeeklyStatPoint[];
  monthlyStats: WeeklyStatPoint[];
  dashboardTraining: Record<string, number>;
  monthlyCategoryStats: CategoryStatPoint[];
  monthlyTrends: WeeklyTrendPoint[];
};

function readPlayerSkillRankings(value?: Partial<PlayerSetupSkillRankings> | null): PlayerSetupSkillRankings {
  const defaults = makeUniqueRankings();
  return Object.fromEntries(PLAYER_SETUP_RANK_FIELDS.map(({ key }) => {
    const choice = value?.[key];
    return [key, typeof choice === "string" && PLAYER_SETUP_SKILLS.includes(choice as (typeof PLAYER_SETUP_SKILLS)[number])
      ? choice
      : defaults[key]];
  })) as PlayerSetupSkillRankings;
}

const onboardingBaselines = SHOOTING_BASELINE_OPTIONS;
const previewShotTypes: Array<{ key: PreviewShotKey; label: string; color: string }> = [
  { key: "threes", label: "3-pointers", color: "#ffd84d" },
  { key: "midrange", label: "Mid-range", color: "#ff5364" },
  { key: "freeThrows", label: "Free throws", color: "#70f06a" },
];
const dayTwoWorkoutId = DAY_TWO_RANGE_WORKOUT_ID;
const quickStartFallbackWorkoutIds = [
  DAY_THREE_VOLUME_WORKOUT_ID,
  DAY_TWO_RANGE_WORKOUT_ID,
  DAY_FIVE_GAME_LIKE_WORKOUT_ID,
];

function BasketballIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.2 12h17.6M12 3.1c2.5 2.2 3.8 5.2 3.8 8.9s-1.3 6.7-3.8 8.9M12 3.1C9.5 5.3 8.2 8.3 8.2 12s1.3 6.7 3.8 8.9" />
    </svg>
  );
}

const HUB_STAT_GLOW_COLORS: Partial<Record<HubStatKey, string>> = {
  totalDrills: "#38bdf8",
  workoutsCompleted: "#22d3ee",
  streak: "#f97316",
  activeDays: "#a78bfa",
  hoursTrained: "#34d399",
  shotsMade: "#fb7185",
  shotsAttempted: "#fbbf24",
  threePointersMade: "#a3e635",
  threePointersAttempted: "#ffffff",
  freeThrowsMade: "#60a5fa",
  freeThrowsAttempted: "#38bdf8",
  midRangeMade: "#f472b6",
  midRangeAttempted: "#e879f9",
  layupsMade: "#e879f9",
  layupsAttempted: "#c084fc",
  fgPct: "#f87171",
  threePointPct: "#a3e635",
  freeThrowPct: "#60a5fa",
  midRangePct: "#f472b6",
  layupPct: "#c084fc",
  conditioningTime: "#f97316",
  ballHandlingMinutes: "#2dd4bf",
  ballHandlingDrills: "#22d3ee",
  finishingMinutes: "#e879f9",
  finishingDrills: "#f472b6",
  defenseMinutes: "#818cf8",
  defenseDrills: "#a78bfa",
  shootingMinutes: "#f87171",
  shootingDrills: "#fb7185",
  passingMinutes: "#38bdf8",
  passingDrills: "#60a5fa",
  basketballIqMinutes: "#facc15",
  basketballIqDrills: "#fbbf24",
  filmSessionMinutes: "#a1a1aa",
  filmSessionDrills: "#a8a29e",
  workoutsMinutes: "#4ade80",
  workoutsDrills: "#34d399",
};

// Keep the test panel available in source for later; flip this to true to show it in development.
const SHOW_HUB_DEV_TEST_TOOLS = false;

function firstNameOnly(name?: string | null) {
  return name?.trim().split(/\s+/)[0] || "";
}

function greeting(firstName?: string | null) {
  const h = new Date().getHours();
  const word = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const shortName = firstNameOnly(firstName);
  return `${word}${shortName ? `, ${shortName}` : ""}`;
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function toLocalDateTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function HubPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { openProOffer } = useProUpgrade();
  const [location, navigate] = useLocation();
  const search = useSearch();
  const liveOnboarding = new URLSearchParams(search).get("onboarding") === "7day";
  const previewPage = new URLSearchParams(search).get("page");
  const threeForThreePreviewPage = /^3for3-(0|1|2|profile|reward|missed)$/.test(previewPage || "") ? previewPage : null;
  const threeForThreePreview = Boolean(threeForThreePreviewPage);
  const threeForThreeOutcomePreview = threeForThreePreviewPage === "3for3-reward" || threeForThreePreviewPage === "3for3-missed";
  const dayTwoProfileStep = (location.split("?")[0] === "/admin/onboarding-preview" && previewPage === "player-profile")
    || (liveOnboarding && new URLSearchParams(search).get("step") === "player-profile");
  const dayTwoProfileOpen = dayTwoProfileStep;
  const reopenBaseline = new URLSearchParams(search).get("baseline") === "1";
  const isSandboxPreview = new URLSearchParams(search).get("preview") === "onboarding"
    || location.split("?")[0] === "/admin/onboarding-preview";
  const onboardingPreview = reopenBaseline || new URLSearchParams(search).get("preview") === "onboarding"
    || liveOnboarding
    || threeForThreePreview
    || (location.split("?")[0] === "/admin/onboarding-preview" && ["hub", "player-profile", "day2", "day3", "day4-hub", "day5-hub", "day6-hub", "day7-hub"].includes(previewPage || ""));
  const [baselineId, setBaselineId] = useState<ShootingBaselineVariant>("standard");
  const [baselinePickerOpen, setBaselinePickerOpen] = useState(reopenBaseline);
  const [baselineLogging, setBaselineLogging] = useState(false);
  const [baselineLoggingMode, setBaselineLoggingMode] = useState<"track" | "complete">("track");
  const closeBaselinePicker = () => {
    setBaselinePickerOpen(false);
    if (reopenBaseline) navigate("/dashboard");
  };
  const closeBaselineLogging = () => {
    setBaselineLogging(false);
    if (reopenBaseline) navigate("/dashboard");
  };
  const [baselineComplete, setBaselineComplete] = useState(false);
  const [baselineSaving, setBaselineSaving] = useState(false);
  const [baselineSaveError, setBaselineSaveError] = useState("");
  const [challengeClock, setChallengeClock] = useState(Date.now());
  const [rewardDialogOpen, setRewardDialogOpen] = useState(threeForThreePreviewPage === "3for3-reward");
  const [challengeMissedDialogOpen, setChallengeMissedDialogOpen] = useState(threeForThreePreviewPage === "3for3-missed");
  const [claimingThreeForThreeReward, setClaimingThreeForThreeReward] = useState(false);
  const [claimThreeForThreeError, setClaimThreeForThreeError] = useState("");
  useEffect(() => {
    setRewardDialogOpen(threeForThreePreviewPage === "3for3-reward");
    setChallengeMissedDialogOpen(threeForThreePreviewPage === "3for3-missed");
  }, [threeForThreePreviewPage]);
  const [keepProDialogOpen, setKeepProDialogOpen] = useState(false);
  const [activeProjectionType, setActiveProjectionType] = useState<PreviewShotKey | null>(null);
  const [scheduleEditing, setScheduleEditing] = useState(false);
  const [scheduleCalendarIndex, setScheduleCalendarIndex] = useState(0);
  const [trainingCalendarOpen, setTrainingCalendarOpen] = useState(false);
  const [scheduleDatePickerOpen, setScheduleDatePickerOpen] = useState(false);
  const [trainingPlanOpen, setTrainingPlanOpen] = useState(false);
  const [nextSessionOpen, setNextSessionOpen] = useState(false);
  const [previewDay, setPreviewDay] = useState(() => {
    const params = new URLSearchParams(search);
    const requestedDay = Number(params.get("day"));
    if (liveOnboarding && Number.isInteger(requestedDay) && requestedDay >= 1 && requestedDay <= 7) return requestedDay;
    const page = params.get("page");
    return page === "day7-hub" ? 7 : page === "day6-hub" ? 6 : page === "day5-hub" ? 5 : page === "day4-hub" ? 4 : page === "day3" ? 3 : page === "day2" ? 2 : 1;
  });
  useEffect(() => {
    if (location.split("?")[0] === "/admin/onboarding-preview") {
      setPreviewDay(previewPage === "day7-hub" ? 7 : previewPage === "day6-hub" ? 6 : previewPage === "day5-hub" ? 5 : previewPage === "day4-hub" ? 4 : previewPage === "day3" ? 3 : previewPage === "day2" ? 2 : 1);
    } else if (liveOnboarding) {
      const requestedDay = Number(new URLSearchParams(search).get("day"));
      if (Number.isInteger(requestedDay) && requestedDay >= 1 && requestedDay <= 7) setPreviewDay(requestedDay);
    }
  }, [location, previewPage, liveOnboarding, search]);
  const fitOnboardingHub = onboardingPreview && previewDay === 1 && !dayTwoProfileStep;
  const fitOnboardingDayTwo = onboardingPreview && previewDay === 2 && !dayTwoProfileStep;
  const fitOnboardingDayThree = onboardingPreview && previewDay === 3 && !dayTwoProfileStep;
  const fitOnboardingDayFour = onboardingPreview && previewDay === 4 && !dayTwoProfileStep;
  const fitOnboardingDayFive = onboardingPreview && previewDay === 5 && !dayTwoProfileStep;
  const fitOnboardingDaySix = onboardingPreview && previewDay === 6 && !dayTwoProfileStep;
  const fitOnboardingDaySeven = onboardingPreview && previewDay === 7 && !dayTwoProfileStep;
  const fitOnboardingProfilePreview = fitOnboardingDayFive || fitOnboardingDaySix;
  const { data: dayFiveUserProfile } = useQuery<any>({
    queryKey: ["/api/profile"],
    enabled: fitOnboardingProfilePreview,
  });
  const { data: dayFivePlayerProfile } = useQuery<any>({
    queryKey: ["/api/player-profile"],
    enabled: fitOnboardingProfilePreview,
  });
  const { data: dayFiveCareer } = useQuery<any>({
    queryKey: ["/api/career"],
    enabled: fitOnboardingProfilePreview,
  });
  const { data: dayFiveCareerStats } = useQuery<any>({
    queryKey: ["/api/stats/career"],
    enabled: fitOnboardingProfilePreview,
  });
  const [dayTwoWorkoutOpen, setDayTwoWorkoutOpen] = useState(false);
  const [dayThreeWorkoutOpen, setDayThreeWorkoutOpen] = useState(false);
  const [dayFiveWorkoutOpen, setDayFiveWorkoutOpen] = useState(false);
  const [dayFiveProfileEditing, setDayFiveProfileEditing] = useState(false);
  const [dayFiveProfileSaving, setDayFiveProfileSaving] = useState(false);
  const [dayFiveProfileSaveError, setDayFiveProfileSaveError] = useState("");
  const [journeyFinishError, setJourneyFinishError] = useState("");
  const [dayFiveProfileDraft, setDayFiveProfileDraft] = useState<DayFiveProfileDraft>(() => readDayFiveProfileDraft());
  const [dayTwoCoachDraft, setDayTwoCoachDraft] = useState("");
  const dayTwoCoachInputRef = useRef<HTMLInputElement>(null);
  const [dayTwoSaving, setDayTwoSaving] = useState(false);
  const [dayTwoError, setDayTwoError] = useState("");
  const [dayTwoAnswers, setDayTwoAnswers] = useState<{
    currentSituation: string;
    primaryGoal: string;
    positions: string[];
    skillRankings: PlayerSetupSkillRankings;
    experienceYears: string;
  }>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("playr1-onboarding-day2-profile") || "{}");
      const savedYears = String(saved.experienceYears ?? "");
      return {
        currentSituation: saved.currentSituation || "",
        primaryGoal: saved.primaryGoal || "",
        positions: Array.isArray(saved.positions) ? saved.positions : [],
        skillRankings: readPlayerSkillRankings(saved.skillRankings),
        experienceYears: /^\d{1,2}$/.test(savedYears) ? savedYears : savedYears.match(/\d{1,2}/)?.[0] ?? "",
      };
    } catch {
      return {
        currentSituation: "",
        primaryGoal: "",
        positions: [] as string[],
        skillRankings: readPlayerSkillRankings(),
        experienceYears: "",
      };
    }
  });
  const [baselineResults, setBaselineResults] = useState<Record<PreviewShotKey, string>>({
    threes: "", midrange: "", freeThrows: "",
  });
  const [previewProfile, setPreviewProfile] = useState<{
    playerName?: string; trainingFrequency?: number; frequencyUnit?: "week" | "month";
    trainingDays?: number; sessionLength?: number; nextSession?: string; trainingSchedule?: string[];
  }>(() => {
    if (liveOnboarding) return {};
    try {
      return JSON.parse(sessionStorage.getItem("playr1-onboarding-preview") || "{}") as {
        playerName?: string; trainingFrequency?: number; frequencyUnit?: "week" | "month";
        trainingDays?: number; sessionLength?: number; nextSession?: string; trainingSchedule?: string[];
      };
    } catch {
      return {};
    }
  });
  const updatePreviewProfile = (patch: Partial<typeof previewProfile>) => {
    setPreviewProfile((current) => {
      const updated = { ...current, ...patch };
      try {
        sessionStorage.setItem("playr1-onboarding-preview", JSON.stringify(updated));
      } catch {
        // Keep the preview editable when browser storage is unavailable.
      }
      return updated;
    });
  };
  const saveDayFiveProfile = async (draft: DayFiveProfileDraft) => {
    setDayFiveProfileSaving(true);
    setDayFiveProfileSaveError("");
    const displayName = draft.displayName.trim() || user?.firstName || "Player";
    const toNumberOrNull = (value: string) => value.trim() === "" ? null : Number(value);
    const baseSlug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "player";
    const suffix = user?.id ? `-${user.id.slice(-5)}` : "";
    const slug = dayFivePlayerProfile?.slug || `${baseSlug.slice(0, 50 - suffix.length).replace(/-+$/g, "") || "player"}${suffix}`;
    try {
      await Promise.all([
        apiRequest("PUT", "/api/profile", {
          displayName,
          city: draft.city.trim(),
          state: draft.state.trim(),
          country: draft.country.trim() || "USA",
        }),
        apiRequest("PUT", "/api/player-profile", {
          slug,
          headline: draft.headline.trim() || null,
          bio: draft.bio.trim() || null,
          heightFeet: toNumberOrNull(draft.heightFeet),
          heightInches: toNumberOrNull(draft.heightInches),
          weight: toNumberOrNull(draft.weight),
          wingspan: draft.wingspan.trim() || null,
          schoolName: draft.schoolName.trim() || null,
          gradeLevel: draft.gradeLevel.trim() || null,
          gradYear: toNumberOrNull(draft.gradYear),
          gpa: draft.gpa.trim() || null,
          cardCareerStats: draft.cardCareerStats,
        }),
      ]);
      const careerFields = {
        jerseyNumber: toNumberOrNull(draft.jerseyNumber),
        schoolName: draft.schoolName.trim() || null,
      };
      try {
        await apiRequest("PUT", "/api/career", careerFields);
      } catch (error) {
        if (!(error instanceof Error) || !/^404(?::|\s)/.test(error.message)) throw error;
        await apiRequest("POST", "/api/career", { ...careerFields, positions: dayFiveCareer?.positions ?? [] });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/profile"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/player-profile"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/career"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/stats/career"] }),
      ]);
      setDayFiveProfileDraft(draft);
      try { sessionStorage.removeItem("playr1-onboarding-day5-profile"); } catch {}
      setDayFiveProfileEditing(false);
      toast({ title: "Profile saved", description: "Your Day 5 profile details are ready." });
    } catch (error) {
      const message = error instanceof Error ? error.message.replace(/^\d+:\s*/, "") : "";
      setDayFiveProfileSaveError(message || "We couldn't save your profile. Please try again.");
    } finally {
      setDayFiveProfileSaving(false);
    }
  };
  const dayTwoWorkoutQuery = useQuery<{
    workout: Workout;
    drills: Array<WorkoutDrill & { drill: Drill }>;
  }>({
    queryKey: ["/api/workouts", dayTwoWorkoutId],
    enabled: dayTwoWorkoutOpen,
    queryFn: async () => {
      const response = await nativeFetch(`/api/workouts/${dayTwoWorkoutId}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the workout.");
      return response.json();
    },
  });
  const dayFiveWorkoutQuery = useQuery<{
    workout: Workout;
    drills: Array<WorkoutDrill & { drill: Drill }>;
  }>({
    queryKey: ["/api/workouts", DAY_FIVE_GAME_LIKE_WORKOUT_ID],
    enabled: dayFiveWorkoutOpen,
    queryFn: async () => {
      const response = await nativeFetch(`/api/workouts/${DAY_FIVE_GAME_LIKE_WORKOUT_ID}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the workout.");
      return response.json();
    },
  });
  const selectedBaseline = onboardingBaselines.find((option) => option.id === baselineId)!;
  const baselineTotal = selectedBaseline.threes + selectedBaseline.midrange + selectedBaseline.freeThrows;
  const frequency = Math.max(1, Number(previewProfile.trainingFrequency ?? previewProfile.trainingDays ?? 1));
  const trainingSessionsPerWeek = Math.min(7, frequency * (previewProfile.frequencyUnit === "month" ? 12 / 52 : 1));
  const trainingDose = Math.pow(trainingSessionsPerWeek, 0.7);
  const sessionIntervalDays = (previewProfile.frequencyUnit === "month" ? 30 : 7) / frequency;
  const firstTrainingDate = previewProfile.nextSession && !Number.isNaN(new Date(previewProfile.nextSession).getTime())
    ? new Date(previewProfile.nextSession)
    : new Date();
  const generatedSchedule = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstTrainingDate);
    date.setDate(date.getDate() + Math.round(index * sessionIntervalDays));
    return date;
  });
  const onboardingSchedule = generatedSchedule.map((date, index) => {
    const savedDate = previewProfile.trainingSchedule?.[index];
    if (!savedDate) return date;
    const parsedDate = new Date(savedDate);
    return Number.isNaN(parsedDate.getTime()) ? date : parsedDate;
  });
  const updateOnboardingSchedule = (index: number, date: Date) => {
    if (Number.isNaN(date.getTime())) return;
    const updatedSchedule = onboardingSchedule.map((scheduledDate, currentIndex) =>
      toLocalDateTime(currentIndex === index ? date : scheduledDate),
    );
    updatePreviewProfile({
      trainingSchedule: updatedSchedule,
      ...(index === 0 ? { nextSession: updatedSchedule[0] } : {}),
    });
  };
  const updateScheduleDate = (index: number, date: Date) => {
    const updated = new Date(date);
    const current = onboardingSchedule[index];
    updated.setHours(current.getHours(), current.getMinutes(), 0, 0);
    updateOnboardingSchedule(index, updated);
  };
  const updateScheduleTime = (index: number, time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return;
    const updated = new Date(onboardingSchedule[index]);
    updated.setHours(hours, minutes, 0, 0);
    updateOnboardingSchedule(index, updated);
  };
  const [testHubView, setTestHubView] = useState<"onboarding" | "everyday" | null>(null);
  const [recommendationDay, setRecommendationDay] = useState(() => localDateKey(new Date()));
  useEffect(() => {
    const now = new Date();
    const nextLocalDay = new Date(now);
    nextLocalDay.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(
      () => setRecommendationDay(localDateKey(new Date())),
      Math.max(1, nextLocalDay.getTime() - now.getTime() + 100),
    );
    return () => window.clearTimeout(timeout);
  }, [recommendationDay]);
  const { data: careerData } = useQuery<any>({ queryKey: ["/api/career"] });
  const { data: hubStats, isLoading: hubStatsLoading } = useQuery<HubStatsSnapshot>({
    queryKey: ["/api/hub/stats"],
    queryFn: async () => {
      const params = new URLSearchParams({
        weeklyStartTs: String(periodStartTs("weekly")),
        monthlyStartTs: String(periodStartTs("monthly")),
      });
      const res = await nativeFetch(`/api/hub/stats?${params}`);
      if (!res.ok) throw new Error("Failed to fetch Hub stats");
      return res.json();
    },
  });
  const overview = hubStats?.overview;
  const weeklyStats = hubStats?.weeklyStats;
  const monthlyStats = hubStats?.monthlyStats;
  const dashboardTraining = hubStats?.dashboardTraining;
  const monthlyCategoryStats = hubStats?.monthlyCategoryStats;
  const monthlyTrends = hubStats?.monthlyTrends;
  const overviewLoading = hubStatsLoading;
  const weeklyStatsLoading = hubStatsLoading;
  const monthlyStatsLoading = hubStatsLoading;
  const dashboardTrainingLoading = hubStatsLoading;
  const monthlyCategoryStatsLoading = hubStatsLoading;
  const monthlyTrendsLoading = hubStatsLoading;
  const { data: setupData, isLoading: playerSetupLoading } = useQuery<{ answers?: Record<string, any> }>({
    queryKey: ["/api/player-setup"],
    enabled: !!user,
    staleTime: 60_000,
  });
  const { data: threeForThreeSnapshot, isLoading: threeForThreeLoading, isError: threeForThreeError, refetch: refetchThreeForThree } = useQuery<{
    challenge: HubThreeForThree | null;
    promotionExpiresAt: string | null;
  }>({
    queryKey: ["/api/three-for-three"],
    enabled: !!user && !threeForThreePreview,
    staleTime: 0,
    refetchInterval: (query) => query.state.data?.challenge?.active ? 60_000 : false,
    refetchOnWindowFocus: true,
  });
  const previewThreeForThreeCount = threeForThreePreviewPage === "3for3-reward"
    ? 3
    : threeForThreePreviewPage === "3for3-missed"
      ? 2
      : Number(threeForThreePreviewPage?.replace("3for3-", "") || 0) || 0;
  const previewThreeForThreeExpired = threeForThreePreviewPage === "3for3-missed";
  const previewThreeForThreeProfileComplete = threeForThreePreviewPage === "3for3-profile";
  const previewThreeForThreeState: HubThreeForThree | null = threeForThreePreview ? {
    startedAt: new Date(challengeClock - 2 * 24 * 60 * 60 * 1000).toISOString(),
    endsAt: new Date(challengeClock + 5 * 24 * 60 * 60 * 1000).toISOString(),
    completions: Object.fromEntries(["baseline", "builder", "personalized"].slice(0, previewThreeForThreeCount).map((slot) => [
      slot,
      { completedAt: new Date(challengeClock - 24 * 60 * 60 * 1000).toISOString(), loggingMode: (slot === "baseline" ? "track" : "complete") as "track" | "complete" },
    ])),
    completedCount: previewThreeForThreeCount,
    active: !previewThreeForThreeExpired && previewThreeForThreeCount < 3,
    expired: previewThreeForThreeExpired,
    profileCompleted: previewThreeForThreeProfileComplete,
  } : null;
  const threeForThree: HubThreeForThree | null = previewThreeForThreeState ?? threeForThreeSnapshot?.challenge ?? null;
  const challengeActive = Boolean(threeForThree?.active);
  const challengeVisible = challengeActive || (threeForThreePreview && !threeForThreeOutcomePreview);
  const legacyChallengeEntry = setupData?.answers?.sevenDaySignupStage === "journey"
    && setupData.answers.leadMagnetOnboardingComplete !== true;
  const challengeIsInitializing = legacyChallengeEntry && threeForThreeLoading;
  useEffect(() => {
    const timer = window.setInterval(() => setChallengeClock(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const challengeRemainingMs = threeForThree
    ? Math.max(0, new Date(threeForThree.endsAt).getTime() - challengeClock)
    : 0;
  const challengeRemainingDays = Math.floor(challengeRemainingMs / (24 * 60 * 60 * 1000));
  const challengeRemainingHours = Math.floor((challengeRemainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const challengeRemainingLabel = challengeRemainingMs > 0
    ? `${challengeRemainingDays}d ${challengeRemainingHours}h left`
    : "Challenge ended";
  const currentThreeForThreeWorkout = challengeVisible && threeForThree && !threeForThree.expired
    ? (["baseline", "builder", "personalized"] as const).find((slot) => !threeForThree.completions?.[slot]) ?? null
    : null;
  const markThreeForThreeNoticeSeen = async (notice: "reward" | "expiry" | "keep-pro") => {
    if (threeForThreePreview) return;
    try {
      await apiRequest("POST", `/api/three-for-three/notices/${notice}/seen`, {});
      await refetchThreeForThree();
    } catch {
      // The challenge remains usable if a one-time notice acknowledgement fails.
    }
  };
  const claimThreeForThreeReward = async () => {
    if (threeForThreePreview) {
      setRewardDialogOpen(false);
      toast({ title: "Preview only", description: "No PLAYR1 Pro access was changed." });
      return;
    }
    setClaimThreeForThreeError("");
    setClaimingThreeForThreeReward(true);
    try {
      const response = await apiRequest("POST", "/api/three-for-three/claim", {});
      const result = await response.json() as {
        claimed?: boolean;
        challenge?: HubThreeForThree | null;
      };
      if (!response.ok) throw new Error((result as any)?.message || "The Pro reward could not be claimed.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/three-for-three"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] }),
      ]);
      setRewardDialogOpen(false);
      if (result.challenge?.rewardType === "existing-pro") {
        toast({ title: "You’re already on PLAYR1 Pro", description: "Your current Pro access stays unchanged." });
      } else {
        toast({ title: "Your free Pro week is active", description: "You earned seven days of PLAYR1 Pro." });
      }
    } catch (error) {
      setClaimThreeForThreeError(error instanceof Error ? error.message : "The Pro reward could not be claimed.");
    } finally {
      setClaimingThreeForThreeReward(false);
    }
  };
  useEffect(() => {
    if (!threeForThree || threeForThreePreview) return;
    if (threeForThree.completedCount === 3 && !threeForThree.rewardCelebrationShownAt) {
      setRewardDialogOpen(true);
    } else if (threeForThree.expired && !threeForThree.expiryNoticeShownAt) {
      setChallengeMissedDialogOpen(true);
    }
  }, [threeForThree?.completedCount, threeForThree?.rewardCelebrationShownAt, threeForThree?.expired, threeForThree?.expiryNoticeShownAt, threeForThreePreview]);
  const profileIncomplete = !user?.lastName || !careerData?.positions?.length;
  const challengeHasEnded = Boolean(threeForThree && !threeForThree.active);
  const showProfileSetup = challengeVisible || legacyChallengeEntry || threeForThreePreview || challengeHasEnded ? false : onboardingPreview || (import.meta.env.DEV && testHubView !== null
    ? testHubView === "onboarding"
    : profileIncomplete);
  const isEverydayHub = (!onboardingPreview || threeForThreePreview) && !showProfileSetup;
  useEffect(() => {
    if (!user || onboardingPreview) return;
    let timeoutId: number | undefined;
    let idleId: number | undefined;
    const startPrefetch = () => {
      void prefetchHubDestinations();
    };
    const requestIdle = (window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    }).requestIdleCallback;
    if (requestIdle) idleId = requestIdle(startPrefetch, { timeout: 1800 });
    else timeoutId = window.setTimeout(startPrefetch, 500);
    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (idleId !== undefined) {
        (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idleId);
      }
    };
  }, [user?.id, onboardingPreview]);
  const streakTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const { data: weeklyGoalStreak } = useQuery<{
    currentStreak: number;
    longestStreak: number;
    weeklyTarget: number;
    workoutsThisWeek: number;
    goalMetThisWeek: boolean;
  }>({
    queryKey: ["/api/streak/weekly-goal", streakTimeZone],
    queryFn: async () => {
      const response = await nativeFetch(
        `/api/streak/weekly-goal?timeZone=${encodeURIComponent(streakTimeZone)}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Failed to fetch weekly training streak");
      return response.json();
    },
    enabled: !!user && isEverydayHub,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const { data: supportUnread } = useQuery<{ available: boolean; unreadCount: number }>({
    queryKey: ["/api/support/unread", user?.id],
    queryFn: async () => {
      const response = await nativeFetch("/api/support/unread", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load message notifications");
      return response.json();
    },
    enabled: !!user && !isEverydayHub,
    staleTime: 0,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const { data: subscription, isLoading: subscriptionLoading } = useQuery<{
    plan: "free" | "pro" | "pro-infinity";
    promotionalAccess?: boolean;
  }>({
    queryKey: ["/api/billing/subscription"],
    enabled: !!user,
  });
  const {
    data: personalWorkouts = [],
    isLoading: personalWorkoutsLoading,
    refetch: refetchPersonalWorkouts,
  } = useQuery<Array<Workout & { isAssigned?: boolean }>>({
    queryKey: ["/api/workouts/personal"],
    enabled: !!user && isEverydayHub,
    staleTime: 30_000,
  });
  const {
    data: workoutLibraryEntries = [],
    isLoading: workoutLibraryLoading,
    refetch: refetchWorkoutLibrary,
  } = useQuery<HubWorkoutLibraryEntry[]>({
    queryKey: ["/api/workouts/library"],
    queryFn: async () => {
      const response = await nativeFetch("/api/workouts/library", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the workout library.");
      return response.json();
    },
    enabled: !!user && isEverydayHub,
    staleTime: 5 * 60_000,
  });
  const fallbackCatalogWorkout = useMemo(() => {
    const byId = new Map(workoutLibraryEntries.map((entry) => [entry.workout.id, entry]));
    for (const workoutId of quickStartFallbackWorkoutIds) {
      const entry = byId.get(workoutId);
      if (entry && entry.drills.length > 0) return entry;
    }
    return null;
  }, [workoutLibraryEntries]);
  const isProUser = subscription?.plan === "pro" || subscription?.plan === "pro-infinity";
  const alreadyHasProForChallenge = Boolean(threeForThree?.rewardType === "existing-pro" || (isProUser && !threeForThreePreview));
  const canClaimThreeForThreeReward = Boolean(threeForThree?.completedCount === 3
    && !threeForThree.rewardGrantedAt
    && (threeForThreePreview || !isProUser));
  useEffect(() => {
    const expiresAt = threeForThreeSnapshot?.promotionExpiresAt
      ? new Date(threeForThreeSnapshot.promotionExpiresAt).getTime()
      : 0;
    const timeLeft = expiresAt - challengeClock;
    if (!threeForThree || threeForThreePreview || subscription?.promotionalAccess !== true
      || !expiresAt || timeLeft <= 0 || timeLeft > 24 * 60 * 60 * 1000 || threeForThree.keepProNoticeShownAt) return;
    setKeepProDialogOpen(true);
    void markThreeForThreeNoticeSeen("keep-pro");
  }, [threeForThree?.keepProNoticeShownAt, threeForThreeSnapshot?.promotionExpiresAt, challengeClock, threeForThreePreview, subscription?.promotionalAccess]);
  useEffect(() => {
    if ((!liveOnboarding && !challengeActive) || !setupData?.answers) return;
    const answers = setupData.answers;
    const savedNextSession = typeof answers.nextSession === "string" ? new Date(answers.nextSession) : null;
    const savedSchedule = Array.isArray(answers.trainingSchedule)
      ? answers.trainingSchedule.map((value: string) => {
          const date = new Date(value);
          return Number.isNaN(date.getTime()) ? value : toLocalDateTime(date);
        })
      : undefined;
    setPreviewProfile((current) => ({
      ...current,
      playerName: current.playerName || user?.firstName || (typeof answers.firstName === "string" ? answers.firstName : undefined),
      trainingFrequency: current.trainingFrequency ?? (typeof answers.trainingDaysPerUnit === "number" ? answers.trainingDaysPerUnit : undefined),
      frequencyUnit: current.frequencyUnit ?? (answers.trainingPeriodUnit === "month" ? "month" : "week"),
      sessionLength: current.sessionLength ?? (typeof answers.sessionLengthMinutes === "number" ? answers.sessionLengthMinutes : undefined),
      nextSession: current.nextSession || (savedNextSession && !Number.isNaN(savedNextSession.getTime()) ? toLocalDateTime(savedNextSession) : undefined),
      trainingSchedule: current.trainingSchedule ?? savedSchedule,
    }));
    setDayTwoAnswers((current) => ({
      currentSituation: current.currentSituation || (typeof answers.currentSituation === "string" ? answers.currentSituation : ""),
      primaryGoal: current.primaryGoal || (typeof answers.primaryGoal === "string" ? answers.primaryGoal : ""),
      positions: current.positions.length ? current.positions : Array.isArray(answers.positions) ? answers.positions : [],
      skillRankings: readPlayerSkillRankings(answers.skillRankings),
      experienceYears: current.experienceYears || (answers.experienceYears === undefined ? "" : String(answers.experienceYears)),
    }));

    const baseline = answers.shootingBaseline;
    if (baseline?.threes && baseline?.midrange && baseline?.freeThrows) {
      setBaselineComplete(true);
      setBaselineResults({
        threes: String(baseline.threes.makes ?? 0),
        midrange: String(baseline.midrange.makes ?? 0),
        freeThrows: String(baseline.freeThrows.makes ?? 0),
      });
      const savedBaseline = onboardingBaselines.find((option) =>
        option.threes === baseline.threes.attempts &&
        option.midrange === baseline.midrange.attempts &&
        option.freeThrows === baseline.freeThrows.attempts,
      );
      if (savedBaseline) setBaselineId(savedBaseline.id);
    }
  }, [liveOnboarding, challengeActive, setupData, user?.firstName]);
  useEffect(() => {
    if (!liveOnboarding || setupData?.answers?.sevenDaySignupStage !== "journey") return;
    const saveTimer = window.setTimeout(() => {
      const nextSessionDate = previewProfile.nextSession ? new Date(previewProfile.nextSession) : null;
      const scheduleDates = previewProfile.trainingSchedule?.map((value) => new Date(value));
      const schedule = scheduleDates?.length === 7 && scheduleDates.every((date) => !Number.isNaN(date.getTime()))
        ? scheduleDates.map((date) => date.toISOString())
        : undefined;
      const answers = {
        ...(typeof previewProfile.trainingFrequency === "number" ? { trainingDaysPerUnit: previewProfile.trainingFrequency } : {}),
        trainingPeriodUnit: previewProfile.frequencyUnit ?? "week",
        ...(typeof previewProfile.sessionLength === "number" ? { sessionLengthMinutes: previewProfile.sessionLength } : {}),
        ...(nextSessionDate && !Number.isNaN(nextSessionDate.getTime()) ? { nextSession: nextSessionDate.toISOString() } : {}),
        ...(schedule ? { trainingSchedule: schedule } : {}),
      };
      void apiRequest("PUT", "/api/player-setup", { answers }).catch((error: Error) => {
        toast({ title: "Training plan not saved", description: error.message.replace(/^\d+:\s*/, ""), variant: "destructive" });
      });
    }, 500);
    return () => window.clearTimeout(saveTimer);
  }, [
    liveOnboarding,
    previewProfile.trainingFrequency,
    previewProfile.frequencyUnit,
    previewProfile.sessionLength,
    previewProfile.nextSession,
    previewProfile.trainingSchedule,
    setupData?.answers?.sevenDaySignupStage,
    toast,
  ]);
  const {
    data: drillLibrary = [],
    isLoading: drillLibraryLoading,
    isError: drillLibraryError,
    refetch: refetchDrillLibrary,
  } = useQuery<Drill[]>({
    queryKey: ["/api/drills"],
    enabled: !!user && !showProfileSetup,
    staleTime: 60 * 60_000,
  });
  const dailyDrillSuggestions = useMemo(() => selectDailyDrillSuggestions(
    drillLibrary,
    {
      userId: user?.id,
      positions: careerData?.positions ?? setupData?.answers?.positions,
      currentSituation: setupData?.answers?.currentSituation,
      experienceYears: setupData?.answers?.experienceYears,
      skillRankings: setupData?.answers?.skillRankings,
    },
    recommendationDay,
  ), [drillLibrary, user?.id, careerData?.positions, setupData, recommendationDay]);
  const { data: hubCoursePrograms = [], isLoading: hubCourseProgramsLoading } = useQuery<Program[]>({
    queryKey: ["/api/programs?contentType=course"],
    queryFn: async () => {
      const response = await nativeFetch("/api/programs?contentType=course", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load courses.");
      return response.json();
    },
    enabled: !!user && isEverydayHub,
    staleTime: 5 * 60_000,
  });
  const { data: courseAvailability, isFetching: courseAvailabilityFetching } = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    enabled: !!user && isEverydayHub,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const { data: hubCourseEnrollments = [], isLoading: hubCourseEnrollmentsLoading } = useQuery<HubCourseEnrollment[]>({
    queryKey: ["/api/programs/me"],
    enabled: !!user && isEverydayHub,
    staleTime: 60_000,
  });
  const activeCourseEnrollment = useMemo(() => hubCourseEnrollments
    .filter((enrollment) => enrollment.status === "active" && enrollment.program?.contentType === "course")
    .sort((a, b) => new Date(b.startedAt ?? 0).getTime() - new Date(a.startedAt ?? 0).getTime())[0] ?? null,
  [hubCourseEnrollments]);
  const preferredCourseProgram = useMemo(() => {
    if (activeCourseEnrollment?.program) return activeCourseEnrollment.program;
    const profileContext = [
      setupData?.answers?.skillRankings?.improveMost,
      setupData?.answers?.primaryGoal,
      setupData?.answers?.currentSituation,
    ].filter((value): value is string => typeof value === "string").join(" ").toLowerCase();
    const matchingCourse = hubCoursePrograms.find((program) =>
      (program.categoryTags ?? []).some((tag) => profileContext.includes(tag.replace(/-/g, " "))),
    );
    return matchingCourse ?? hubCoursePrograms.find((program) => program.isFeatured) ?? hubCoursePrograms[0] ?? null;
  }, [activeCourseEnrollment, hubCoursePrograms, setupData]);
  const selectedCourseSlug = preferredCourseProgram?.slug ?? null;
  const { data: hubCourseDetail, isLoading: hubCourseDetailLoading, refetch: refetchHubCourseDetail } = useQuery<HubCourseDetail>({
    queryKey: ["/api/programs", selectedCourseSlug],
    queryFn: async () => {
      if (!selectedCourseSlug) throw new Error("No course selected.");
      const response = await nativeFetch(`/api/programs/${encodeURIComponent(selectedCourseSlug)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load course details.");
      return response.json();
    },
    enabled: !!user && isEverydayHub && !!selectedCourseSlug,
    staleTime: 60_000,
  });
  const shootingCohortQuery = useShootingCohortQuery(!!user && isEverydayHub);
  const isShootingCohortMember = shootingCohortQuery.data?.application?.status === "active";
  const cohortMessagesQuery = useShootingCohortMessagesQuery(isShootingCohortMember);
  const cohortFounderVideosQuery = useShootingCohortFounderVideosQuery(isShootingCohortMember);
  const { data: cohortAssignmentsData } = useQuery<{ assignments?: HubCohortAssignment[] }>({
    queryKey: ["/api/custom-workout-requests"],
    enabled: isShootingCohortMember,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
  const { data: cohortSupportUnread } = useQuery<{ unreadCount: number }>({
    queryKey: ["/api/support/unread", "hub-shooting-cohort"],
    queryFn: async () => {
      const response = await nativeFetch("/api/support/unread", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load unread messages.");
      return response.json();
    },
    enabled: isShootingCohortMember,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
  const recentSavedWorkout = useMemo(() => personalWorkouts
    .filter((workout) => !workout.isAssigned)
    .slice()
    .sort((a, b) => new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() - new Date(a.updatedAt ?? a.createdAt ?? 0).getTime())[0] ?? null,
  [personalWorkouts]);
  const recentSavedWorkoutDetailQuery = useQuery<HubWorkoutDetail>({
    queryKey: ["/api/workouts", recentSavedWorkout?.id, "hub-preview"],
    queryFn: async () => {
      if (!recentSavedWorkout) throw new Error("No saved workout selected.");
      const response = await nativeFetch(`/api/workouts/${encodeURIComponent(recentSavedWorkout.id)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the saved workout preview.");
      return response.json();
    },
    enabled: !!user && isEverydayHub && !!recentSavedWorkout,
    staleTime: 60_000,
  });
  const hubGameInsightQuiz = useMemo(() => selectHubGameInsightQuiz({
    primaryGoal: typeof setupData?.answers?.primaryGoal === "string" ? setupData.answers.primaryGoal : null,
    currentSituation: typeof setupData?.answers?.currentSituation === "string" ? setupData.answers.currentSituation : null,
    skillRankings: setupData?.answers?.skillRankings,
  }), [setupData]);
  const coursePreview = useMemo(() => {
    if (courseAvailability?.available !== true || courseAvailabilityFetching) return null;
    const detail = hubCourseDetail;
    if (!detail || !selectedCourseSlug) return null;
    const courseEnrollment = detail.enrollment ?? activeCourseEnrollment;
    const currentDay = courseEnrollment?.currentDay ?? 1;
    const workoutItems = detail.items
      .filter((item) => item.itemType === "workout")
      .sort((a, b) => a.dayNumber - b.dayNumber || a.orderInDay - b.orderInDay);
    const workout = workoutItems.find((item) => item.dayNumber >= currentDay) ?? workoutItems[0];
    if (!workout) return null;
    const completions = new Set(detail.completions.map((completion) => completion.programItemId));
    const itemsByDay = new Map<number, ProgramItem[]>();
    detail.items.forEach((item) => itemsByDay.set(item.dayNumber, [...(itemsByDay.get(item.dayNumber) ?? []), item]));
    const completedDays = [...itemsByDay.entries()]
      .filter(([, dayItems]) => dayItems.length > 0 && dayItems.every((item) => completions.has(item.id)))
      .length;
    const totalDays = Math.max(1, ...itemsByDay.keys());
    const drillsById = new Map(drillLibrary.map((drill) => [drill.id, drill]));
    const workoutSpec = workout.workoutSpec ?? [];
    const seconds = workoutSpec.reduce((total, entry) => {
      const drill = entry.drillId ? drillsById.get(entry.drillId) : undefined;
      return total + (entry.durationSec ?? drill?.duration ?? 0);
    }, 0);
    const durationMinutes = seconds > 0
      ? Math.ceil(seconds / 60)
      : workout.estimatedMinutes ?? detail.program.estimatedMinutesPerDay ?? null;
    return {
      title: workout.title || detail.program.title,
      dayNumber: workout.dayNumber,
      totalDays,
      completedDays,
      durationMinutes,
      imageUrl: detail.program.coverImageUrl,
      route: courseEnrollment
        ? `/courses/${encodeURIComponent(selectedCourseSlug)}/today`
        : `/courses/${encodeURIComponent(selectedCourseSlug)}`,
    };
  }, [activeCourseEnrollment, courseAvailability?.available, courseAvailabilityFetching, drillLibrary, hubCourseDetail, selectedCourseSlug]);
  const cohortNextWorkout = useMemo(() => {
    const assignments = (cohortAssignmentsData?.assignments ?? [])
      .filter((assignment) => assignment.status === "assigned" && assignment.workout?.workout)
      .slice()
      .sort((a, b) => {
        const weekDifference = (a.cohortWeek ?? Number.MAX_SAFE_INTEGER) - (b.cohortWeek ?? Number.MAX_SAFE_INTEGER);
        return weekDifference || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    const assignment = assignments[0];
    const workout = assignment?.workout?.workout;
    if (!assignment || !workout) return null;
    return {
      title: workout.name,
      dayLabel: assignment.cohortDay || (assignment.cohortWeek ? `Week ${assignment.cohortWeek}` : "Next workout"),
      route: `/log?workoutId=${encodeURIComponent(workout.id || assignment.workoutId)}`,
      name: workout.name,
      description: workout.description,
      number: String(assignment.cohortWeek ?? 1),
      estimatedDuration: workout.estimatedDuration,
      drills: assignment.workout?.drills?.map((entry): WorkoutCoverDrill => ({
        defaultDuration: entry.defaultDuration,
        defaultSets: entry.defaultSets,
        defaultReps: entry.defaultReps,
        coachingNotes: entry.coachingNotes,
        drill: entry.drill,
      })) ?? [],
    };
  }, [cohortAssignmentsData?.assignments]);
  const latestCohortMessage = useMemo(() => (cohortMessagesQuery.data ?? [])
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ?? null,
  [cohortMessagesQuery.data]);
  const latestCohortFilm = useMemo(() => (cohortFounderVideosQuery.data ?? [])
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ?? null,
  [cohortFounderVideosQuery.data]);
  const dailyProWorkoutProfile = useMemo(() => {
    const answers = setupData?.answers;
    const sessionLength = Number(answers?.sessionLengthMinutes);
    return {
      userId: user?.id,
      positions: careerData?.positions ?? answers?.positions,
      currentSituation: typeof answers?.currentSituation === "string" ? answers.currentSituation : null,
      experienceYears: typeof answers?.experienceYears === "number" || typeof answers?.experienceYears === "string"
        ? answers.experienceYears
        : null,
      sessionLengthMinutes: Number.isFinite(sessionLength) ? sessionLength : null,
      skillRankings: answers?.skillRankings,
    };
  }, [user?.id, careerData?.positions, setupData]);
  const dailyProWorkout = useMemo(() => selectDailyProWorkout(
    drillLibrary,
    dailyProWorkoutProfile,
    recommendationDay,
  ), [drillLibrary, dailyProWorkoutProfile, recommendationDay]);
  const dailyProWorkoutDurationMinutes = dailyProWorkout.reduce(
    (total, drill) => {
      const estimatedSeconds = getEstimatedDrillDurationSeconds(drill);
      return total + (estimatedSeconds
        ? estimatedSeconds * (drill.category === "ball-handling" ? 1 : Math.max(1, drill.presetRounds?.length ?? 0)) / 60
        : 0);
    },
    0,
  );
  const dailyProWorkoutCardDrills = useMemo(() => dailyProWorkout.map((drill) => ({
    drill,
    defaultDuration: getEstimatedDrillDurationMinutes(drill),
    defaultSets: null,
    defaultReps: null,
  })), [dailyProWorkout]);
  const threeForThreeCoverDrills = useMemo(() => {
    const toCoverDrill = (drill: Drill): WorkoutCoverDrill => ({
      drill,
      defaultDuration: getEstimatedDrillDurationMinutes(drill),
      defaultSets: null,
      defaultReps: null,
    });
    const builderDrills = dailyDrillSuggestions.length > 0
      ? dailyDrillSuggestions
      : drillLibrary.slice(0, 3);
    const normalizeTitle = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, "");
    const baselineDrills = Object.values(SHOOTING_BASELINE_DRILL_TITLES).flatMap((title) => {
      const matches = drillLibrary.filter((candidate) => normalizeTitle(candidate.title) === normalizeTitle(title));
      const drill = matches.find((candidate) => candidate.userId == null) ?? matches[0];
      return drill ? [drill] : [];
    });
    return {
      baseline: baselineDrills.slice(0, 3).map(toCoverDrill),
      builder: builderDrills.slice(0, 3).map(toCoverDrill),
    };
  }, [dailyDrillSuggestions, drillLibrary]);
  const handOffThreeForThreeWorkout = (slot: "builder" | "personalized", mode: "track" | "complete") => {
    if (threeForThreePreview || !challengeActive) return;
    if (slot === "builder") {
      const params = new URLSearchParams({
        build: "1",
        fromStartChoice: "1",
        returnTo: "/hub",
        challengeSlot: "builder",
        mode,
      });
      navigate(`/drills?${params.toString()}`);
      return;
    }
    if (dailyProWorkout.length === 0) {
      toast({ title: "Personalized workout unavailable", description: "Try again after your workout recommendations load.", variant: "destructive" });
      return;
    }
    const params = new URLSearchParams({
      startDrills: dailyProWorkout.map((drill) => drill.id).join(","),
      mode,
      challengeSlot: "personalized",
    });
    navigate(`/log?${params.toString()}`);
  };
  const threeForThreeSection = challengeVisible && threeForThree ? (
    <section className="mt-2 flex items-center gap-2.5 px-1" data-testid="section-three-for-three-challenge" aria-label="3 for 3 workout progress">
      <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5" role="progressbar" aria-label={`${threeForThree.completedCount} of 3 challenge workouts complete`} aria-valuemin={0} aria-valuemax={3} aria-valuenow={threeForThree.completedCount}>
        {[0, 1, 2].map((step) => (
          <span key={step} className={`h-1.5 rounded-full transition-colors ${step < threeForThree.completedCount ? "bg-orange-500" : "bg-white/15"}`} />
        ))}
      </div>
      <span className="shrink-0 text-[9px] font-black uppercase tracking-wide text-zinc-300">{threeForThree.completedCount}/3 workouts</span>
      <span className={`inline-flex shrink-0 items-center gap-1 text-[9px] font-bold ${threeForThree.expired ? "text-zinc-500" : "text-orange-500"}`}>
        <Clock3 className="h-3 w-3" aria-hidden="true" />
        {threeForThree.expired ? "Ended" : challengeRemainingLabel}
      </span>
    </section>
  ) : challengeIsInitializing ? (
    <section className="mt-2 h-8 animate-pulse rounded-lg bg-white/[0.06]" aria-busy="true" aria-label="Loading your 3 for 3 Challenge">
    </section>
  ) : legacyChallengeEntry && threeForThreeError ? (
    <section className="mt-2 flex items-center justify-between gap-3 text-xs text-zinc-300" role="alert">
      <span>We couldn’t load your challenge progress.</span>
      <button type="button" onClick={() => void refetchThreeForThree()} className="font-bold text-orange-300 underline underline-offset-2">Try again</button>
    </section>
  ) : null;

  const saveDayTwoProfile = async () => {
    setDayTwoSaving(true);
    setDayTwoError("");
    const answers = {
      ...setupData?.answers,
      currentSituation: dayTwoAnswers.currentSituation,
      primaryGoal: dayTwoAnswers.primaryGoal,
      positions: dayTwoAnswers.positions,
      skillRankings: dayTwoAnswers.skillRankings,
      skillRoles: Object.values(dayTwoAnswers.skillRankings),
      experienceYears: Number(dayTwoAnswers.experienceYears),
      ...(liveOnboarding ? { leadMagnetOnboardingDay: 2 } : {}),
    };
    try {
      if (isSandboxPreview) {
        sessionStorage.setItem("playr1-onboarding-day2-profile", JSON.stringify(answers));
      } else {
        await apiRequest("PUT", "/api/player-setup", { answers });
        await queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
        await queryClient.invalidateQueries({ queryKey: ["/api/career"] });
      }
      if (dayTwoProfileStep) {
        navigate(liveOnboarding ? "/hub?onboarding=7day&day=2" : "/admin/onboarding-preview?page=day2");
      }
    } catch {
      setDayTwoError("We couldn't save your profile yet. Please try again.");
    } finally {
      setDayTwoSaving(false);
    }
  };

  const finishSevenDayJourney = async () => {
    setJourneyFinishError("");
    try {
      await apiRequest("PUT", "/api/player-setup", {
        answers: {
          leadMagnetOnboardingDay: 7,
          leadMagnetOnboardingComplete: true,
          sevenDaySignupStage: "complete",
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
      navigate("/hub");
    } catch {
      setJourneyFinishError("We couldn't finish the introduction. Please try again.");
    }
  };

  const firstName = user?.firstName;
  const profileAvatarUrl = getObjectUrl(user?.profileImageUrl);
  const greetText = greeting(firstName);
  const streak = weeklyGoalStreak?.currentStreak ?? 0;
  const totalSessions = overview?.totalSessions ?? 0;
  const totalMinutes = overview?.totalMinutes ?? 0;
  const activeDays = monthlyStats?.filter((day) => day.sessions > 0).length ?? 0;
  const maxDailyMinutes = Math.max(...(weeklyStats?.map((day) => day.minutes) ?? [0]), 1);
  const maxDailySessions = Math.max(...(weeklyStats?.map((day) => day.sessions) ?? [0]), 1);
  const trendTotals = monthlyTrends?.reduce((totals, day) => ({
    shotsMade: totals.shotsMade + day.shotsMade,
    shotsAttempted: totals.shotsAttempted + day.shotsAttempted,
    threesMade: totals.threesMade + day.threesMade,
    threesAttempted: totals.threesAttempted + day.threesAttempted,
    freeThrowsMade: totals.freeThrowsMade + day.freeThrowsMade,
    freeThrowsAttempted: totals.freeThrowsAttempted + day.freeThrowsAttempted,
    layupsMade: totals.layupsMade + day.layupsMade,
    layupsAttempted: totals.layupsAttempted + day.layupsAttempted,
    midRangeMade: totals.midRangeMade + day.midRangeMade,
    midRangeAttempted: totals.midRangeAttempted + day.midRangeAttempted,
  }), {
    shotsMade: 0,
    shotsAttempted: 0,
    threesMade: 0,
    threesAttempted: 0,
    freeThrowsMade: 0,
    freeThrowsAttempted: 0,
    layupsMade: 0,
    layupsAttempted: 0,
    midRangeMade: 0,
    midRangeAttempted: 0,
  }) ?? {
    shotsMade: 0,
    shotsAttempted: 0,
    threesMade: 0,
    threesAttempted: 0,
    freeThrowsMade: 0,
    freeThrowsAttempted: 0,
    layupsMade: 0,
    layupsAttempted: 0,
    midRangeMade: 0,
    midRangeAttempted: 0,
  };
  const categoryStatsByKey = new Map((monthlyCategoryStats ?? []).map((stat) => [stat.category, stat]));
  const [statOrder, setStatOrder] = useState<HubStatOrder>(() => readHubStatOrder());
  const [activeGroup, setActiveGroup] = useState(0);
  const [activeStatIndexes, setActiveStatIndexes] = useState<[number, number, number]>([0, 0, 0]);

  useEffect(() => {
    localStorage.setItem(HUB_STAT_STORAGE_KEY, JSON.stringify(statOrder));
  }, [statOrder]);

  const formatMinutes = (minutes: number) => minutes >= 60
    ? `${Math.round((minutes / 60) * 10) / 10}h`
    : `${minutes}m`;
  const percentage = (made: number, attempted: number) => attempted > 0 ? Math.round((made / attempted) * 100) : 0;
  const categoryStatValue = (category: string, field: "minutes" | "sessions") =>
    categoryStatsByKey.get(category)?.[field] ?? 0;
  const rawStatValues: Partial<Record<HubStatKey, number>> = {
    totalDrills: totalSessions,
    workoutsCompleted: dashboardTraining?.workoutsCompleted ?? 0,
    streak,
    activeDays,
    hoursTrained: Math.round((totalMinutes / 60) * 10) / 10,
    shotsMade: trendTotals.shotsMade,
    shotsAttempted: trendTotals.shotsAttempted,
    threePointersMade: trendTotals.threesMade,
    threePointersAttempted: trendTotals.threesAttempted,
    freeThrowsMade: trendTotals.freeThrowsMade,
    freeThrowsAttempted: trendTotals.freeThrowsAttempted,
    midRangeMade: trendTotals.midRangeMade,
    midRangeAttempted: trendTotals.midRangeAttempted,
    layupsMade: trendTotals.layupsMade,
    layupsAttempted: trendTotals.layupsAttempted,
    threePointPct: percentage(trendTotals.threesMade, trendTotals.threesAttempted),
    freeThrowPct: percentage(trendTotals.freeThrowsMade, trendTotals.freeThrowsAttempted),
    midRangePct: percentage(trendTotals.midRangeMade, trendTotals.midRangeAttempted),
    layupPct: percentage(trendTotals.layupsMade, trendTotals.layupsAttempted),
    fgPct: dashboardTraining?.fgPct ?? percentage(trendTotals.shotsMade, trendTotals.shotsAttempted),
    conditioningTime: categoryStatValue("workouts", "minutes"),
    ballHandlingMinutes: categoryStatValue("ball-handling", "minutes"),
    ballHandlingDrills: categoryStatValue("ball-handling", "sessions"),
    finishingMinutes: categoryStatValue("finishing", "minutes"),
    finishingDrills: categoryStatValue("finishing", "sessions"),
    defenseMinutes: categoryStatValue("defense", "minutes"),
    defenseDrills: categoryStatValue("defense", "sessions"),
    shootingMinutes: categoryStatValue("shooting", "minutes"),
    shootingDrills: categoryStatValue("shooting", "sessions"),
    passingMinutes: categoryStatValue("passing", "minutes"),
    passingDrills: categoryStatValue("passing", "sessions"),
    basketballIqMinutes: categoryStatValue("basketball-iq", "minutes"),
    basketballIqDrills: categoryStatValue("basketball-iq", "sessions"),
    filmSessionMinutes: categoryStatValue("film-session", "minutes"),
    filmSessionDrills: categoryStatValue("film-session", "sessions"),
    workoutsMinutes: categoryStatValue("workouts", "minutes"),
    workoutsDrills: categoryStatValue("workouts", "sessions"),
  };
  const formatStatValue = (key: HubStatKey, value: number) => {
    if (key === "hoursTrained") return `${value}h`;
    if (key === "conditioningTime" || key.endsWith("Minutes")) return formatMinutes(value);
    if (key.endsWith("Pct")) return `${value}%`;
    return `${value}`;
  };
  const iconForStat = (key: HubStatKey) => {
    if (key === "streak") return Flame;
    if (key.endsWith("Minutes") || key === "hoursTrained" || key === "conditioningTime") return Clock3;
    if (key.includes("Drills") || key === "totalDrills" || key === "workoutsCompleted") return Dumbbell;
    if (key.includes("Pct")) return Target;
    return Target;
  };
  const recapMetrics: Record<HubStatKey, {
    key: HubStatKey;
    label: string;
    valueLabel: string;
    detail: string;
    icon: typeof Flame;
    tabClass: string;
    iconClass: string;
    glowClass: string;
    glowColor: string;
    barValue: (day: WeeklyStatPoint) => number;
  }> = Object.fromEntries(HUB_STAT_DEFINITIONS.map((definition) => {
    const key = definition.key;
    const rawValue = rawStatValues[key] ?? 0;
    const accent = HUB_STAT_ACCENTS[key];
    const Icon = iconForStat(key);
    const isWorkload = key === "hoursTrained" || key === "conditioningTime" || key.endsWith("Minutes");
    return [key, {
      key,
      label: definition.label,
      valueLabel: formatStatValue(key, rawValue),
      detail: definition.description,
      icon: Icon,
      tabClass: `${accent.cardClass} ${accent.textClass}`,
      iconClass: `${accent.cardClass} ${accent.textClass}`,
      glowClass: accent.cardClass.replace("border-", "from-").replace(/ bg-[^ ]+/, " via-transparent"),
      glowColor: HUB_STAT_GLOW_COLORS[key] ?? "#f97316",
      barValue: (day: WeeklyStatPoint) => isWorkload
        ? day.minutes / maxDailyMinutes
        : (key === "totalDrills" || key.endsWith("Drills") ? day.sessions / maxDailySessions : day.sessions > 0 ? 1 : 0.08),
    }];
  })) as Record<HubStatKey, {
    key: HubStatKey;
    label: string;
    valueLabel: string;
    detail: string;
    icon: typeof Flame;
    tabClass: string;
    iconClass: string;
    glowClass: string;
    glowColor: string;
    barValue: (day: WeeklyStatPoint) => number;
  }>;
  const statPages = [0, 1, 2].map((page) => statOrder.slice(page * 3, page * 3 + 3));
  const activePage = statPages[activeGroup] ?? statPages[0];
  const activeStatIndex = activeStatIndexes[activeGroup] ?? 0;
  const activeRecap = activePage[activeStatIndex] ?? activePage[0] ?? "streak";
  const activeRecapMetric = recapMetrics[activeRecap] ?? recapMetrics.streak;
  const ActiveRecapIcon = activeRecapMetric.icon;
  const selectStat = (statIndex: number) => {
    setActiveStatIndexes((current) => {
      const next = [...current] as [number, number, number];
      next[activeGroup] = statIndex;
      return next;
    });
  };
  const cycleRecapGroup = (direction: 1 | -1) => {
    setActiveGroup((current) => (current + direction + statPages.length) % statPages.length);
  };

  const weeklyRecapSection = (
    <section className="space-y-3" data-testid="card-progress-preview">
      <div className="flex items-end justify-between">
        <button
            type="button"
            onClick={() => navigate("/progress?from=hub")}
            className="group flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-orange-400 transition hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-sm"
            data-testid="button-view-progress"
          >
            Full dashboard
            <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </button>
      </div>
      {overviewLoading || weeklyStatsLoading || monthlyStatsLoading || dashboardTrainingLoading || monthlyCategoryStatsLoading || monthlyTrendsLoading ? (
        <div className="space-y-2.5" aria-label="Loading weekly recap">
          <Skeleton className="h-[164px] rounded-2xl" data-testid="hub-recap-loading" />
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((slot) => (
              <Skeleton key={slot} className="h-[68px] rounded-xl" data-testid={`hub-stat-slot-${slot}-loading`} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div
            className={`relative overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 p-4 ${
              activeRecap === "streak" ? "ring-1 ring-orange-500/40" : ""
            }`}
            aria-live="polite"
            data-testid="card-active-weekly-recap"
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{ background: `linear-gradient(135deg, ${activeRecapMetric.glowColor} 0%, transparent 62%)` }}
            />
            <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/[0.03] blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${activeRecapMetric.iconClass}`}>
                  <ActiveRecapIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                    {activeRecap === "streak" ? "YOUR DAILY ANCHOR" : activeRecapMetric.label}
                  </p>
                  <p className="mt-1 text-xs text-zinc-300">{activeRecapMetric.detail}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => cycleRecapGroup(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-950/60 text-zinc-400 transition hover:border-zinc-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  aria-label="Show previous stat group"
                  data-testid="button-previous-weekly-recap"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleRecapGroup(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-950/60 text-zinc-400 transition hover:border-zinc-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  aria-label="Show next stat group"
                  data-testid="button-next-weekly-recap"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="relative mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-4xl font-black leading-none text-white">
                  {activeRecapMetric.valueLabel}
                </p>
                <p className="mt-2 text-[11px] font-medium text-zinc-500">Choose a stat below or switch groups with the arrows.</p>
              </div>
              <div className="flex h-11 items-end gap-1" aria-label="Seven day activity">
                {(weeklyStats ?? []).map((day) => (
                  <span
                    key={day.date}
                    className={`w-1.5 rounded-full ${activeRecapMetric.iconClass.split(" ").find((token) => token.startsWith("bg-")) ?? "bg-orange-500/70"}`}
                    style={{ height: `${Math.max(6, Math.round(activeRecapMetric.barValue(day) * 40))}px` }}
                    title={`${day.date}: ${day.sessions} ${day.sessions === 1 ? "session" : "sessions"}, ${day.minutes} min`}
                  />
                ))}
              </div>
            </div>
            <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-500">
              <span>{activeRecap === "streak" ? "Keep the run alive" : "7-day activity"}</span>
              <span>Group {activeGroup + 1} of {statPages.length}</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Training Snapshot</p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-600">Past month</p>
          </div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={`Stats in group ${activeGroup + 1}`}>
            {activePage.map((statKey, statIndex) => {
              const groupMetric = recapMetrics[statKey] ?? recapMetrics.streak;
              const GroupMetricIcon = groupMetric.icon;
              const isActive = statIndex === activeStatIndex;
              return (
                <button
                    key={statKey}
                    type="button"
                    onClick={() => selectStat(statIndex)}
                    aria-pressed={isActive}
                    aria-label={`Show ${groupMetric.label}`}
                    className={`min-w-0 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                      isActive ? `${groupMetric.tabClass} border-zinc-500` : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500"
                    }`}
                    data-testid={`hub-stat-slot-${statIndex}`}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <GroupMetricIcon className="h-3.5 w-3.5 shrink-0" />
                      {isActive && <span className="text-[8px] font-bold uppercase tracking-wider text-orange-300">Selected</span>}
                    </span>
                    <span className="mt-1.5 block truncate text-base font-black leading-none text-white">{groupMetric.valueLabel}</span>
                    <span className="mt-1 block truncate text-[9px] uppercase tracking-wide text-zinc-500">{groupMetric.label}</span>
                  </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );

  const coachPrompt = getDailyCoachPrompt(recommendationDay);
  const hubTodaySlides = useMemo<HubTodaySlide[]>(() => {
    const status = shootingCohortQuery.data?.application?.status;
    const statusLabel = status === "active"
      ? "Active member"
      : status === "needs_review"
        ? "Application under review"
        : status === "invited"
          ? "Invitation ready"
          : status === "waitlisted"
            ? "On the waitlist"
            : status
              ? "Explore the cohort"
              : null;
    return [
      { id: "coach-p-prompt", type: "coach-prompt", prompt: coachPrompt },
      {
        id: "quick-start",
        type: "quick-start",
        fallbackWorkout: !recentSavedWorkout && !personalWorkoutsLoading && !workoutLibraryLoading && fallbackCatalogWorkout
          ? {
              id: fallbackCatalogWorkout.workout.id,
              name: fallbackCatalogWorkout.workout.name,
              estimatedDuration: fallbackCatalogWorkout.workout.estimatedDuration,
              drillCount: fallbackCatalogWorkout.drills.length,
            }
          : null,
        recentWorkout: recentSavedWorkout
          ? {
              id: recentSavedWorkout.id,
              name: recentSavedWorkout.name,
              description: recentSavedWorkout.description,
              estimatedDuration: recentSavedWorkout.estimatedDuration,
              number: "1",
              coverDrills: recentSavedWorkoutDetailQuery.data?.drills?.map((entry): WorkoutCoverDrill => ({
                defaultDuration: entry.defaultDuration,
                defaultSets: entry.defaultSets,
                defaultReps: entry.defaultReps,
                coachingNotes: entry.coachingNotes,
                drill: entry.drill,
              })) ?? [],
            }
          : null,
      },
      { id: "game-insights", type: "game-insights", quiz: hubGameInsightQuiz },
      { id: "courses", type: "courses", course: coursePreview, comingSoon: courseAvailability?.available !== true || courseAvailabilityFetching },
      {
        id: "shooting-cohort",
        type: "shooting-cohort",
        cohort: {
          status: statusLabel,
          nextWorkout: cohortNextWorkout,
          unreadMessageCount: cohortSupportUnread?.unreadCount ?? 0,
          latestMessage: latestCohortMessage ? {
            content: latestCohortMessage.content,
            displayName: latestCohortMessage.displayName,
            createdAt: latestCohortMessage.createdAt,
          } : null,
          latestFilm: latestCohortFilm ? {
            title: latestCohortFilm.title,
            message: latestCohortFilm.message,
            mediaUrl: latestCohortFilm.mediaUrl,
            youtubeId: latestCohortFilm.youtubeId,
            createdAt: latestCohortFilm.createdAt,
            hasFeedback: false,
          } : null,
          route: "/shooting-cohort",
        },
      },
    ];
  }, [
    coachPrompt,
    cohortNextWorkout,
    cohortSupportUnread?.unreadCount,
    coursePreview,
    courseAvailability?.available,
    courseAvailabilityFetching,
    fallbackCatalogWorkout,
    hubGameInsightQuiz,
    latestCohortFilm,
    latestCohortMessage,
    recentSavedWorkout,
    recentSavedWorkoutDetailQuery.data,
    personalWorkoutsLoading,
    workoutLibraryLoading,
    shootingCohortQuery.data?.application?.status,
  ]);
  const defaultHubTodaySlideId = "quick-start";
  const sendHubCoachReply = (message: string) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    try {
      sessionStorage.setItem("playr1-onboarding-coach-message", trimmed);
      navigate("/coach-p?onboardingMessage=1");
    } catch {
      navigate(`/coach-p?onboardingMessage=1&message=${encodeURIComponent(trimmed)}`);
    }
  };
  const openHubGameInsight = (quizId: string, answerId: string) => {
    try {
      const firstAnswer: LeadMagnetAnswers = quizId === "footwork-open-shots" ? { q2: answerId } : { q1: answerId };
      writeLeadMagnetDraft(quizId as LeadMagnetId, firstAnswer, "hub-start");
    } catch {
      // Continue to the quiz even if local draft storage is unavailable.
    }
    navigate(`/lead-magnets/${encodeURIComponent(quizId)}`);
  };
  const startPlayerBlueprint = () => {
    const profileAnswers = {
      currentSituation: dayTwoAnswers.currentSituation || "Not provided",
      primaryGoal: dayTwoAnswers.primaryGoal || "Not provided",
      positions: dayTwoAnswers.positions,
      experienceYears: dayTwoAnswers.experienceYears || "Not provided",
      skillRankings: dayTwoAnswers.skillRankings,
      trainingDaysPerPeriod: previewProfile.trainingFrequency ?? previewProfile.trainingDays ?? null,
      frequencyUnit: previewProfile.frequencyUnit ?? "week",
      sessionLengthMinutes: previewProfile.sessionLength ?? null,
    };
    const profileInsightContext = {
      profile: profileAnswers,
      baseline: baselineComplete
        ? {
            completed: true,
            threes: { makes: Number(baselineResults.threes), attempts: selectedBaseline.threes },
            midrange: { makes: Number(baselineResults.midrange), attempts: selectedBaseline.midrange },
            freeThrows: { makes: Number(baselineResults.freeThrows), attempts: selectedBaseline.freeThrows },
          }
        : { completed: false },
    };
    try {
      sessionStorage.setItem("playr1-coach-player-blueprint-context", JSON.stringify(profileInsightContext));
    } catch {
      // Coach P still has the saved account profile if this local context is unavailable.
    }
    navigate("/coach-p?onboardingBlueprint=1");
  };
  const sendDayTwoCoachMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = dayTwoCoachDraft.trim();
    if (!message) return;
    try {
      sessionStorage.setItem("playr1-onboarding-coach-message", message);
      navigate("/coach-p?onboardingMessage=1");
    } catch {
      navigate(`/coach-p?onboardingMessage=1&message=${encodeURIComponent(message)}`);
    }
    setDayTwoCoachDraft("");
  };

  const customDrillsSection = (
    <section
      className="space-y-3"
      data-testid="section-custom-drills"
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Custom Drills</p>
          <h2 className="mt-1 text-lg font-black text-white">Today’s picks for you.</h2>
        </div>
        <span className="shrink-0 pb-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">New picks daily</span>
      </div>
      {drillLibraryLoading ? (
        <div className="grid grid-cols-3 gap-2" aria-label="Loading suggested drills">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-[154px] rounded-xl" data-testid={`suggested-drill-loading-${item}`} />
          ))}
        </div>
      ) : drillLibraryError ? (
        <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-zinc-400" role="status">
          Suggested drills are unavailable right now.
        </p>
      ) : dailyDrillSuggestions.length > 0 ? (
        <div className="grid grid-cols-3 gap-2" data-testid="suggested-drills-row">
          {dailyDrillSuggestions.slice(0, 3).map((drill, index) => (
            <div key={drill.id} className="h-full min-w-0" data-testid={`button-suggested-drill-${index + 1}`}>
              <DrillCard drill={drill} viewMode="grid" hubFeatured />
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-zinc-400" role="status">
          No drills are available to suggest yet.
        </p>
      )}
    </section>
  );

  const everydaySuggestedTrainingSection = (
    <section className="min-h-0" data-testid="section-everyday-suggested-training">
      <div className="grid grid-cols-2 items-start gap-3">
        {challengeVisible ? (
          <section className="min-w-0 space-y-2" data-testid="section-three-for-three-profile-baseline">
            <h2 className="font-heading text-[11px] font-black uppercase tracking-[0.16em] text-zinc-400">
              {threeForThree?.profileCompleted ? "Suggested Drills" : "Your Setup"}
            </h2>
            {threeForThree?.profileCompleted ? (
              drillLibraryLoading ? (
                <div className="grid aspect-[0.65/1] grid-rows-2 gap-2" aria-label="Loading suggested drills">
                  {[0, 1].map((item) => <Skeleton key={item} className="h-full rounded-xl" />)}
                </div>
              ) : drillLibraryError ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-3 text-center" role="status">
                  <p className="text-xs text-zinc-400">Suggested drills are unavailable.</p>
                  <button type="button" onClick={() => void refetchDrillLibrary()} className="mt-1.5 text-xs font-bold text-orange-300 hover:text-orange-200">Try again</button>
                </div>
              ) : dailyDrillSuggestions.length > 0 ? (
                <div className="grid aspect-[0.65/1] grid-rows-2 gap-2" data-testid="three-for-three-setup-cards">
                  {dailyDrillSuggestions.slice(0, 2).map((drill) => (
                    <DrillCard key={drill.id} drill={drill} viewMode="grid" hubCompact />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-3 text-xs text-zinc-400" role="status">No drills are available yet.</p>
              )
            ) : (
              <div className="flex flex-col gap-2" data-testid="three-for-three-setup-cards">
                <ThreeForThreeProfileAction
                  completed={false}
                  disabled={threeForThreePreview}
                  onClick={() => navigate(`/profile/edit?returnTo=${encodeURIComponent("/hub")}`)}
                />
                {drillLibraryLoading ? (
                  <Skeleton className="h-[124px] rounded-xl" aria-label="Loading suggested drill" />
                ) : drillLibraryError ? (
                  <div className="flex h-[124px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 text-center text-[10px] text-zinc-400" role="status">
                    Suggested drill unavailable
                  </div>
                ) : dailyDrillSuggestions[0] ? (
                  <div className="h-[124px]">
                    <DrillCard drill={dailyDrillSuggestions[0]} viewMode="grid" hubCompact />
                  </div>
                ) : (
                  <div className="flex h-[124px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 px-2 text-center text-[10px] text-zinc-400" role="status">
                    No suggested drill yet
                  </div>
                )}
              </div>
            )}
          </section>
        ) : (
          <section className="min-w-0 space-y-2" data-testid="section-everyday-custom-drills">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[11px] font-black uppercase tracking-[0.16em] text-zinc-400">Custom Drills</h2>
            </div>
            {drillLibraryLoading ? (
              <div className="grid aspect-[0.65/1] grid-rows-2 gap-2" aria-label="Loading suggested drills">
                {[0, 1].map((item) => <Skeleton key={item} className="h-full rounded-xl" />)}
              </div>
            ) : drillLibraryError ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-3 text-center">
                <p className="text-xs text-zinc-400">Custom drills are unavailable.</p>
                <button type="button" onClick={() => void refetchDrillLibrary()} className="mt-1.5 text-xs font-bold text-orange-300 hover:text-orange-200">Try again</button>
              </div>
            ) : dailyDrillSuggestions.length > 0 ? (
              <div className="grid aspect-[0.65/1] grid-rows-2 gap-2" data-testid="everyday-suggested-drills">
                {dailyDrillSuggestions.slice(0, 2).map((drill) => <DrillCard key={drill.id} drill={drill} viewMode="grid" hubCompact />)}
              </div>
            ) : (
              <p className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-3 text-xs text-zinc-400" role="status">No drills are available yet.</p>
            )}
          </section>
        )}

        <section className="flex min-w-0 flex-col space-y-2" data-testid="section-everyday-custom-workout">
          <h2 className="font-heading text-[11px] font-black uppercase tracking-[0.16em] text-zinc-400">{challengeVisible ? "Suggested Workout" : "Custom Workout"}</h2>
          {challengeVisible && threeForThree ? (
            threeForThree.expired ? (
              <div className="flex aspect-[3/4] flex-col justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3" data-testid="card-hub-three-for-three-suggested">
                <CheckCircle2 className="h-6 w-6 text-emerald-300" />
                <p className="mt-3 font-heading text-sm font-black uppercase text-white">Challenge ended</p>
                <p className="mt-1 text-[10px] leading-relaxed text-zinc-400">Your regular Hub is ready.</p>
              </div>
            ) : currentThreeForThreeWorkout === "personalized" ? (
              drillLibraryLoading || playerSetupLoading ? (
                <Skeleton className="aspect-[3/4] w-full rounded-xl" aria-label="Building suggested workout" />
              ) : dailyProWorkoutCardDrills.length ? (
                <WorkoutPreviewCard
                  name="Workout 3 · Personalized"
                  description="A profile-based session. Suggested mode: Quick Complete."
                  number="03"
                  estimatedDuration={dailyProWorkoutDurationMinutes}
                  drills={dailyProWorkoutCardDrills}
                  articleTestId="card-hub-three-for-three-suggested"
                  startTestId="button-hub-start-three-for-three-suggested"
                  startAriaLabel="Start the personalized 3 for 3 workout"
                  startLabel="Start Workout 3"
                  detailsLabel="Profile-based workout · Quick Complete"
                  onStart={() => handOffThreeForThreeWorkout("personalized", "complete")}
                />
              ) : (
                <div className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-white/[0.025] p-3 text-center">
                  <p className="text-xs font-semibold text-zinc-300">Personalized workout unavailable.</p>
                  <button type="button" onClick={() => void refetchDrillLibrary()} className="text-xs font-bold text-orange-300 hover:text-orange-200">Try again</button>
                </div>
              )
            ) : currentThreeForThreeWorkout ? (
              drillLibraryLoading ? (
                <Skeleton className="aspect-[3/4] w-full rounded-xl" aria-label="Loading drills from the library" />
              ) : (
                <WorkoutPreviewCard
                  name={currentThreeForThreeWorkout === "baseline" ? "Shooting Baseline" : "Build a Workout"}
                  description={currentThreeForThreeWorkout === "baseline"
                    ? "Shoot each group, record your makes, and save your starting percentages."
                    : "Choose drills for a session that fits your goals. Suggested mode: Complete."}
                  number={currentThreeForThreeWorkout === "baseline" ? "01" : "02"}
                  drills={currentThreeForThreeWorkout === "baseline"
                    ? threeForThreeCoverDrills.baseline
                    : threeForThreeCoverDrills.builder}
                  detailsLabel={currentThreeForThreeWorkout === "baseline"
                    ? `${selectedBaseline.name} · ${baselineTotal} total shots · Track`
                    : "Workout builder · Complete"}
                  emptyMessage={currentThreeForThreeWorkout === "baseline" ? "SHOOTING TEST · TRACK MODE" : "CHOOSE YOUR DRILLS · COMPLETE MODE"}
                  articleTestId="card-hub-three-for-three-suggested"
                  startTestId="button-hub-start-three-for-three-suggested"
                  startAriaLabel={currentThreeForThreeWorkout === "baseline" ? "Start the shooting baseline" : "Build the 3 for 3 workout"}
                  startLabel={currentThreeForThreeWorkout === "baseline" ? "Start Workout 1" : "Start Workout 2"}
                  onStart={() => currentThreeForThreeWorkout === "baseline"
                    ? setBaselinePickerOpen(true)
                    : handOffThreeForThreeWorkout("builder", "complete")}
                />
              )
            ) : null
          ) : drillLibraryLoading || playerSetupLoading || subscriptionLoading ? (
            <Skeleton className="aspect-[3/4] w-full rounded-xl" aria-label="Building custom workout" />
          ) : dailyProWorkoutCardDrills.length ? (
            <WorkoutPreviewCard
              name="Custom Workout"
              description="A profile-based session built from the Pro workout catalog."
              number="01"
              estimatedDuration={dailyProWorkoutDurationMinutes}
              drills={dailyProWorkoutCardDrills}
              articleTestId="card-hub-daily-custom-workout"
              startTestId={isProUser ? "button-hub-start-daily-custom-workout" : "button-hub-unlock-daily-custom-workout"}
              startAriaLabel={isProUser ? "Start custom workout" : "Unlock the personalized custom workout with PLAYR1 Pro"}
              startLabel={isProUser ? undefined : "Unlock with Pro"}
              startIcon={isProUser ? undefined : <LockKeyhole className="h-3 w-3" aria-hidden="true" />}
              coverOverlay={!isProUser ? (
                <div className="hub-workout-lock-fade pointer-events-none absolute inset-x-0 bottom-0 top-[34%] flex items-center justify-center overflow-hidden" data-testid="overlay-hub-daily-custom-workout-locked" aria-hidden="true">
                  <span className="relative z-10 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/85 px-2.5 py-1.5 text-[8px] font-black uppercase tracking-[0.12em] text-white shadow-lg">PLAYR1 Pro</span>
                </div>
              ) : undefined}
              onStart={() => {
                if (!isProUser) {
                  openProOffer("Pro Workout Builder");
                  return;
                }
                navigate(`/log?startDrills=${encodeURIComponent(dailyProWorkout.map((drill) => drill.id).join(","))}`);
              }}
            />
          ) : (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-white/[0.025] p-3 text-center">
              <p className="text-xs font-semibold text-zinc-300">Custom workout unavailable.</p>
              {isProUser ? (
                <button type="button" onClick={() => navigate("/drills?build=pro")} className="text-xs font-bold text-orange-300 hover:text-orange-200">Open the workout builder</button>
              ) : (
                <button type="button" onClick={() => openProOffer("Pro Workout Builder")} className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300 hover:text-orange-200">
                  <LockKeyhole className="h-3 w-3" aria-hidden="true" /> Preview PLAYR1 Pro
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </section>
  );

  return (
    <div className={fitOnboardingHub || fitOnboardingDayTwo || fitOnboardingDayThree || fitOnboardingDayFour || fitOnboardingDayFive || fitOnboardingDaySix || fitOnboardingDaySeven
      ? "flex h-[100dvh] flex-col overflow-hidden bg-background pb-[calc(5rem+env(safe-area-inset-bottom,0px))]"
      : onboardingPreview
        ? "min-h-full bg-background pb-[calc(5rem+env(safe-area-inset-bottom,0px))]"
        : isEverydayHub
          ? "flex h-full min-h-0 flex-col overflow-hidden bg-background"
          : "min-h-full bg-background pb-6"}>
      {/* Greeting Header */}
      <div className={`shrink-0 px-5 pb-0 ${isEverydayHub ? "pt-3" : "pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]"}`}>
        {isSandboxPreview && <OnboardingPreviewMenu page={threeForThreePreview ? threeForThreePreviewPage as any : dayTwoProfileStep ? "player-profile" : previewDay === 7 ? "day7-hub" : previewDay === 6 ? "day6-hub" : previewDay === 5 ? "day5-hub" : previewDay === 4 ? "day4-hub" : previewDay === 3 ? "day3" : previewDay === 2 ? "day2" : "hub"} showFeedback />}
        {import.meta.env.DEV && SHOW_HUB_DEV_TEST_TOOLS && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-amber-500/35 bg-amber-500/[0.06] px-3 py-2" data-testid="hub-test-view-toggle">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">Test tools · development only</span>
              <button
                type="button"
                onClick={() => navigate("/coach-p?welcomeWorkout=1")}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[10px] font-bold text-amber-200 transition hover:bg-amber-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                data-testid="button-test-welcome-workout"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Test welcome chat
              </button>
            </div>
            <div className="inline-flex rounded-lg border border-white/10 bg-black/30 p-0.5" role="group" aria-label="Hub view for testing">
              {([
                ["onboarding", "Onboarding"],
                ["everyday", "Everyday"],
              ] as const).map(([view, label]) => {
                const isSelected = testHubView === view
                  || (testHubView === null && profileIncomplete === (view === "onboarding"));
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => setTestHubView(view)}
                    aria-pressed={isSelected}
                    className={`rounded-md px-2.5 py-1.5 text-[10px] font-bold transition ${
                      isSelected ? "bg-orange-500 text-black" : "text-zinc-400 hover:text-white"
                    }`}
                    data-testid={`button-hub-test-view-${view}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-12 w-12 shrink-0 rounded-full border border-white/70 bg-white/5 p-[2px] shadow-[0_0_8px_rgba(255,255,255,0.45),0_0_18px_rgba(255,255,255,0.18)]">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-zinc-900">
                {profileAvatarUrl
                  ? <img src={profileAvatarUrl} alt="" className="h-full w-full object-cover" />
                  : <span className="text-sm font-black text-zinc-200">{(onboardingPreview ? previewProfile.playerName : firstName)?.slice(0, 1)?.toUpperCase() || <UserRound className="h-5 w-5 text-zinc-400" />}</span>}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-zinc-400 text-sm">{formatDate()}</p>
              <h1 className="mt-0.5 max-w-full truncate text-xl font-bold leading-tight text-white sm:text-2xl">
                {onboardingPreview && previewProfile.playerName ? `Welcome, ${firstNameOnly(previewProfile.playerName)}` : greetText}
              </h1>
            </div>
          </div>
          {!onboardingPreview && !showProfileSetup && streak >= 0 && (
            <TrainingStreakIndicator
              streak={streak}
              longestStreak={weeklyGoalStreak?.longestStreak ?? 0}
              workoutsThisWeek={weeklyGoalStreak?.workoutsThisWeek ?? 0}
              weeklyTarget={weeklyGoalStreak?.weeklyTarget ?? 1}
              goalMetThisWeek={weeklyGoalStreak?.goalMetThisWeek ?? false}
              isLoaded={Boolean(weeklyGoalStreak)}
            />
          )}
        </div>
        {threeForThreeSection}
        {onboardingPreview && !threeForThreePreview && (
          <div className="mt-2" data-testid="onboarding-day-progress">
              <div className="hidden">
              <div className="flex items-center justify-end gap-1.5 text-right">
                <p className="text-[9px] font-semibold text-zinc-300">
                  {previewProfile.trainingFrequency ?? previewProfile.trainingDays ?? 1} {previewProfile.frequencyUnit === "month" ? "per month" : "per week"}
                  {previewProfile.sessionLength ? ` · ${previewProfile.sessionLength} min sessions` : ""}
                </p>
                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" aria-label="Edit training frequency and session length" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/40 text-zinc-300 transition hover:border-orange-400/60 hover:text-orange-200">
                      <Pencil className="h-3 w-3" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-[min(330px,calc(100vw-24px))] space-y-3 border-orange-400/25 bg-[#101010] p-3 text-white shadow-2xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-orange-300">Your training plan</p>
                    <div>
                      <label htmlFor="hub-training-frequency" className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-400">How often do you train outside of practice?</label>
                      <div className="grid grid-cols-[0.7fr_1.3fr] gap-2">
                        <input
                          id="hub-training-frequency"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={99}
                          value={previewProfile.trainingFrequency ?? ""}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            updatePreviewProfile({ trainingFrequency: value ? Math.min(99, Math.max(1, Number(value))) : undefined });
                          }}
                           className="input-no-spinner h-10 min-w-0 rounded-lg border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-400"
                        />
                        <Select value={previewProfile.frequencyUnit ?? "week"} onValueChange={(value) => updatePreviewProfile({ frequencyUnit: value as "week" | "month" })}>
                          <SelectTrigger aria-label="Training frequency unit" className="h-10 rounded-lg border-white/10 bg-black px-3 text-xs text-white focus:ring-orange-400/40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
                            <SelectItem value="week" className="focus:bg-orange-500/15 focus:text-white">per week</SelectItem>
                            <SelectItem value="month" className="focus:bg-orange-500/15 focus:text-white">per month</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="hub-session-length" className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-400">How long do you usually train for?</label>
                      <Select value={previewProfile.sessionLength ? String(previewProfile.sessionLength) : ""} onValueChange={(value) => updatePreviewProfile({ sessionLength: Number(value) })}>
                        <SelectTrigger id="hub-session-length" className="h-10 rounded-lg border-white/10 bg-black px-3 text-xs text-white focus:ring-orange-400/40">
                          <SelectValue placeholder="Choose session length" />
                        </SelectTrigger>
                        <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
                          {[20, 30, 45, 60, 75, 90].map((minutes) => <SelectItem key={minutes} value={String(minutes)} className="focus:bg-orange-500/15 focus:text-white">{minutes} minutes</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
              <Popover open={scheduleEditing} onOpenChange={setScheduleEditing}>
                <PopoverTrigger asChild>
                  <button type="button" className="inline-flex min-h-8 items-center gap-2 rounded-full border border-orange-200/45 bg-gradient-to-r from-[#ff984f] via-[#f97316] to-[#cf4307] px-3 py-1 text-[9px] font-black text-black shadow-[0_0_7px_rgba(249,115,22,0.4)] transition hover:brightness-110">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Next session</span>
                    <span className="font-bold">
                      {onboardingSchedule[Math.min(previewDay - 1, onboardingSchedule.length - 1)]
                        .toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                    </span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" side="bottom" sideOffset={8} className="w-[min(21rem,calc(100vw-24px))] border border-orange-500/25 bg-[#0c0c0c] p-3 text-zinc-100 shadow-[0_16px_50px_rgba(0,0,0,0.7)]">
                  <div className="mb-1 flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">
                    <CalendarDays className="h-3.5 w-3.5" /> Pick your next session
                  </div>
                  <Calendar
                    mode="single"
                    selected={previewProfile.nextSession && !Number.isNaN(new Date(previewProfile.nextSession).getTime()) ? new Date(previewProfile.nextSession) : undefined}
                    onSelect={(date) => {
                      if (!date) return;
                      const current = previewProfile.nextSession && !Number.isNaN(new Date(previewProfile.nextSession).getTime())
                        ? new Date(previewProfile.nextSession)
                        : new Date();
                      const scheduledDate = new Date(date);
                      scheduledDate.setHours(current.getHours(), current.getMinutes(), 0, 0);
                      updatePreviewProfile({ nextSession: toLocalDateTime(scheduledDate) });
                    }}
                    disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
                    initialFocus
                    className="mx-auto"
                    classNames={{
                      caption_label: "text-sm font-semibold text-white",
                      head_cell: "text-zinc-500 rounded-md w-9 font-medium text-[0.7rem]",
                      day: "h-9 w-9 rounded-full p-0 font-normal text-zinc-300 hover:bg-orange-500/15 hover:text-white",
                      day_selected: "bg-orange-500 text-black hover:bg-orange-400 hover:text-black focus:bg-orange-500 focus:text-black",
                      day_today: "border border-orange-400/60 text-orange-300",
                      day_disabled: "text-zinc-700 opacity-40",
                      nav_button: "h-8 w-8 border border-white/10 bg-white/[0.03] p-0 text-zinc-300 hover:bg-white/10 hover:opacity-100",
                    }}
                    data-testid="calendar-next-session-hidden"
                  />
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 px-1 pt-3">
                    <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      <Clock3 className="h-3.5 w-3.5 text-orange-400" /> Time
                    </span>
                    <input
                      type="time"
                      value={previewProfile.nextSession?.slice(11, 16) || "17:00"}
                      onChange={(event) => {
                        const next = previewProfile.nextSession && !Number.isNaN(new Date(previewProfile.nextSession).getTime())
                          ? new Date(previewProfile.nextSession)
                          : new Date();
                        const [hours, minutes] = event.currentTarget.value.split(":").map(Number);
                        next.setHours(hours, minutes, 0, 0);
                        updatePreviewProfile({ nextSession: toLocalDateTime(next) });
                      }}
                      aria-label="Next session time"
                      className="h-9 rounded-full border border-orange-500/25 bg-black px-3 text-sm text-white outline-none focus:border-orange-400"
                      data-testid="input-next-session-time-hidden"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-center gap-2">
              <div className="grid min-w-0 flex-1 grid-cols-7 gap-1.5" aria-label="Seven scheduled days">
                {onboardingSchedule.map((date, index) => (
                  <button key={index} type="button" disabled={isSandboxPreview && index > 1} onClick={() => {
                    const day = index + 1;
                    setPreviewDay(day);
                    if (location.split("?")[0] === "/admin/onboarding-preview") {
                      navigate(`/admin/onboarding-preview?page=${day === 2 ? "player-profile" : "hub"}`);
                    } else if (liveOnboarding) {
                      navigate(`/hub?onboarding=7day&day=${day}`);
                      void apiRequest("PUT", "/api/player-setup", { answers: { leadMagnetOnboardingDay: day } })
                        .then(() => queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] }))
                        .catch(() => setJourneyFinishError("We couldn't save your onboarding progress."));
                    }
                  }} aria-pressed={previewDay === index + 1} className="min-w-0 text-center disabled:cursor-default" aria-label={`Day ${index + 1}: ${date.toLocaleDateString()}`}>
                    <span className="block truncate text-[7px] font-semibold uppercase tracking-tight text-zinc-400 sm:text-[9px]">
                      {date.toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}
                    </span>
                    <span className={`mt-1 block h-1.5 w-full rounded-full ${
                      index + 1 === previewDay
                        ? "bg-gradient-to-r from-[#ff984f] via-[#f97316] to-[#cf4307] shadow-[0_0_7px_rgba(249,115,22,0.95),0_0_18px_rgba(249,115,22,0.78)]"
                        : index + 1 < previewDay ? "bg-orange-500" : "bg-white/10"
                    }`} />
                    <span className={`mt-1 block text-[7px] font-bold uppercase tracking-tight sm:text-[9px] ${index + 1 <= previewDay ? "text-orange-300" : "text-zinc-600"}`}>{index + 1}</span>
                  </button>
                ))}
              </div>
              <Dialog open={trainingCalendarOpen} onOpenChange={(open) => {
                setTrainingCalendarOpen(open);
                if (!open) setScheduleDatePickerOpen(false);
              }}>
                <DialogTrigger asChild>
                  <button type="button" aria-label="Open your training calendar" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/[0.05] hover:text-orange-300">
                    <CalendarDays className="h-4 w-4" />
                  </button>
                </DialogTrigger>
                <DialogContent className="max-h-[88dvh] w-[calc(100vw-24px)] max-w-[390px] gap-0 overflow-y-auto rounded-2xl border border-orange-400/20 bg-[#101010] p-4 text-white shadow-2xl">
                  <DialogTitle className="pr-8 text-[11px] font-black uppercase tracking-[0.18em] text-orange-300">Your training calendar</DialogTitle>
                  <DialogDescription className="sr-only">Choose one of your seven training sessions, then edit its date and time.</DialogDescription>
                  <p className="mt-1 text-[10px] text-zinc-500">Select a session, then choose its date and time.</p>
                  <div className="mt-3 space-y-1.5">
                    {onboardingSchedule.map((date, index) => (
                      <button key={index} type="button" onClick={() => {
                        setScheduleCalendarIndex(index);
                        setScheduleDatePickerOpen(true);
                      }} aria-pressed={scheduleCalendarIndex === index} className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition ${scheduleCalendarIndex === index ? "border-orange-400/50 bg-orange-500/10" : "border-white/[0.06] bg-white/[0.03] hover:border-white/15"}`}>
                        <span className={`shrink-0 text-[10px] font-bold ${scheduleCalendarIndex === index ? "text-orange-200" : "text-zinc-400"}`}>Session {index + 1}</span>
                        <span className="min-w-0 truncate text-right text-[10px] text-zinc-300">{date.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                      </button>
                    ))}
                  </div>
                  {scheduleDatePickerOpen && <div className="mt-3 rounded-xl border border-white/10 bg-black/40 p-2">
                    <p className="px-2 pt-1 text-[9px] font-black uppercase tracking-[0.14em] text-zinc-300">Edit session {scheduleCalendarIndex + 1}</p>
                    <Calendar
                      mode="single"
                      selected={onboardingSchedule[scheduleCalendarIndex]}
                      onSelect={(date) => { if (date) updateScheduleDate(scheduleCalendarIndex, date); }}
                      initialFocus
                      className="mx-auto"
                      classNames={{
                        caption_label: "text-sm font-semibold text-white",
                        head_cell: "text-zinc-500 rounded-md w-9 font-medium text-[0.7rem]",
                        day: "h-9 w-9 rounded-full p-0 font-normal text-zinc-300 hover:bg-orange-500/15 hover:text-white",
                        day_selected: "bg-orange-500 text-black hover:bg-orange-400 hover:text-black focus:bg-orange-500 focus:text-black",
                        day_today: "border border-orange-400/60 text-orange-300",
                        day_disabled: "text-zinc-700 opacity-40",
                        nav_button: "h-8 w-8 border border-white/10 bg-white/[0.03] p-0 text-zinc-300 hover:bg-white/10 hover:opacity-100",
                      }}
                      data-testid={`calendar-training-session-${scheduleCalendarIndex + 1}`}
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-white/10 px-2 pt-3">
                      <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400"><Clock3 className="h-3.5 w-3.5 text-orange-400" />Time</span>
                      <input type="time" value={onboardingSchedule[scheduleCalendarIndex].toTimeString().slice(0, 5)} onChange={(event) => updateScheduleTime(scheduleCalendarIndex, event.currentTarget.value)} aria-label={`Session ${scheduleCalendarIndex + 1} time`} data-testid={`input-training-session-time-${scheduleCalendarIndex + 1}`} className="h-9 rounded-full border border-orange-500/25 bg-black px-3 text-sm text-white outline-none focus:border-orange-400" />
                    </div>
                  </div>}
                </DialogContent>
              </Dialog>
            </div>
          </div>
        )}
      </div>

      <div className={fitOnboardingHub || fitOnboardingDayTwo || fitOnboardingDayThree || fitOnboardingDayFour || fitOnboardingDayFive || fitOnboardingDaySix || fitOnboardingDaySeven
        ? "min-h-0 flex flex-1 flex-col overflow-hidden px-4 mt-1"
        : isEverydayHub
          ? "min-h-0 flex flex-1 flex-col overflow-hidden px-4 pb-2 mt-1"
          : "px-4 space-y-5 mt-4"}>
        {onboardingPreview && !threeForThreePreview ? (
          <>
            <div className={previewDay === 1 || previewDay === 7 ? "flex min-h-0 flex-1 flex-col" : "hidden"} data-testid={previewDay === 7 ? "card-day-seven-mission" : "card-day-one-mission"}>

                {previewDay === 7 && (
                  <div className="grid shrink-0 grid-cols-2 items-center gap-3 py-1" aria-label="Day 7 player tools">
                    <button type="button" onClick={() => navigate("/shooting-cohort")} className="group relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" aria-label={(supportUnread?.unreadCount || 0) > 0 ? `Shooting Cohort, ${supportUnread?.unreadCount} unread messages` : "Shooting Cohort"} data-testid="button-day-seven-shooting-cohort">
                      {(supportUnread?.unreadCount || 0) > 0 && <span className="absolute right-1 top-1 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{supportUnread?.unreadCount}</span>}
                      <span className="flex h-[68px] w-[68px] items-center justify-center rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[0_0_16px_rgba(249,115,22,0.42),inset_0_2px_5px_rgba(255,255,255,0.4)] transition group-hover:scale-[1.04]"><Target className="h-8 w-8 text-zinc-950" strokeWidth={2.6} /></span>
                      {isProUser
                        ? <span className="max-w-[100px] text-[10px] font-bold leading-tight text-zinc-300">Shooting Cohort</span>
                        : <span className="sr-only">Shooting Cohort</span>}
                    </button>
                    <button type="button" onClick={() => navigate("/courses")} className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" aria-label={courseAvailability?.available !== true || courseAvailabilityFetching ? "Courses, coming soon" : "Courses"} data-testid="button-day-seven-courses">
                      <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[20px] border border-sky-200/65 bg-gradient-to-br from-sky-300 via-sky-500 to-blue-700 shadow-[0_7px_22px_rgba(56,189,248,0.22)] transition group-hover:scale-[1.04]"><BookOpen className="h-8 w-8 text-zinc-950" strokeWidth={2} /></span>
                      <span className="text-[10px] font-bold leading-tight text-zinc-300">{courseAvailability?.available !== true || courseAvailabilityFetching ? "Courses soon" : "Courses"}</span>
                    </button>
                  </div>
                )}

            {/*
            <div className="px-1 pt-1">
              <h2 className="font-heading text-xl font-black uppercase leading-tight text-white sm:text-2xl">Welcome to The PLAYR1 Project.</h2>
            </div>

            <div className="space-y-2" data-testid="card-day-one-trailer">
              <button type="button" onClick={() => setTrailerPlaying(true)} className="relative block aspect-video w-full overflow-hidden rounded-lg bg-black" data-testid="button-play-onboarding-trailer" aria-label="Play the PLAYR1 trailer">
                <img src="/images/playr1-trailer-thumbnail.jpg" alt="PLAYR1 trailer thumbnail" className="h-full w-full object-cover" />
                <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-black/20 text-white/90 shadow-sm backdrop-blur-[2px] transition hover:bg-black/35">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
              </button>
              <div className="flex items-start gap-3 py-1">
                {trailerCard.avatar ? (
                  <img src={trailerCard.avatar} alt="PLAYR1 channel profile" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[10px] font-black text-black">P1</span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{trailerCard.title}</p>
                  <p className="mt-0.5 truncate text-[10px] text-zinc-500">The PLAYR1 Project · {trailerCard.stats}</p>
                </div>
                <Popover>
                  <PopoverTrigger asChild>
                    <button type="button" aria-label="Customize trailer profile, title, and statistics" className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/[0.05] hover:text-orange-300">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-[min(320px,calc(100vw-24px))] space-y-3 border-orange-400/20 bg-[#101010] p-3 text-white shadow-2xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-orange-300">Customize video preview</p>
                    <div>
                      <label htmlFor="trailer-profile-picture" className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-400">Channel profile picture</label>
                      <div className="flex items-center gap-2">
                        <input
                          id="trailer-profile-picture"
                          type="file"
                          accept="image/*"
                          className="block w-full text-[10px] text-zinc-400 file:mr-2 file:rounded-full file:border-0 file:bg-orange-500/15 file:px-3 file:py-2 file:text-[9px] file:font-bold file:text-orange-200"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              const image = new window.Image();
                              image.onload = () => {
                                const cropSize = Math.min(image.width, image.height);
                                const canvas = document.createElement("canvas");
                                canvas.width = 256;
                                canvas.height = 256;
                                const context = canvas.getContext("2d");
                                if (!context) return;
                                context.drawImage(image, (image.width - cropSize) / 2, (image.height - cropSize) / 2, cropSize, cropSize, 0, 0, 256, 256);
                                updateTrailerCard({ avatar: canvas.toDataURL("image/jpeg", 0.84) });
                              };
                              image.src = String(reader.result);
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </div>
                    </div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                      Video title
                      <input value={trailerCard.title} onChange={(event) => updateTrailerCard({ title: event.currentTarget.value })} maxLength={90} className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-black px-2.5 text-[11px] font-medium normal-case tracking-normal text-white outline-none focus:border-orange-400" />
                    </label>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                      Views and upload date
                      <input value={trailerCard.stats} onChange={(event) => updateTrailerCard({ stats: event.currentTarget.value })} maxLength={60} placeholder="2.4M views · 2 weeks ago" className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-black px-2.5 text-[11px] font-medium normal-case tracking-normal text-white outline-none focus:border-orange-400" />
                    </label>
                    {trailerCard.avatar && <button type="button" onClick={() => updateTrailerCard({ avatar: "" })} className="text-[9px] font-bold text-zinc-500 hover:text-white">Remove profile picture</button>}
                    {trailerCardSaveError && <p role="alert" className="text-[10px] text-red-300">{trailerCardSaveError}</p>}
                    <button type="button" onClick={saveTrailerCard} disabled={trailerCardSaving || !trailerCard.title.trim()} className="inline-flex min-h-9 w-full items-center justify-center rounded-lg bg-orange-500 px-3 text-[10px] font-black uppercase tracking-wide text-black disabled:opacity-50" data-testid="button-save-trailer-card">
                      {trailerCardSaving ? "Saving…" : trailerCardSaved ? "Saved for all accounts" : "Save for all accounts"}
                    </button>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            */}

                <section className="-mx-4 flex min-h-0 flex-1 flex-col justify-between pb-1 pt-1" data-testid="hub-onboarding-baseline">
                    {(() => {
                      const series = [
                        { key: "threes" as const, label: "3PT", color: "#ffd84d", start: 20, ceiling: 95, phase: 0.2 },
                        { key: "midrange" as const, label: "MID", color: "#ff5364", start: 30, ceiling: 95, phase: 1.7 },
                        { key: "freeThrows" as const, label: "FT", color: "#70f06a", start: 40, ceiling: 99, phase: 3.1 },
                      ].map((item) => {
                        const actualStart = baselineComplete
                          ? Math.max(0, Math.min(100, Math.round((Number(baselineResults[item.key]) / selectedBaseline[item.key]) * 100)))
                          : item.start;
                        const ceiling = Math.max(actualStart, item.ceiling);
                        const potential = ceiling - actualStart;
                        const startSensitiveRate = 0.12 + 0.16 * (1 - actualStart / 100);
                        const annualGain = potential * (1 - Math.exp(-startSensitiveRate * trainingDose));
                        const projection = Array.from({ length: 13 }, (_, month) => {
                          const progress = (1 - Math.exp(-2.8 * (month / 12))) / (1 - Math.exp(-2.8));
                          const expected = actualStart + annualGain * progress;
                          const yearFraction = month / 12;
                          const wobble = Math.sin(month * 1.55 + item.phase) * yearFraction * (1 - yearFraction) * (8 + trainingDose * 2);
                          const uncertainty = (month / 12) * (2.6 + trainingDose * 0.65);
                          const clampPercent = (value: number) => Math.max(0, Math.min(ceiling, value));
                          return {
                            value: clampPercent(expected + wobble),
                            low: clampPercent(expected - uncertainty),
                            high: clampPercent(expected + uncertainty),
                          };
                        });
                        return {
                          ...item,
                          start: actualStart,
                          ceiling,
                          values: projection.map((point) => point.value),
                          lowValues: projection.map((point) => point.low),
                          highValues: projection.map((point) => point.high),
                        };
                      });
                      const visibleSeries = activeProjectionType
                        ? series.filter((line) => line.key === activeProjectionType)
                        : series;
                      const lowestProjection = Math.min(...visibleSeries.flatMap((line) => line.lowValues));
                      const highestProjection = Math.max(...visibleSeries.flatMap((line) => line.highValues));
                      const chartMin = Math.max(0, Math.floor(lowestProjection / 5) * 5);
                      const tickStep = highestProjection - chartMin <= 40 ? 5 : 10;
                      const chartMax = Math.min(100, Math.max(chartMin + tickStep, Math.ceil((highestProjection + 1) / tickStep) * tickStep));
                      const xAt = (month: number) => 68 + month * (590 / 12);
                      const yAt = (percent: number) => 470 - ((percent - chartMin) * 430) / (chartMax - chartMin);
                      const chartTicks = Array.from({ length: Math.floor((chartMax - chartMin) / tickStep) + 1 }, (_, index) => chartMin + index * tickStep);
                      const currentScheduleIndex = Math.min(previewDay - 1, onboardingSchedule.length - 1);
                      return (
                        <>
                          <div className="mb-2 flex items-center gap-3 px-4">
                            <div className="flex w-full min-w-0 items-center gap-2">
                              <h3 className="min-w-0 flex-1 truncate font-heading text-lg font-black uppercase leading-tight tracking-wide text-white sm:text-2xl">Road to Elite Shooting</h3>
                              <button type="button" onClick={() => setBaselinePickerOpen(true)} className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-orange-400/70 bg-orange-500/[0.08] px-3 text-[10px] font-black tracking-wide text-white shadow-[0_0_12px_rgba(249,115,22,0.16)] sm:px-4 sm:text-xs" data-testid="button-open-baseline-picker">
                                <Play className="h-3 w-3 fill-current text-orange-300" /> SET YOUR BASELINE
                              </button>
                            </div>
                          </div>
                          <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 px-4">
                              {visibleSeries.map((line) => <span key={line.key} className="inline-flex items-center gap-1.5 text-[9px] font-black tracking-wide sm:text-[10px]" style={{ color: line.color }}>
                                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: line.color, boxShadow: `0 0 9px ${line.color}` }} />{line.label}
                              </span>)}
                              <span className="inline-flex items-center gap-1.5 text-[8px] font-black uppercase tracking-wide text-white sm:text-[9px]">
                                <span className="h-2.5 w-2.5 rounded-full border border-white bg-white/20 shadow-[0_0_8px_rgba(255,255,255,0.5)]" />You are here
                              </span>
                            </div>
                            <svg id="onboarding-projection-chart" viewBox="0 0 680 540" role="img" aria-label="Illustrative shooting baseline and monthly projection ranges for three-point, mid-range, and free-throw percentages" className="block h-[40dvh] min-h-[300px] max-h-[390px] w-full">
                              <defs>
                                <filter id="shot-line-glow" x="-50%" y="-50%" width="200%" height="200%">
                                  <feGaussianBlur stdDeviation="5" result="blur" />
                                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                </filter>
                                <linearGradient id="shot-chart-wash" x1="0" x2="1" y1="0" y2="1">
                                  <stop offset="0%" stopColor="#70f06a" stopOpacity="0.06" />
                                  <stop offset="48%" stopColor="#ffd84d" stopOpacity="0.025" />
                                  <stop offset="100%" stopColor="#ff5364" stopOpacity="0.05" />
                                </linearGradient>
                              </defs>
                                <rect width="680" height="540" fill="url(#shot-chart-wash)" />
                               {chartTicks.map((tick) => {
                                const y = yAt(tick);
                                 const majorTick = tick % 10 === 0;
                                return <g key={tick}>
                                  {tick !== chartMin && <line x1="68" x2="658" y1={y} y2={y} stroke={majorTick ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)"} strokeDasharray="3 7" />}
                                    <text x="58" y={y + 5} textAnchor="end" fill="#c3c7cd" fontSize="18" fontWeight="700">{tick}%</text>
                                </g>;
                              })}
                              {[0, 3, 6, 9, 12].map((month) => (
                                <g key={month}>
                                    <text x={xAt(month)} y="520" textAnchor="middle" fill={month === 0 ? "#fff" : "#b5bac2"} fontSize="16" fontWeight="800">{month === 0 ? "NOW" : `M${month}`}</text>
                                </g>
                              ))}
                              {[3, 6, 9].map((month) => (
                                  <line key={`month-grid-${month}`} x1={xAt(month)} x2={xAt(month)} y1="40" y2="470" stroke="rgba(255,255,255,0.07)" strokeDasharray="3 7" />
                              ))}
                                <line x1="68" x2="68" y1="40" y2="470" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                                <line x1="68" x2="658" y1="470" y2="470" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                              {visibleSeries.map((line) => {
                                const points = line.values.map((value, index) => `${xAt(index)},${yAt(value)}`);
                                const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"}${point}`).join(" ");
                                const upperPoints = line.highValues.map((value, index) => `${xAt(index)},${yAt(value)}`);
                                const lowerPoints = line.lowValues.map((value, index) => `${xAt(index)},${yAt(value)}`).reverse();
                                const rangePath = `${upperPoints.map((point, index) => `${index === 0 ? "M" : "L"}${point}`).join(" ")} ${lowerPoints.map((point) => `L${point}`).join(" ")} Z`;
                                const currentY = yAt(line.start);
                                return <g key={line.key}>
                                  <path d={rangePath} fill={line.color} fillOpacity="0.15" />
                                  <path d={linePath} fill="none" stroke={line.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 5" opacity="0.82" />
                                  <circle cx={xAt(0)} cy={currentY} r="10" fill={line.color} fillOpacity="0.2" stroke="white" strokeWidth="2" />
                                  <circle cx={xAt(0)} cy={currentY} r="5" fill={line.color} stroke="white" strokeWidth="2" />
                                </g>;
                              })}
                          </svg>
                          <div className="mx-4 mt-2 flex min-w-0 flex-nowrap items-center justify-between gap-2 whitespace-nowrap text-[8px] font-semibold text-zinc-300 sm:text-[10px]" data-testid="onboarding-session-summary">
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span>{previewProfile.trainingFrequency ?? previewProfile.trainingDays ?? 1} {previewProfile.frequencyUnit === "month" ? "per month" : "per week"}{previewProfile.sessionLength ? ` · ${previewProfile.sessionLength} min sessions` : ""}</span>
                              <Dialog open={trainingPlanOpen} onOpenChange={setTrainingPlanOpen}>
                                <DialogTrigger asChild>
                                  <button type="button" aria-label="Edit training frequency and session length" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/40 text-zinc-300 transition hover:border-orange-400/60 hover:text-orange-200">
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                </DialogTrigger>
                                <DialogContent className="w-[calc(100vw-32px)] max-w-[360px] gap-3 rounded-2xl border border-orange-400/25 bg-[#101010] p-4 text-white shadow-2xl">
                                  <DialogTitle className="pr-8 text-[10px] font-black uppercase tracking-[0.18em] text-orange-300">Your training plan</DialogTitle>
                                  <DialogDescription className="sr-only">Update how often you train and your usual session length.</DialogDescription>
                                  <div>
                                    <label htmlFor="hub-training-frequency-summary" className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-400">How often do you train outside of practice?</label>
                                    <div className="grid grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] gap-2">
                                      <input
                                        id="hub-training-frequency-summary"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={99}
                                        value={previewProfile.trainingFrequency ?? previewProfile.trainingDays ?? 1}
                                        onChange={(event) => {
                                          const value = event.currentTarget.value;
                                          updatePreviewProfile({ trainingFrequency: value ? Math.min(99, Math.max(1, Number(value))) : undefined });
                                        }}
                                        className="input-no-spinner h-10 min-w-0 rounded-lg border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-400"
                                      />
                                      <Select value={previewProfile.frequencyUnit ?? "week"} onValueChange={(value) => updatePreviewProfile({ frequencyUnit: value as "week" | "month" })}>
                                        <SelectTrigger aria-label="Training frequency unit" className="h-10 w-full min-w-0 rounded-lg border-white/10 bg-black px-2 text-[11px] text-white focus:ring-orange-400/40">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
                                          <SelectItem value="week" className="focus:bg-orange-500/15 focus:text-white">per week</SelectItem>
                                          <SelectItem value="month" className="focus:bg-orange-500/15 focus:text-white">per month</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  <div>
                                    <label htmlFor="hub-session-length-summary" className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-400">How long do you usually train for?</label>
                                    <Select value={previewProfile.sessionLength ? String(previewProfile.sessionLength) : ""} onValueChange={(value) => updatePreviewProfile({ sessionLength: Number(value) })}>
                                      <SelectTrigger id="hub-session-length-summary" className="h-10 w-full min-w-0 rounded-lg border-white/10 bg-black px-3 text-xs text-white focus:ring-orange-400/40">
                                        <SelectValue placeholder="Choose session length" />
                                      </SelectTrigger>
                                      <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
                                        {[20, 30, 45, 60, 75, 90].map((minutes) => <SelectItem key={minutes} value={String(minutes)} className="focus:bg-orange-500/15 focus:text-white">{minutes} minutes</SelectItem>)}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <Dialog open={nextSessionOpen} onOpenChange={setNextSessionOpen}>
                              <DialogTrigger asChild>
                                <button type="button" aria-label="Edit next session date and time" className="inline-flex min-w-0 flex-1 items-center justify-end gap-1 rounded-md py-1 text-right text-orange-200 transition hover:text-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400">
                                  <CalendarDays className="h-3 w-3 shrink-0" />
                                  <span className="min-w-0 truncate">Next session · {onboardingSchedule[Math.min(previewDay - 1, onboardingSchedule.length - 1)].toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                                  <Pencil className="h-3 w-3 shrink-0" />
                                </button>
                              </DialogTrigger>
                              <DialogContent className="w-[calc(100vw-24px)] max-w-[360px] gap-3 rounded-2xl border border-orange-400/20 bg-[#101010] p-4 text-white shadow-2xl">
                                <DialogTitle className="pr-8 text-[10px] font-black uppercase tracking-[0.18em] text-orange-300">Edit next session</DialogTitle>
                                <DialogDescription className="sr-only">Choose a date and time for your next training session.</DialogDescription>
                                <Calendar
                                  mode="single"
                                  selected={onboardingSchedule[currentScheduleIndex]}
                                  onSelect={(date) => { if (date) updateScheduleDate(currentScheduleIndex, date); }}
                                  initialFocus
                                  className="mx-auto"
                                  classNames={{
                                    caption_label: "text-sm font-semibold text-white",
                                    head_cell: "text-zinc-500 rounded-md w-9 font-medium text-[0.7rem]",
                                    day: "h-9 w-9 rounded-full p-0 font-normal text-zinc-300 hover:bg-orange-500/15 hover:text-white",
                                    day_selected: "bg-orange-500 text-black hover:bg-orange-400 hover:text-black focus:bg-orange-500 focus:text-black",
                                    day_today: "border border-orange-400/60 text-orange-300",
                                    day_disabled: "text-zinc-700 opacity-40",
                                    nav_button: "h-8 w-8 border border-white/10 bg-white/[0.03] p-0 text-zinc-300 hover:bg-white/10 hover:opacity-100",
                                  }}
                                  data-testid="calendar-next-session"
                                />
                                <div className="flex items-center justify-between gap-3 border-t border-white/10 px-1 pt-3">
                                  <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400"><Clock3 className="h-3.5 w-3.5 text-orange-400" />Time</span>
                                  <input
                                    type="time"
                                    value={onboardingSchedule[currentScheduleIndex].toTimeString().slice(0, 5)}
                                    onChange={(event) => updateScheduleTime(currentScheduleIndex, event.currentTarget.value)}
                                    aria-label="Next session time"
                                    data-testid="input-next-session-time"
                                    className="h-9 rounded-full border border-orange-500/25 bg-black px-3 text-sm text-white outline-none focus:border-orange-400"
                                  />
                                </div>
                                <p className="text-[10px] text-zinc-500">Changes also update the training calendar above.</p>
                              </DialogContent>
                            </Dialog>
                          </div>
                          <div className="mx-4 mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Filter shooting projection by shot type">
                            {series.map((line) => {
                              const active = activeProjectionType === line.key;
                              const yearLow = Math.floor(line.lowValues[12]);
                              const yearHigh = Math.ceil(line.highValues[12]);
                              return <button
                                key={`${line.key}-summary`}
                                type="button"
                                aria-pressed={active}
                                aria-label={active ? "Show all shot types" : `Show only ${line.label} projection`}
                                onClick={() => setActiveProjectionType((current) => current === line.key ? null : line.key)}
                                className={`group relative flex min-h-[68px] min-w-0 flex-col justify-center gap-1.5 overflow-hidden rounded-xl border px-2 py-1.5 text-left transition-all sm:min-h-[82px] sm:px-3 ${
                                  active
                                    ? "border-white/35 ring-1 ring-white/15 shadow-[0_0_16px_rgba(255,255,255,0.1)]"
                                    : activeProjectionType
                                      ? "border-white/5 opacity-45 hover:opacity-100"
                                      : "border-white/10 hover:border-white/25 hover:shadow-lg"
                                }`}
                                style={{
                                  borderColor: active ? `${line.color}aa` : `${line.color}50`,
                                  background: active
                                    ? `linear-gradient(145deg, ${line.color}22, rgba(10,10,10,0.96) 76%)`
                                    : `linear-gradient(145deg, ${line.color}12, rgba(10,10,10,0.95) 86%)`,
                                }}
                                data-testid={`button-projection-filter-${line.key}`}
                              >
                                <span className="absolute inset-x-3 top-0 h-[2px] rounded-b-full opacity-90" style={{ background: `linear-gradient(90deg, transparent, ${line.color}, transparent)` }} />
                                <div className="flex min-w-0 items-center justify-between gap-1.5">
                                  <span className="flex min-w-0 items-center gap-1.5 text-[8px] font-black uppercase tracking-wide sm:text-[10px]" style={{ color: line.color }}>
                                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: line.color, boxShadow: `0 0 8px ${line.color}` }} />
                                    <span className="truncate">{line.label}</span>
                                  </span>
                                  <span className="shrink-0 whitespace-nowrap text-[13px] font-black leading-none text-white sm:text-base">{line.start}<span className="text-[8px]">%</span><span className="ml-1 text-[6px] font-bold uppercase tracking-wide text-zinc-500 sm:text-[8px]">now</span></span>
                                </div>
                                <div className="flex items-center justify-between gap-1 border-t border-white/[0.08] pt-1.5">
                                  <span className="text-[6px] font-bold uppercase tracking-[0.12em] text-zinc-500 sm:text-[7px]">1-year range</span>
                                  <span className="whitespace-nowrap text-[8px] font-extrabold text-zinc-100 sm:text-[10px]">{yearLow}–{yearHigh}%</span>
                                </div>
                              </button>
                            })}
                          </div>
                        </>
                      );
                    })()}
                  {(previewDay === 1 || previewDay === 7) && baselinePickerOpen && (
                    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/80 px-0 pt-8 backdrop-blur-sm sm:items-center sm:p-4" onClick={closeBaselinePicker}>
                      <section role="dialog" aria-modal="true" aria-labelledby="baseline-picker-title" className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/25 bg-[#101010] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[0_-20px_70px_rgba(0,0,0,0.7)] sm:rounded-3xl sm:p-6" onClick={(event) => event.stopPropagation()}>
                        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
                        <div className="mb-4 flex items-start justify-between gap-3">
                          <div>
                            <h3 id="baseline-picker-title" className="font-heading text-lg font-black uppercase text-white sm:text-xl">Choose your baseline</h3>
                            <p className="mt-1 text-[10px] text-zinc-400">Pick one workout to start.</p>
                          </div>
                          <button type="button" onClick={closeBaselinePicker} aria-label="Close baseline choices" className="rounded-full border border-white/10 p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Choose baseline workout size">
                          {onboardingBaselines.map((option) => {
                            const total = option.threes + option.midrange + option.freeThrows;
                            const active = baselineId === option.id;
                            return (
                              <button key={option.id} type="button" aria-pressed={active}
                                onClick={() => setBaselineId(option.id)}
                                className={`rounded-2xl border p-3 text-left transition-all ${active ? "border-white/70 bg-[linear-gradient(145deg,rgba(255,255,255,0.10),rgba(12,12,12,0.96)_75%)] shadow-[0_0_18px_rgba(255,255,255,0.12)]" : "border-white/[0.09] bg-zinc-950/80 hover:border-white/20 hover:bg-zinc-900"}`}>
                                <span className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white">{option.name}</span>
                                  {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                                </span>
                                <span className="mt-2 block text-2xl font-black leading-none text-white">{total}<span className="ml-1 text-[9px] font-semibold uppercase text-zinc-500">shots</span></span>
                                <span className="mt-3 grid grid-cols-3 gap-1 border-t border-white/[0.08] pt-2 text-center">
                                  <span><span className="block text-sm font-bold" style={{ color: "#ffd84d" }}>{option.threes}</span><span className="text-[7px] uppercase text-zinc-500">3PT</span></span>
                                  <span><span className="block text-sm font-bold" style={{ color: "#ff5364" }}>{option.midrange}</span><span className="text-[7px] uppercase text-zinc-500">Mid</span></span>
                                  <span><span className="block text-sm font-bold" style={{ color: "#70f06a" }}>{option.freeThrows}</span><span className="text-[7px] uppercase text-zinc-500">FT</span></span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <button type="button" onClick={() => {
                          setBaselineResults({ threes: "0", midrange: "0", freeThrows: "0" });
                          setBaselineComplete(false);
                          setBaselinePickerOpen(false);
                          setBaselineLogging(true);
                        }} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(110deg,#ff7417_0%,#ff8c1e_58%,#ffad32_100%)] px-4 text-xs font-black uppercase tracking-[0.14em] text-black shadow-[0_8px_24px_rgba(255,122,26,0.28)] transition hover:brightness-110 hover:shadow-[0_10px_30px_rgba(255,138,38,0.36)] active:brightness-95" data-testid="button-start-onboarding-baseline">
                          <Play className="h-4 w-4 fill-current" /> Start This Workout
                        </button>
                      </section>
                    </div>
                  )}

                  {(previewDay === 1 || previewDay === 7) && baselineLogging && !baselineComplete && (
                    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 px-0 pt-10 backdrop-blur-sm sm:items-center sm:p-4" onClick={closeBaselineLogging}>
                      <section role="dialog" aria-modal="true" aria-labelledby="baseline-log-title" className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-orange-400/25 bg-[#101010] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[0_-20px_70px_rgba(0,0,0,0.7)] sm:rounded-3xl sm:p-6" onClick={(event) => event.stopPropagation()}>
                        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
                        <div className="mb-5 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-orange-300">Baseline workout</p>
                            <h3 id="baseline-log-title" className="mt-1 font-heading text-xl font-black uppercase text-white">Log your makes</h3>
                            <p className="mt-1 text-[11px] text-zinc-400">{baselineTotal} attempts · {selectedBaseline.name}</p>
                          </div>
                          <button type="button" onClick={closeBaselineLogging} aria-label="Close baseline logger" className="rounded-full border border-white/10 p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
                        </div>
                        <div className="space-y-2.5">
                          {previewShotTypes.map(({ key, label, color }) => {
                            const attempts = selectedBaseline[key];
                            return (
                              <div key={key} className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-black/45 p-3">
                                <div className="min-w-0 flex-1">
                                  <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-zinc-300"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />{label}</p>
                                  <p className="mt-1 text-[9px] text-zinc-500">{attempts} attempts</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={baselineResults[key] ?? "0"}
                                    onChange={(event) => {
                                      const raw = event.currentTarget.value;
                                      const digits = raw.replace(/\D/g, "");
                                      if (digits === "") {
                                        setBaselineResults((current) => ({ ...current, [key]: "" }));
                                        return;
                                      }
                                      const value = Number(digits);
                                      if (Number.isFinite(value)) {
                                        setBaselineResults((current) => ({ ...current, [key]: String(Math.min(attempts, Math.max(0, value))) }));
                                      }
                                    }}
                                    aria-label={`${label} makes out of ${attempts} attempts`}
                                    className="h-11 w-[5.5rem] rounded-xl border bg-black/70 px-2 text-center text-xl font-black tabular-nums outline-none focus:ring-2"
                                    style={{ borderColor: `${color}88`, color, boxShadow: `inset 0 0 18px ${color}12` }}
                                  />
                                  <span className="text-[10px] font-bold tabular-nums text-zinc-500">/ {attempts}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {baselineSaveError && <p role="alert" className="mt-3 text-sm text-red-300">{baselineSaveError}</p>}
                        <button type="button"
                          disabled={baselineSaving || previewShotTypes.some(({ key }) => baselineResults[key] === "" || !Number.isInteger(Number(baselineResults[key])) || Number(baselineResults[key]) < 0 || Number(baselineResults[key]) > selectedBaseline[key])}
                          onClick={async () => {
                            setBaselineSaving(true);
                            setBaselineSaveError("");
                            try {
                              await apiRequest("PUT", "/api/player-setup", {
                                answers: {
                                  shootingBaseline: {
                                    threes: { makes: Number(baselineResults.threes), attempts: selectedBaseline.threes },
                                    midrange: { makes: Number(baselineResults.midrange), attempts: selectedBaseline.midrange },
                                    freeThrows: { makes: Number(baselineResults.freeThrows), attempts: selectedBaseline.freeThrows },
                                  },
                                  ...(liveOnboarding ? { leadMagnetOnboardingDay: 2 } : {}),
                                },
                              });
                              setBaselineComplete(true);
                              setBaselineLogging(false);
                              queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
                              if (reopenBaseline) navigate("/dashboard");
                            } catch {
                              setBaselineSaveError("Your baseline could not be saved. Please try again.");
                            } finally {
                              setBaselineSaving(false);
                            }
                          }}
                          className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-4 text-xs font-black uppercase tracking-[0.12em] text-black shadow-[0_8px_24px_rgba(249,115,22,0.2)] transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
                          data-testid="button-log-onboarding-baseline"
                        >
                          {baselineSaving ? "Saving baseline…" : <><CheckCircle2 className="h-4 w-4" /> Finish Baseline Workout</>}
                        </button>
                      </section>
                    </div>
                  )}

                </section>
            </div>

            {(previewDay === 1 || previewDay === 7) && baselineComplete && (
              <div className="mx-4 mt-2 flex items-center justify-between gap-2 rounded-xl border border-orange-400/20 bg-orange-500/[0.04] px-3 py-2">
                <p className="min-w-0 truncate text-[8px] font-bold uppercase tracking-wide text-orange-200">Day 1 complete · Next: your profile</p>
                <button
                  type="button"
                  onClick={() => navigate(isSandboxPreview
                    ? "/admin/onboarding-preview?page=player-profile"
                    : "/hub?onboarding=7day&step=player-profile")}
                  className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1 rounded-full bg-orange-500 px-3 text-[8px] font-black uppercase tracking-wide text-black transition hover:bg-orange-400"
                  data-testid="button-continue-to-player-profile"
                >
                  Continue <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            )}

            {previewDay === 2 && (
              <section className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col gap-2 pb-2 pt-0" data-testid="card-day-two-mission">
                <article className="flex min-h-0 flex-[0.82] flex-col justify-center px-1 py-2 text-white sm:px-2 sm:py-3" data-testid="day-two-coach-introduction">
                  <div className="mb-3 flex items-center justify-center gap-3">
                    <CoachPIcon size="lg" />
                    <h3 className="font-heading text-2xl font-black tracking-wide sm:text-3xl">Talk to Coach P</h3>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={startPlayerBlueprint}
                      className="mx-auto flex min-h-14 w-full max-w-[340px] items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-2.5 text-left transition-colors hover:border-orange-500/50 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                      data-testid="button-day-two-player-blueprint"
                    >
                      <BasketballIcon className="h-6 w-6 shrink-0 text-orange-300 drop-shadow-[0_0_7px_rgba(251,146,60,0.7)]" />
                      <span className="min-w-0 flex-1 text-sm font-bold uppercase tracking-wide text-zinc-100">Analyze My Profile</span>
                      <ArrowUp className="h-4 w-4 shrink-0 rotate-45 text-zinc-600" />
                    </button>
                  </div>
                  <form
                    onSubmit={sendDayTwoCoachMessage}
                    onClick={(event) => {
                      if (!(event.target as HTMLElement).closest("button")) dayTwoCoachInputRef.current?.focus();
                    }}
                    className="pointer-events-auto relative z-10 mt-3 flex min-h-12 w-full items-center gap-3 rounded-full border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-left shadow-[0_8px_28px_rgba(0,0,0,0.32)] transition-colors hover:border-orange-400/45 focus-within:border-orange-400/60 focus-within:ring-2 focus-within:ring-orange-400/40"
                    data-testid="form-day-two-coach-message"
                  >
                    <input
                      ref={dayTwoCoachInputRef}
                      type="text"
                      value={dayTwoCoachDraft}
                      onChange={(event) => setDayTwoCoachDraft(event.currentTarget.value)}
                      placeholder="Ask Coach P anything about your game..."
                      aria-label="Message Coach P"
                      readOnly={false}
                      autoComplete="off"
                      autoCapitalize="sentences"
                      autoCorrect="on"
                      enterKeyHint="send"
                      className="pointer-events-auto relative z-10 block min-w-0 flex-1 cursor-text touch-auto select-text bg-transparent text-sm text-white caret-orange-400 outline-none placeholder:text-zinc-500"
                      data-testid="input-day-two-coach-message"
                    />
                    <button
                      type="submit"
                      disabled={!dayTwoCoachDraft.trim()}
                      aria-label="Send message to Coach P"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.18)] transition enabled:hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-45"
                      data-testid="button-send-day-two-coach-message"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </form>
                </article>

                <button type="button" onClick={() => setDayTwoWorkoutOpen(true)} className="group flex min-h-0 w-full flex-[1.18] flex-col overflow-hidden rounded-2xl border border-zinc-300 bg-[#f6f6f4] text-left text-zinc-950 shadow-[0_14px_38px_rgba(0,0,0,0.3)] transition hover:shadow-[0_18px_44px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" data-testid="button-preview-day-two-workout">
                  <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3 pt-3 sm:px-6 sm:pt-5">
                    <span className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(135deg, transparent 0 34%, rgba(0,0,0,.035) 34% 35%, transparent 35% 65%, rgba(0,0,0,.025) 65% 66%, transparent 66%), repeating-linear-gradient(135deg, transparent 0 54px, rgba(0,0,0,.018) 55px 56px, transparent 57px 96px), radial-gradient(ellipse at top right, white, transparent 55%)" }} />
                    <div className="relative grid min-h-[190px] flex-1 grid-cols-[minmax(0,1fr)_32px] items-start gap-2 border-b-[3px] border-black pb-3 sm:min-h-[216px] sm:grid-cols-[minmax(0,1fr)_40px] sm:gap-3 sm:pb-4">
                      <img
                        src={dayTwoCourtImageCropped}
                        alt="Basketball half court with shooting positions numbered one through eight"
                        className="pointer-events-none absolute right-6 top-1/2 z-0 h-[185px] w-[210px] -translate-y-1/2 object-contain mix-blend-multiply sm:right-8 sm:h-[210px] sm:w-[240px]"
                      />
                      <span className="relative z-10 self-start max-w-[48%] min-w-0 pt-1 pr-1 sm:max-w-[55%] sm:pr-2">
                        <span className="block font-heading text-3xl font-black uppercase leading-none tracking-tight sm:text-4xl">Workout <span className="text-orange-600">#2</span></span>
                        <span className="mt-2 block font-heading text-base font-black uppercase leading-tight sm:text-lg">Find Your Shooting Range</span>
                        <span className="mt-1.5 block break-words text-xs font-semibold leading-snug text-zinc-600 sm:text-sm">125 shots · 40 bonus layups · 5 cone sets</span>
                      </span>
                      <span className="relative z-10 flex h-8 w-8 self-start items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-900 shadow-sm sm:h-10 sm:w-10"><Dumbbell className="h-4 w-4 sm:h-5 sm:w-5" /></span>
                    </div>
                    <span className="relative mt-2 flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-xl bg-black px-4 py-2 text-left text-white shadow-[0_12px_22px_rgba(0,0,0,0.35)] transition group-hover:bg-zinc-900 group-hover:shadow-[0_14px_26px_rgba(0,0,0,0.42)]">
                      <span><span className="block text-xs font-black uppercase tracking-[0.12em] sm:text-sm">Preview the workout</span><span className="mt-0.5 block text-[10px] text-zinc-400">6 drills · 125 shots plus bonus work</span></span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-orange-400 transition group-hover:translate-x-1"><ChevronRight className="h-5 w-5" /></span>
                    </span>
                  </div>
                </button>
              </section>
            )}

        {previewDay === 3 && (
              <section className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col justify-between gap-2 pb-2" data-testid="card-day-three-mission">
                <div className="grid flex-1 grid-cols-2 items-center gap-3">
                  <button type="button" onClick={() => navigate("/dashboard")} className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300" data-testid="button-day-three-dashboard">
                    <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[20px] border border-orange-300/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[0_7px_22px_rgba(249,115,22,0.24)] transition group-hover:scale-[1.03]"><BarChart3 className="h-8 w-8 text-zinc-950" /></span>
                    <span className="text-[10px] font-bold leading-tight text-zinc-300">Dashboard</span>
                  </button>
                  <button type="button" onClick={() => navigate("/journal")} className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" data-testid="button-day-three-journal">
                    <span className="relative flex h-[68px] w-[68px] items-center justify-center rounded-[18px] border border-[#f2e6cc] bg-gradient-to-br from-[#eee1c4] to-[#c9b894] shadow-[0_5px_18px_rgba(0,0,0,0.28)] transition group-hover:-translate-y-0.5"><span className="absolute inset-y-2 left-2 w-px bg-[#9c8765]/60" /><BookMarked className="h-8 w-8 text-[#423727]" strokeWidth={1.8} /><span className="absolute right-3 top-0 h-4 w-2 rounded-b-sm bg-orange-600" /></span>
                    <span className="text-[10px] font-bold leading-tight text-zinc-300">Journal</span>
                  </button>
                </div>
                <button type="button" onClick={() => setDayThreeWorkoutOpen(true)} className="group flex h-[min(50dvh,440px)] max-h-[440px] w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-zinc-300 bg-[#f6f6f4] text-left text-zinc-950 shadow-[0_14px_38px_rgba(0,0,0,0.3)] transition hover:shadow-[0_18px_44px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400" data-testid="button-preview-day-three-workout">
                  <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3 pt-3 sm:px-6 sm:pt-5">
                    <span className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(135deg, transparent 0 34%, rgba(0,0,0,.035) 34% 35%, transparent 35% 65%, rgba(0,0,0,.025) 65% 66%, transparent 66%), repeating-linear-gradient(135deg, transparent 0 54px, rgba(0,0,0,.018) 55px 56px, transparent 57px 96px), radial-gradient(ellipse at top right, white, transparent 55%)" }} />
                    <div className="relative flex min-h-0 flex-1 flex-col border-b-[3px] border-black pb-3 sm:pb-4">
                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <span className="min-w-0 pt-1 pr-1">
                          <span className="block font-heading text-3xl font-black uppercase leading-none tracking-tight sm:text-4xl">Workout <span className="text-orange-600">#1</span></span>
                          <span className="mt-2 block font-heading text-base font-black uppercase leading-tight sm:text-lg">Volume Shooting</span>
                          <span className="mt-1.5 block text-xs font-semibold leading-snug text-zinc-600 sm:text-sm">6 drills · 200-shot workout</span>
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-900 shadow-sm sm:h-10 sm:w-10"><Dumbbell className="h-4 w-4 sm:h-5 sm:w-5" /></span>
                      </div>
                      <div className="relative flex min-h-0 flex-1 items-center justify-center">
                        <img src={volumeWorkoutCardArt} alt="Make X 3's in a Row basketball court drill" className="pointer-events-none block h-[min(31dvh,260px)] w-[min(82vw,380px)] max-h-full max-w-full object-contain sm:h-[min(33dvh,300px)] sm:w-[min(58vw,430px)]" />
                      </div>
                    </div>
                    <span className="relative mt-2 flex min-h-12 shrink-0 items-center justify-between gap-3 rounded-xl bg-black px-4 py-2 text-left text-white shadow-[0_12px_22px_rgba(0,0,0,0.35)] transition group-hover:bg-zinc-900 group-hover:shadow-[0_14px_26px_rgba(0,0,0,0.42)]">
                      <span><span className="block text-xs font-black uppercase tracking-[0.12em] sm:text-sm">Preview the workout</span><span className="mt-0.5 block text-[10px] text-zinc-400">Make X 3&apos;s in a Row · 6 drills</span></span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-orange-400 transition group-hover:translate-x-1"><ChevronRight className="h-5 w-5" /></span>
                    </span>
                  </div>
                </button>
              </section>
            )}

            {previewDay === 4 && (
              <Day4HubActionSurface
                onGameInsights={() => navigate("/lead-magnets")}
                onDrillLibrary={() => navigate("/drills")}
                onBuildWorkout={() => navigate("/drills?build=pro")}
              />
            )}

            {previewDay === 5 && (
              <DayFiveHubActionSurface
                artwork={dayTwoCourtImageCropped}
                profile={mergeDayFiveProfileDraft(dayFiveUserProfile, dayFivePlayerProfile, !liveOnboarding)}
                user={user}
                career={dayFiveCareer}
                careerStats={dayFiveCareerStats}
                playerProfile={dayFivePlayerProfile}
                userProfile={dayFiveUserProfile}
                onProfileChange={(draft) => {
                  setDayFiveProfileDraft(draft);
                  if (isSandboxPreview) sessionStorage.setItem("playr1-onboarding-day5-profile", JSON.stringify(draft));
                }}
                onEditProfile={() => {
                  if (isSandboxPreview) {
                    navigate("/admin/onboarding-preview?page=day5-profile-edit");
                  } else if (liveOnboarding) {
                    setDayFiveProfileSaveError("");
                    setDayFiveProfileDraft(mergeDayFiveProfileDraft(dayFiveUserProfile, dayFivePlayerProfile, false));
                    setDayFiveProfileEditing(true);
                  } else {
                    navigate(`/profile/edit?returnTo=${encodeURIComponent("/hub?onboarding=7day&day=5")}`);
                  }
                }}
                onPreviewWorkout={() => setDayFiveWorkoutOpen(true)}
              />
            )}

            {previewDay === 6 && (
              <DaySixHubActionSurface
                profile={mergeDayFiveProfileDraft(dayFiveUserProfile, dayFivePlayerProfile, !liveOnboarding)}
                career={dayFiveCareer}
                careerStats={dayFiveCareerStats}
                playerProfile={dayFivePlayerProfile}
                userProfile={dayFiveUserProfile}
                onProfileChange={(draft) => {
                  setDayFiveProfileDraft(draft);
                  if (isSandboxPreview) sessionStorage.setItem("playr1-onboarding-day5-profile", JSON.stringify(draft));
                }}
                onCareerStats={() => navigate("/career-stats")}
                onTrophyRoom={() => navigate("/trophy-room")}
                onWorkoutLibrary={() => navigate("/workout-library")}
              />
            )}

            {dayFiveProfileEditing && liveOnboarding && (
              <div className="fixed inset-0 z-[86] bg-black">
                <DayFiveProfileStep
                  initialValue={dayFiveProfileDraft}
                  onBack={() => setDayFiveProfileEditing(false)}
                  onContinue={(draft) => { void saveDayFiveProfile(draft); }}
                  isSaving={dayFiveProfileSaving}
                  error={dayFiveProfileSaveError}
                />
              </div>
            )}

            {dayThreeWorkoutOpen && <div className="fixed inset-0 z-[86] flex items-center justify-center bg-black/85 p-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] backdrop-blur-sm sm:p-6" onClick={() => setDayThreeWorkoutOpen(false)}>
              <div className="max-h-full w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
                <VolumeWorkoutPreview onClose={() => setDayThreeWorkoutOpen(false)} onLogWorkout={() => navigate(`/log?workoutId=${encodeURIComponent(DAY_THREE_VOLUME_WORKOUT_ID)}`)} />
              </div>
            </div>}

            {dayFiveWorkoutOpen && <div className="fixed inset-0 z-[86] flex items-center justify-center bg-black/85 p-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] backdrop-blur-sm sm:p-6" onClick={() => setDayFiveWorkoutOpen(false)}>
              <div className="max-h-full w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
                <DayFiveWorkoutPreview
                  drills={dayFiveWorkoutQuery.data?.drills ?? []}
                  loading={dayFiveWorkoutQuery.isLoading}
                  error={dayFiveWorkoutQuery.isError}
                  onClose={() => setDayFiveWorkoutOpen(false)}
                  onRetry={() => void dayFiveWorkoutQuery.refetch()}
                  onLogWorkout={() => navigate(`/log?workoutId=${encodeURIComponent(DAY_FIVE_GAME_LIKE_WORKOUT_ID)}`)}
                />
              </div>
            </div>}

            {dayTwoWorkoutOpen && (
              <div className="fixed inset-0 z-[86] flex items-start justify-center overflow-y-auto bg-black/85 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-[calc(env(safe-area-inset-top,0px)+1rem)] backdrop-blur-sm sm:items-center sm:px-6 sm:py-6" onClick={() => setDayTwoWorkoutOpen(false)}>
                <div className="max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-2rem)] w-full max-w-4xl overflow-y-auto rounded-[1.35rem]" onClick={(event) => event.stopPropagation()}>
                  <DayTwoWorkoutPreview
                    drills={dayTwoWorkoutQuery.data?.drills ?? []}
                    loading={dayTwoWorkoutQuery.isLoading}
                    error={dayTwoWorkoutQuery.isError}
                    onClose={() => setDayTwoWorkoutOpen(false)}
                    onRetry={() => void dayTwoWorkoutQuery.refetch()}
                    onLogWorkout={() => navigate(`/log?workoutId=${encodeURIComponent(dayTwoWorkoutId)}`)}
                  />
                </div>
              </div>
            )}

            {dayTwoProfileOpen && (
              <div className="fixed inset-0 z-[65] overflow-hidden bg-black text-[#f5f2eb]">
                <section aria-labelledby="day-two-profile-title" className="mx-auto h-full w-full max-w-[400px] overflow-hidden px-5 pb-3 pt-[calc(env(safe-area-inset-top,0px)+3.5rem)]">
                  <img src={logoLandscape} alt="PLAYR1" className="mx-auto mb-5 h-10 w-[170px] max-w-[72%] object-contain object-center mix-blend-screen" />
                  <h1 id="day-two-profile-title" className="font-heading text-2xl font-bold uppercase leading-tight tracking-wide">Player Profile</h1>

                  <div className="mt-5 space-y-3">
                    <label className="grid gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]">
                      Basketball situation
                      <Select value={dayTwoAnswers.currentSituation} onValueChange={(value) => setDayTwoAnswers((current) => ({ ...current, currentSituation: value }))}>
                        <SelectTrigger className="auth-pill-input h-[50px] px-4 text-sm text-[#f5f2eb] focus:ring-0 focus:ring-offset-0"><SelectValue placeholder="Select your situation" /></SelectTrigger>
                        <SelectContent position="popper" className="z-[100] border-orange-500/30 bg-[#111] text-zinc-100">{PLAYER_SETUP_SITUATIONS.map((value) => <SelectItem key={value} value={value} className="focus:bg-orange-500/15 focus:text-white">{value}</SelectItem>)}</SelectContent>
                      </Select>
                    </label>

                    <label className="grid gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]">
                      Primary goal
                      <Select value={dayTwoAnswers.primaryGoal} onValueChange={(value) => setDayTwoAnswers((current) => ({ ...current, primaryGoal: value }))}>
                        <SelectTrigger className="auth-pill-input h-[50px] px-4 text-sm text-[#f5f2eb] focus:ring-0 focus:ring-offset-0"><SelectValue placeholder="Select your goal" /></SelectTrigger>
                        <SelectContent position="popper" className="z-[100] border-orange-500/30 bg-[#111] text-zinc-100">{PLAYER_SETUP_GOALS.map((value) => <SelectItem key={value} value={value} className="focus:bg-orange-500/15 focus:text-white">{value}</SelectItem>)}</SelectContent>
                      </Select>
                    </label>

                    <fieldset>
                      <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]">Positions</legend>
                      <div className="grid grid-cols-5 gap-2">
                        {["PG", "SG", "SF", "PF", "C"].map((position) => (
                          <button key={position} type="button" aria-pressed={dayTwoAnswers.positions.includes(position)} onClick={() => setDayTwoAnswers((current) => ({ ...current, positions: current.positions.includes(position) ? current.positions.filter((item) => item !== position) : [...current.positions, position] }))} className={`h-[42px] rounded-full border text-[11px] font-black transition ${dayTwoAnswers.positions.includes(position) ? "border-orange-300 bg-orange-500/15 text-orange-200 shadow-[0_0_14px_rgba(249,115,22,0.15)]" : "border-white/15 bg-[#090909] text-zinc-400 hover:border-orange-300/50"}`}>
                            {position}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]">Rank your skills</legend>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                        {PLAYER_SETUP_RANK_FIELDS.map((field) => (
                          <label key={field.key} className="grid min-w-0 gap-1 text-[8px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                            {field.label}
                            <Select value={dayTwoAnswers.skillRankings[field.key]} onValueChange={(value) => setDayTwoAnswers((current) => ({ ...current, skillRankings: { ...current.skillRankings, [field.key]: value } }))}>
                              <SelectTrigger className="auth-pill-input h-[44px] min-w-0 px-2.5 text-[11px] normal-case tracking-normal text-[#f5f2eb] focus:ring-0 focus:ring-offset-0"><SelectValue placeholder="Choose skill" /></SelectTrigger>
                              <SelectContent position="popper" className="z-[100] border-orange-500/30 bg-[#111] text-zinc-100">{PLAYER_SETUP_SKILLS.map((skill) => <SelectItem key={skill} value={skill} className="focus:bg-orange-500/15 focus:text-white">{skill}</SelectItem>)}</SelectContent>
                            </Select>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <label className="grid gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]">
                      Years played
                      <input type="number" inputMode="numeric" min={0} max={99} step={1} value={dayTwoAnswers.experienceYears} onChange={(event) => {
                        const experienceYears = event.currentTarget.value.replace(/\D/g, "").slice(0, 2);
                        setDayTwoAnswers((current) => ({ ...current, experienceYears }));
                      }} placeholder="0" className="auth-pill-input h-[50px] min-w-0 px-4 text-sm text-[#f5f2eb] placeholder:text-[#88837e] outline-none focus-visible:ring-0 focus-visible:ring-offset-0" data-testid="input-years-played" />
                    </label>

                    {dayTwoError && <p role="alert" className="text-xs text-red-300">{dayTwoError}</p>}
                    <button type="button" onClick={saveDayTwoProfile} disabled={dayTwoSaving || !dayTwoAnswers.currentSituation || !dayTwoAnswers.primaryGoal || !dayTwoAnswers.positions.length || dayTwoAnswers.experienceYears === ""} className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 text-xs font-black uppercase tracking-wide text-black shadow-[0_8px_24px_rgba(249,115,22,0.2)] transition hover:bg-orange-400 disabled:opacity-50">{dayTwoSaving ? "Saving..." : "Continue"} <ChevronRight className="h-4 w-4" /></button>
                  </div>
                </section>
              </div>
            )}

                {/*
                {trailerPlaying && (
                  <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="PLAYR1 trailer">
                    <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-orange-400/25 bg-black shadow-[0_0_60px_rgba(249,115,22,0.16)]">
                      <button type="button" onClick={() => setTrailerPlaying(false)} aria-label="Close trailer" className="absolute right-3 top-3 z-10 rounded-full border border-white/20 bg-black/70 p-2 text-white transition hover:bg-orange-500 hover:text-black"><X className="h-4 w-4" /></button>
                      <video autoPlay className="aspect-video w-full bg-black object-contain" controls preload="metadata" playsInline src={introTrailer} onEnded={() => setTrailerPlaying(false)}>
                        Your browser does not support embedded video.
                      </video>
                    </div>
                  </div>
                )}
                */}
          </>
        ) : (
          <>
        {showProfileSetup && (
          <>
            {/*
            {!trailerDismissed && (
              <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-black" data-testid="card-intro-trailer">
            <video
              src={introTrailer}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover opacity-50"
              aria-label="Welcome to PLAYR1 intro trailer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
            <button
              onClick={dismissTrailer}
              className="absolute top-3 right-3 z-10 text-white/60 hover:text-white"
              aria-label="Dismiss intro trailer"
              data-testid="button-dismiss-trailer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="relative z-10 p-5 min-h-[156px] flex flex-col justify-end">
              <p className="text-[10px] uppercase tracking-[0.25em] text-orange-400 font-bold">The PLAYR1 Trailer</p>
              <h2 className="text-xl font-black text-white mt-1">Start Your Road to PLAYR1 Here.</h2>
              <p className="text-xs text-zinc-300 mt-1 max-w-[260px]">The game of basketball has changed my life forever. No matter how the game affects your life, everyone has their own PLAYR1 story.</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-white">
                <span className="h-7 w-7 rounded-full bg-orange-500 text-black flex items-center justify-center"><Play className="h-3.5 w-3.5 fill-current ml-0.5" /></span>
                Watch the Trailer
              </div>
            </div>
              </div>
            )}
            */}

            <section className="space-y-3" data-testid="section-post-onboarding">
              {/*
              {trailerDismissed && (
                <button
                  onClick={replayTrailer}
                  className="w-full text-left rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 flex items-center gap-3 hover:border-orange-500/40 transition-colors"
                  data-testid="button-replay-trailer"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15">
                    <PlayCircle className="h-5 w-5 text-orange-400" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-white">PLAYR1 App Trailer</span>
                    <span className="mt-0.5 block text-xs text-zinc-500">Watch the intro again.</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600" />
                </button>
              )}
              */}

              <button
                type="button"
                onClick={() => navigate("/profile/edit?returnTo=%2Fhub")}
                className="group flex min-h-[88px] w-full cursor-pointer items-center gap-3 rounded-xl border border-white/50 bg-black p-3.5 text-left text-zinc-100 transition hover:border-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]"
                data-testid="button-complete-profile"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-orange-400">
                  <UserRound className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-sm uppercase leading-tight tracking-wide">Complete Your Profile</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-orange-200/60 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3 py-2 text-[10px] font-black uppercase tracking-[0.08em] text-zinc-950 shadow-[0_0_16px_rgba(249,115,22,0.28)] transition hover:brightness-110 group-active:brightness-95">
                  Complete Profile
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </section>
          </>
        )}

        {isEverydayHub ? (
          <div
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pb-1"
            data-testid="hub-everyday-content"
          >
            <div className="flex h-[min(29dvh,245px)] min-h-[175px] shrink-0 flex-col" data-testid="hub-personalized-section">
              <HubTodayCarousel
                userId={user?.id ?? "unknown"}
                slides={hubTodaySlides}
                defaultSlideId={defaultHubTodaySlideId}
                loading={
                  personalWorkoutsLoading ||
                  workoutLibraryLoading ||
                  recentSavedWorkoutDetailQuery.isLoading ||
                  hubCourseProgramsLoading ||
                  hubCourseEnrollmentsLoading ||
                  hubCourseDetailLoading ||
                  shootingCohortQuery.isLoading ||
                  drillLibraryLoading
                }
                onNavigate={navigate}
                onCoachSend={sendHubCoachReply}
                onSelectQuiz={openHubGameInsight}
                onStartWorkoutRegular={() => navigate("/drills?build=1&fromStartChoice=1&returnTo=%2Fhub")}
                onStartWorkoutPro={() => navigate("/drills?build=pro&fromStartChoice=1&returnTo=%2Fhub")}
                onRetry={() => {
                  void refetchDrillLibrary();
                  void refetchPersonalWorkouts();
                  void refetchWorkoutLibrary();
                  void refetchHubCourseDetail();
                  void shootingCohortQuery.refetch();
                }}
              />
            </div>
            {everydaySuggestedTrainingSection}
          </div>
        ) : (
          <>
        {!showProfileSetup && weeklyRecapSection}
        {!showProfileSetup && customDrillsSection}

        {/* Start training */}
        <section className="space-y-3" data-testid="section-start-training">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-zinc-500 font-bold">START TRAINING</p>
              <h2 className="text-lg font-black text-white mt-1">Choose your next rep.</h2>
            </div>
            <Dumbbell className="w-5 h-5 text-orange-400" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Log a session", detail: "Track today's work", path: "/log", icon: Dumbbell, testId: "button-start-log" },
              { label: "Start a program", detail: "Follow a plan", path: "/programs", icon: Layers3, testId: "button-start-program" },
              { label: "Drill library", detail: "Find your next drill", path: "/drills", icon: BookOpen, testId: "button-start-drills" },
              {
                label: "Coach P",
                detail: "Ask about your game",
                path: `/coach-p?prompt=${encodeURIComponent(coachPrompt)}`,
                icon: MessageCircle,
                testId: "button-start-coach-p-prompt",
                isCoachPrompt: true,
              },
            ].map(({ label, detail, path, icon: Icon, testId, isCoachPrompt }) => (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                className={`group flex min-h-[104px] w-full cursor-pointer rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:p-4 ${
                  isCoachPrompt
                    ? "flex-row items-center gap-2"
                    : "flex-col gap-3"
                }`}
                aria-label={isCoachPrompt ? `Open Coach P with prompt: ${detail}` : undefined}
                data-testid={testId}
              >
                {isCoachPrompt ? (
                  <>
                    <span className="flex w-[58px] shrink-0 flex-col items-start gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-orange-400">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="whitespace-nowrap font-heading text-sm uppercase leading-tight tracking-wide text-white">{label}</span>
                    </span>
                    <span className="flex min-h-[42px] min-w-0 flex-1 items-center gap-1.5 rounded-full border border-orange-400/20 bg-zinc-950/95 py-1 pl-2.5 pr-1 shadow-[0_0_20px_rgba(249,115,22,0.08)]" aria-hidden="true">
                      <span className="min-w-0 flex-1 truncate whitespace-nowrap text-[9px] leading-tight text-zinc-400">{detail}</span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-black">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-950 text-orange-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block font-heading text-sm uppercase leading-tight tracking-wide">{label}</span>
                      <span className="mt-0.5 block text-[11px] text-zinc-500">{detail}</span>
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        </section>
          </>
        )}

          </>
        )}
      </div>
      {challengeVisible && !threeForThreePreview && baselinePickerOpen && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/80 px-0 pt-8 backdrop-blur-sm sm:items-center sm:p-4" onClick={closeBaselinePicker}>
          <section role="dialog" aria-modal="true" aria-labelledby="three-for-three-baseline-title" className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/15 bg-[#101010] p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl sm:rounded-3xl sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-300">Workout 1 · Track Stats suggested</p>
                <h3 id="three-for-three-baseline-title" className="mt-1 font-heading text-xl font-black uppercase text-white">Choose your shooting baseline</h3>
              </div>
              <button type="button" onClick={closeBaselinePicker} aria-label="Close baseline choices" className="rounded-full border border-white/10 p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Choose baseline workout size">
              {onboardingBaselines.map((option) => {
                const total = option.threes + option.midrange + option.freeThrows;
                const active = baselineId === option.id;
                return (
                  <button key={option.id} type="button" aria-pressed={active} onClick={() => setBaselineId(option.id)}
                    className={`rounded-2xl border p-3 text-left transition-all ${active ? "border-white/70 bg-[linear-gradient(145deg,rgba(255,255,255,0.10),rgba(12,12,12,0.96)_75%)] shadow-[0_0_18px_rgba(255,255,255,0.12)]" : "border-white/[0.09] bg-zinc-950/80 hover:border-white/20 hover:bg-zinc-900"}`}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white">{option.name}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-white" />}
                    </span>
                    <span className="mt-2 block text-2xl font-black leading-none text-white">{total}<span className="ml-1 text-[9px] font-semibold uppercase text-zinc-500">shots</span></span>
                    <span className="mt-3 grid grid-cols-3 gap-1 border-t border-white/[0.08] pt-2 text-center">
                      <span><span className="block text-sm font-bold" style={{ color: "#ffd84d" }}>{option.threes}</span><span className="text-[7px] uppercase text-zinc-500">3PT</span></span>
                      <span><span className="block text-sm font-bold" style={{ color: "#ff5364" }}>{option.midrange}</span><span className="text-[7px] uppercase text-zinc-500">Mid</span></span>
                      <span><span className="block text-sm font-bold" style={{ color: "#70f06a" }}>{option.freeThrows}</span><span className="text-[7px] uppercase text-zinc-500">FT</span></span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-300">Logging mode</span>
              <div className="inline-flex rounded-full border border-white/10 bg-black p-1">
                {(["track", "complete"] as const).map((mode) => (
                  <button key={mode} type="button" onClick={() => setBaselineLoggingMode(mode)} aria-pressed={baselineLoggingMode === mode}
                    className={`rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wide ${baselineLoggingMode === mode ? "bg-white text-black" : "text-zinc-400"}`}>
                    {mode === "track" ? "Track" : "Complete"}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => {
              setBaselinePickerOpen(false);
              const params = new URLSearchParams({
                workoutId: SHOOTING_BASELINE_WORKOUT_ID,
                challengeSlot: "baseline",
                baselineVariant: baselineId,
                mode: baselineLoggingMode,
              });
              navigate(`/log?${params.toString()}`);
            }} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-black uppercase tracking-[0.14em] text-black transition hover:bg-zinc-200" data-testid="button-start-three-for-three-baseline">
              <Play className="h-4 w-4 fill-current" /> Start baseline workout
            </button>
          </section>
        </div>
      )}
      <Dialog open={rewardDialogOpen} onOpenChange={(open) => {
        setRewardDialogOpen(open);
        if (!open && !threeForThreePreview && (threeForThree?.rewardGrantedAt || isProUser)) {
          void markThreeForThreeNoticeSeen("reward");
        }
      }}>
        <DialogContent className="max-w-[min(400px,calc(100vw-2rem))] overflow-hidden border border-orange-300/25 bg-[#080909] p-0 text-white shadow-[0_28px_100px_rgba(0,0,0,.8)] sm:rounded-[26px]" data-testid="dialog-three-for-three-reward">
          <div className="relative overflow-hidden px-5 pb-6 pt-7 text-center sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-52 w-52 rounded-full bg-orange-500/15 blur-3xl" />
            <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-300/30 bg-gradient-to-br from-orange-300/20 to-orange-600/5 text-orange-300 shadow-[0_0_30px_rgba(249,115,22,.18)]">
              {alreadyHasProForChallenge
                ? <Crown className="h-7 w-7" strokeWidth={1.8} />
                : <Gift className="h-7 w-7" strokeWidth={1.8} />}
            </div>
            <p className="relative text-[9px] font-black uppercase tracking-[0.24em] text-orange-300">Challenge complete</p>
            <DialogTitle className="relative mt-1 font-heading text-[25px] font-black uppercase leading-tight tracking-[-0.03em] sm:text-[29px]">
              {alreadyHasProForChallenge
                ? "You went 3 for 3"
                : threeForThree?.rewardGrantedAt
                  ? "Your Pro week is active"
                  : "You completed 3 for 3"}
            </DialogTitle>
            <DialogDescription className="relative mx-auto mt-2 max-w-[310px] text-[13px] leading-relaxed text-zinc-300">
              {alreadyHasProForChallenge
                ? "You completed all three workouts. Your current PLAYR1 Pro access stays unchanged."
                : threeForThree?.rewardGrantedAt
                  ? "Your free 7-day PLAYR1 Pro access is active."
                  : "You completed all three workouts. Claim your free 7-day PLAYR1 Pro access."}
            </DialogDescription>
            {!alreadyHasProForChallenge && (
              <div className="relative mx-auto mt-5 flex max-w-[280px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.045] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-xl">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-orange-300" />
                <span className="text-[10px] font-black uppercase tracking-[0.12em] text-white">7 days of PLAYR1 Pro</span>
              </div>
            )}
            {claimThreeForThreeError && <p className="relative mt-3 text-left text-xs text-red-300" role="alert">{claimThreeForThreeError}</p>}
            <button
              type="button"
              onClick={() => canClaimThreeForThreeReward
                ? void claimThreeForThreeReward()
                : setRewardDialogOpen(false)}
              disabled={claimingThreeForThreeReward}
              className="relative mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-4 text-[11px] font-black uppercase tracking-[0.08em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,.35)] transition hover:brightness-110 hover:shadow-[0_0_24px_rgba(249,115,22,.5)] disabled:cursor-wait disabled:opacity-75"
              data-testid="button-claim-three-for-three-reward"
            >
              {claimingThreeForThreeReward
                ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Claiming reward" />
                : canClaimThreeForThreeReward
                  ? <><Crown className="h-4 w-4" /> Claim 7 days of PLAYR1 Pro</>
                  : "Back to your Hub"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={challengeMissedDialogOpen} onOpenChange={(open) => {
        setChallengeMissedDialogOpen(open);
        if (!open) void markThreeForThreeNoticeSeen("expiry");
      }}>
        <DialogContent className="max-w-[min(400px,calc(100vw-2rem))] overflow-hidden border border-white/15 bg-[#090a0b] p-0 text-white shadow-[0_28px_100px_rgba(0,0,0,.8)] sm:rounded-[26px]" data-testid="dialog-three-for-three-missed">
          <div className="relative overflow-hidden px-5 pb-6 pt-7 text-center sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-52 w-52 rounded-full bg-white/[0.06] blur-3xl" />
            <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]">
              <Dumbbell className="h-6 w-6" />
            </div>
            <p className="relative text-[9px] font-black uppercase tracking-[0.24em] text-zinc-400">Challenge result</p>
            <DialogTitle className="relative mt-1 font-heading text-[25px] font-black uppercase leading-tight tracking-[-0.03em] sm:text-[29px]">Not this time</DialogTitle>
            <DialogDescription className="relative mx-auto mt-2 max-w-[310px] text-[13px] leading-relaxed text-zinc-300">
              You completed {threeForThree?.completedCount ?? 0} of 3 workouts. Your regular Hub is ready. Keep training and start another workout whenever you’re ready.
            </DialogDescription>
            <button type="button" onClick={() => setChallengeMissedDialogOpen(false)} className="relative mt-5 min-h-12 w-full rounded-full border border-white/20 bg-white/[0.08] px-4 text-[11px] font-black uppercase tracking-[0.1em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.1)] backdrop-blur-xl transition hover:bg-white/[0.13]">Continue to the Hub</button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={keepProDialogOpen} onOpenChange={(open) => setKeepProDialogOpen(open)}>
        <DialogContent className="max-w-md border-orange-400/30 bg-[#0c0c0c] text-white" data-testid="dialog-three-for-three-keep-pro">
          <DialogTitle className="font-heading text-2xl font-black uppercase">Keep Pro</DialogTitle>
          <DialogDescription className="text-zinc-300">
            Your earned Pro week ends soon. Without an active plan, you return to the {FREE_SAVED_WORKOUT_LIMIT}-workout saved limit and limited Coach P access. Courses are coming soon.
          </DialogDescription>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => { setKeepProDialogOpen(false); openProOffer("Keep Pro after your earned week"); }} className="min-h-11 rounded-full bg-orange-500 px-4 text-xs font-black uppercase tracking-wide text-black hover:bg-orange-400">See Pro options</button>
            <button type="button" onClick={() => setKeepProDialogOpen(false)} className="min-h-11 rounded-full border border-white/15 px-4 text-xs font-bold text-zinc-200 hover:bg-white/[0.06]">Not now</button>
          </div>
        </DialogContent>
      </Dialog>
      {liveOnboarding && previewDay === 7 && !dayTwoProfileStep && (
        <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-[58] px-4 pb-2">
          {journeyFinishError && <p className="mb-2 text-center text-xs font-semibold text-red-300" role="alert">{journeyFinishError}</p>}
          <button type="button" onClick={() => void finishSevenDayJourney()} className="mx-auto flex min-h-11 w-full max-w-md items-center justify-center rounded-full bg-orange-500 px-5 text-xs font-black uppercase tracking-wide text-black shadow-[0_8px_24px_rgba(249,115,22,0.25)] transition hover:bg-orange-400">
            Finish the 7-day introduction
          </button>
        </div>
      )}
      {isSandboxPreview && !dayTwoProfileStep && (
        <div className="fixed inset-x-0 bottom-0 z-[60]">
          <BottomTabBar previewMode />
        </div>
      )}
      </div>
  );
}
