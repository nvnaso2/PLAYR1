import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent as BaseSelectContent,
  SelectItem as BaseSelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { queryClient, apiRequest, getObjectUrl } from "@/lib/queryClient";
import {
  experienceValue,
  makeUniqueRankings,
  numberValue,
  PLAYER_SETUP_GOALS,
  PLAYER_SETUP_RANK_FIELDS,
  PLAYER_SETUP_SITUATIONS,
  PLAYER_SETUP_SKILLS,
  PLAYER_SETUP_TEAM_ROLES,
} from "@/lib/player-setup-answers";
import type { PlayerSetupAnswers, PlayerSetupResponse } from "@/lib/player-setup-answers";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Eye,
  Globe,
  BarChart3,
  Trophy,
  Medal,
  Video,
  ClipboardList,
  Link as LinkIcon,
  Ruler,
  GraduationCap,
  Camera,
  MapPin,
  List,
  X,
  CalendarDays,
  ChevronDown,
  Clock3,
} from "lucide-react";
import {
  BASKETBALL_POSITIONS,
  BASKETBALL_ASPIRATIONS,
  CANADIAN_PROVINCES,
  COUNTRIES,
  DIFFICULTY_LEVELS,
  DRILL_CATEGORIES,
  GRADE_LEVELS,
  PLAYER_CARD_CAREER_STAT_KEYS,
  PROFILE_DISPLAY_STAT_KEYS,
  US_STATES,
} from "@shared/schema";
import type { PlayerProfile } from "@shared/schema";

interface UserProfile {
  profilePhotoUrl: string | null;
  age: number | null;
  skillLevel: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  displayName: string | null;
  preferredWorkoutLoggingMode: "complete" | "track" | null;
  activityVisibility?: Record<string, boolean> | null;
}

const SelectContent = ({ className, ...props }: ComponentProps<typeof BaseSelectContent>) => (
  <BaseSelectContent
    {...props}
    className={`profile-editor-select-content ${className || ""}`}
  />
);

const SelectItem = ({ className, ...props }: ComponentProps<typeof BaseSelectItem>) => (
  <BaseSelectItem
    {...props}
    className={`profile-editor-select-item ${className || ""}`}
  />
);

const playerProfileFormSchema = z.object({
  headline: z.string().max(120, "Headline must be under 120 characters").optional().or(z.literal("")),
  bio: z.string().max(1000, "Bio must be under 1000 characters").optional().or(z.literal("")),
  age: z.coerce.number().int().min(0).max(120).default(0),
  skillLevel: z.enum(DIFFICULTY_LEVELS).default("beginner"),
  preferredWorkoutLoggingMode: z.enum(["complete", "track"]).nullable().default(null),
  birthMonth: z.number().int().min(1).max(12).nullable().default(null),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().default(null),
  country: z.string().max(10).optional().or(z.literal("")),
  city: z.string().max(100).optional().or(z.literal("")),
  state: z.string().max(100).optional().or(z.literal("")),
  zipCode: z.string().max(20).optional().or(z.literal("")),
  jerseyNumber: z.coerce.number().int().min(0).max(99).default(0),
  positions: z.array(z.string()).default([]),
  gradeLevel: z.string().max(30).optional().or(z.literal("")),
  teamName: z.string().max(100).optional().or(z.literal("")),
  aspiration: z.string().max(40).optional().or(z.literal("")),
  focusSkill: z.enum(DRILL_CATEGORIES).nullable().default(null),
  // These values may contain labels saved by older onboarding versions.
  primaryReason: z.string().nullable().default(null),
  competitiveBasketball: z.boolean().nullable().default(null),
  basketballLifestyle: z.array(z.string()).max(8).default([]),
  cardCareerStats: z.array(z.enum(PLAYER_CARD_CAREER_STAT_KEYS)).min(1).max(3).default(["ppg", "rpg", "apg"]),
  displayStats: z.array(z.enum(PROFILE_DISPLAY_STAT_KEYS)).min(1).max(3).default(["ppg", "height", "weight"]),
  heightFeet: z.coerce.number().min(3).max(8).optional().or(z.literal(0)),
  heightInches: z.coerce.number().min(0).max(11).optional().or(z.literal(0)),
  weight: z.coerce.number().min(50).max(400).optional().or(z.literal(0)),
  wingspan: z.string().max(20).optional().or(z.literal("")),
  schoolName: z.string().max(200).optional().or(z.literal("")),
  gradYear: z.coerce.number().min(2020).max(2040).optional().or(z.literal(0)),
  gpa: z.string().max(10).optional().or(z.literal("")),
  highlightVideoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  socialTwitter: z.string().max(100).optional().or(z.literal("")),
  socialInstagram: z.string().max(100).optional().or(z.literal("")),
  socialTiktok: z.string().max(100).optional().or(z.literal("")),
  socialYoutube: z.string().max(200).optional().or(z.literal("")),
  isPublic: z.boolean().default(false),
  showSkills: z.boolean().default(true),
  showArchetype: z.boolean().default(true),
  showLocation: z.boolean().default(true),
  showPhysical: z.boolean().default(true),
  showAcademic: z.boolean().default(true),
  showSocialLinks: z.boolean().default(true),
  showEmail: z.boolean().default(false),
  showHighlightReel: z.boolean().default(true),
  showStats: z.boolean().default(false),
  showAchievements: z.boolean().default(false),
  showVideos: z.boolean().default(false),
  showPersonalRecords: z.boolean().default(false),
  showTrainingLog: z.boolean().default(false),
  cardShowPlayerCard: z.boolean().default(true),
  cardShowArchetype: z.boolean().default(true),
  cardShowBio: z.boolean().default(true),
  cardShowSocials: z.boolean().default(true),
  cardShowHighlightReel: z.boolean().default(true),
  cardShowMeasurements: z.boolean().default(false),
  cardShowAcademic: z.boolean().default(false),
});

const gradeLabels: Record<string, string> = {
  elementary: "Elementary",
  "6th": "6th grade",
  "7th": "7th grade",
  "8th": "8th grade",
  freshman: "High school freshman",
  sophomore: "High school sophomore",
  junior: "High school junior",
  senior: "High school senior",
  "college-freshman": "College freshman",
  "college-sophomore": "College sophomore",
  "college-junior": "College junior",
  "college-senior": "College senior",
  "post-college": "Post-college",
  "not-applicable": "Not in school",
};

const setupGradeToCareerGrade: Record<string, string> = {
  "Elementary School": "elementary",
  "6th Grade": "6th",
  "7th Grade": "7th",
  "8th Grade": "8th",
  Freshman: "freshman",
  Sophomore: "sophomore",
  Junior: "junior",
  Senior: "senior",
  "College Freshman": "college-freshman",
  "College Sophomore": "college-sophomore",
  "College Junior": "college-junior",
  "College Senior": "college-senior",
  "Post-college": "post-college",
  "Not in school / not applicable": "not-applicable",
};
const careerGradeToSetupGrade = Object.fromEntries(
  Object.entries(setupGradeToCareerGrade).map(([setupGrade, careerGrade]) => [careerGrade, setupGrade]),
);

function toLocalDateTimeInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeDateTime(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function readFirstRunTrainingPreferences(): Record<string, unknown> {
  try {
    return JSON.parse(sessionStorage.getItem("playr1-onboarding-preview") || "{}");
  } catch {
    return {};
  }
}

const aspirationLabels: Record<string, string> = {
  recreational: "Recreational",
  "feeder-team": "Feeder team",
  aau: "AAU",
  "middle-school": "Middle school",
  "high-school": "High school",
  college: "College",
  "professional-non-nba": "Professional",
  nba: "NBA",
};

const playerSetupSeriousnessOptions = ["Casual Hobby", "Serious Hobby", "Major Priority", "My Biggest Goal"];
const playerSetupTeamTypeOptions = ["School", "Club / AAU", "Recreation", "Intramural", "No current team"];
const playerPrimaryReasonOptions = [
  { value: "game-stats", label: "Track Game Stats" },
  { value: "shooting-stats", label: "Track Shooting Stats" },
  { value: "drills-workouts", label: "Find Drills & Workouts" },
  { value: "shooting-cohort", label: "Shooting Cohort" },
  { value: "coach-p", label: "Coach P" },
];
const legacyPrimaryReasonLabels: Record<string, string> = {
  "skill-development": "Develop my skills",
  "find-trainer": "Find a trainer",
  "find-team": "Find a team",
  "track game stats": "Track Game Stats",
  "develop my skills": "Develop my skills",
  "find a trainer": "Find a trainer",
  "find a team": "Find a team",
};

function getLegacyPrimaryReasonLabel(value: string | null | undefined) {
  if (!value || playerPrimaryReasonOptions.some((option) => option.value === value)) return null;
  const legacyLabel = legacyPrimaryReasonLabels[value] ?? legacyPrimaryReasonLabels[value.toLowerCase()] ?? value;
  return `Previously selected: ${legacyLabel}`;
}
const basketballLifestyleOptions = [
  { value: "solo-grinder", label: "Solo Grinder" },
  { value: "team-player", label: "Team Player" },
  { value: "content-creator", label: "Content Creator" },
  { value: "trainer-led", label: "Working with a trainer" },
  { value: "tournament-pickup", label: "Tournament & pickup" },
  { value: "just-starting", label: "Just getting started" },
];
const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const conciseProfileSteps = [
  { title: "Player" },
  { title: "Development" },
  { title: "Skill Ratings" },
  { title: "Training" },
  { title: "Team & Location" },
  { title: "Physical & Academics" },
  { title: "About" },
  { title: "Public Profile" },
] as const;

const conciseProfileLabelClass = "text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-400";
const conciseProfileInputClass = "h-10 min-w-0 rounded-xl border border-orange-500/55 bg-white/[0.035] px-3 text-sm text-white shadow-none backdrop-blur-md placeholder:text-zinc-500 focus-visible:border-orange-400 focus-visible:ring-0 focus-visible:ring-offset-0";
const conciseProfileSelectClass = "h-10 min-w-0 rounded-xl border border-orange-500/55 bg-white/[0.035] px-3 text-sm text-white backdrop-blur-md focus:border-orange-400 focus:ring-0 focus:ring-offset-0";
const careerSkillFields = [
  { key: "skillBallHandling", label: "Ball handling" },
  { key: "skillShooting", label: "Shooting" },
  { key: "skillPassing", label: "Passing" },
  { key: "skillFinishing", label: "Finishing" },
  { key: "skillDefense", label: "Defense" },
  { key: "skillBasketballIQ", label: "Basketball IQ" },
  { key: "skillAthletics", label: "Athletics" },
] as const;
type CareerSkillKey = (typeof careerSkillFields)[number]["key"];
type CareerSkillRatings = Record<CareerSkillKey, number>;

type PlayerProfileFormData = z.infer<typeof playerProfileFormSchema>;

type ProfileSaveVariables = {
  data: PlayerProfileFormData;
  setupDraft: PlayerSetupAnswers | null;
  careerSkillDraft: CareerSkillRatings;
  exitAfterSave: boolean;
};

function getSetupDraftValidationIssue(draft: PlayerSetupAnswers) {
  if (!draft.firstName.trim() || !draft.lastName.trim()) {
    return { title: "Add your name", description: "First and last name are required." };
  }
  if (new Set(Object.values(draft.skillRankings)).size !== 4) {
    return { title: "Choose four different skills", description: "Each skill rank must be unique." };
  }
  const maxTrainingDays = draft.trainingPeriodUnit === "week" ? 7 : 31;
  if (
    !Number.isInteger(draft.trainingDaysPerUnit) ||
    draft.trainingDaysPerUnit < 0 ||
    draft.trainingDaysPerUnit > maxTrainingDays
  ) {
    return {
      title: "Check your training schedule",
      description: `Training days must be a whole number from 0 to ${maxTrainingDays} per ${draft.trainingPeriodUnit}.`,
    };
  }
  const experience = String(draft.experienceYears).trim();
  const isExperienceRange = ["0", "1 to 3", "4 to 6", "7 to 10", "10+"].includes(experience);
  const numericExperience = Number(experience);
  if (
    !experience ||
    (!isExperienceRange && (!Number.isFinite(numericExperience) || numericExperience < 0 || numericExperience > 100)) ||
    !Number.isFinite(draft.competitiveExperienceYears) ||
    draft.competitiveExperienceYears < 0 ||
    draft.competitiveExperienceYears > 100
  ) {
    return {
      title: "Check your playing experience",
      description: "Enter years from 0 to 100 for both experience fields.",
    };
  }
  return null;
}

function makeProfileSlug(name: string, userId?: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "player";
  const suffix = userId ? `-${userId.slice(-5)}` : "";
  const truncatedBase = base.slice(0, 50 - suffix.length).replace(/-+$/g, "") || "player";
  return `${truncatedBase}${suffix}`;
}

function normalizeBasketballPositions(value: unknown): Array<(typeof BASKETBALL_POSITIONS)[number]> {
  if (!Array.isArray(value)) return [];
  return value.filter((position): position is (typeof BASKETBALL_POSITIONS)[number] =>
    typeof position === "string" &&
    BASKETBALL_POSITIONS.includes(position as (typeof BASKETBALL_POSITIONS)[number])
  );
}

export function PlayerProfileSection({
  concise = false,
  onSaved,
}: {
  concise?: boolean;
  onSaved?: () => void;
} = {}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saved" | "unsaved" | "saving" | "error">("idle");
  const [wizardStep, setWizardStep] = useState(0);
  const [isPageJumpOpen, setIsPageJumpOpen] = useState(false);
  const [nextSessionCalendarOpen, setNextSessionCalendarOpen] = useState(false);
  const [nextSessionTime, setNextSessionTime] = useState("17:00");
  const autosaveBaselineRef = useRef<string | null>(null);
  const latestAutosaveFingerprintRef = useRef<string | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const [careerSkillDraft, setCareerSkillDraft] = useState<CareerSkillRatings>({
    skillBallHandling: 5,
    skillShooting: 5,
    skillPassing: 5,
    skillFinishing: 5,
    skillDefense: 5,
    skillBasketballIQ: 5,
    skillAthletics: 5,
  });

  const { data: profile, isLoading } = useQuery<PlayerProfile | null>({
    queryKey: ["/api/player-profile"],
  });

  const { data: userProfile, isLoading: isUserProfileLoading } = useQuery<UserProfile | null>({
    queryKey: ["/api/profile"],
  });

  const { data: careerProfile, isLoading: isCareerProfileLoading } = useQuery<any>({
    queryKey: ["/api/career"],
    enabled: concise,
  });

  useEffect(() => {
    if (!careerProfile) return;
    setCareerSkillDraft({
      skillBallHandling: careerProfile.skillBallHandling ?? 5,
      skillShooting: careerProfile.skillShooting ?? 5,
      skillPassing: careerProfile.skillPassing ?? 5,
      skillFinishing: careerProfile.skillFinishing ?? 5,
      skillDefense: careerProfile.skillDefense ?? 5,
      skillBasketballIQ: careerProfile.skillBasketballIQ ?? 5,
      skillAthletics: careerProfile.skillAthletics ?? 5,
    });
  }, [careerProfile]);

  const {
    data: playerSetupResponse,
    isLoading: isPlayerSetupLoading,
    isError: isPlayerSetupError,
    refetch: refetchPlayerSetup,
  } = useQuery<PlayerSetupResponse>({
    queryKey: ["/api/player-setup"],
    enabled: concise,
  });
  const [setupDraft, setSetupDraft] = useState<PlayerSetupAnswers | null>(null);
  useEffect(() => {
    const localDateTime = toLocalDateTimeInput(setupDraft?.nextSession);
    setNextSessionTime(localDateTime ? localDateTime.slice(11, 16) : "17:00");
  }, [setupDraft?.nextSession]);

  function updateSetupDraft<K extends keyof PlayerSetupAnswers>(
    key: K,
    value: PlayerSetupAnswers[K],
  ) {
    setSetupDraft((current) => current ? { ...current, [key]: value } : current);
  }

  const form = useForm<PlayerProfileFormData>({
    resolver: zodResolver(playerProfileFormSchema),
    defaultValues: {
      headline: "",
      bio: "",
      age: 0,
      skillLevel: "beginner",
      preferredWorkoutLoggingMode: null,
      birthMonth: null,
      birthYear: null,
      country: "USA",
      city: "",
      state: "",
      zipCode: "",
      jerseyNumber: 0,
      positions: [],
      gradeLevel: "",
      teamName: "",
      aspiration: "",
      focusSkill: null,
      primaryReason: null,
      competitiveBasketball: null,
      basketballLifestyle: [],
      cardCareerStats: ["ppg", "rpg", "apg"],
      displayStats: ["ppg", "height", "weight"],
      heightFeet: 0,
      heightInches: 0,
      weight: 0,
      wingspan: "",
      schoolName: "",
      gradYear: 0,
      gpa: "",
      highlightVideoUrl: "",
      socialTwitter: "",
      socialInstagram: "",
      socialTiktok: "",
      socialYoutube: "",
      isPublic: false,
      showSkills: true,
      showArchetype: true,
      showLocation: true,
      showPhysical: true,
      showAcademic: true,
      showSocialLinks: true,
      showEmail: false,
      showHighlightReel: true,
      showStats: true,
      showAchievements: true,
      showVideos: true,
      showPersonalRecords: true,
      showTrainingLog: false,
      cardShowPlayerCard: true,
      cardShowArchetype: true,
      cardShowBio: true,
      cardShowSocials: true,
      cardShowHighlightReel: true,
      cardShowMeasurements: false,
      cardShowAcademic: false,
    },
  });

  useEffect(() => {
    if (!concise || !playerSetupResponse || isCareerProfileLoading) return;
    const answers = playerSetupResponse.answers ?? {};
    const firstRunPreferences = readFirstRunTrainingPreferences();
    const positions = answers.positions !== undefined
      ? normalizeBasketballPositions(answers.positions)
      : normalizeBasketballPositions(careerProfile?.positions);
    const sessionLengthCandidate = answers.sessionLengthMinutes ?? firstRunPreferences.sessionLength;
    const sessionLengthMinutes = Number(sessionLengthCandidate);
    setSetupDraft({
      firstName: answers.firstName ?? user?.firstName ?? "",
      lastName: answers.lastName ?? user?.lastName ?? "",
      currentSituation: answers.currentSituation ?? PLAYER_SETUP_SITUATIONS[0],
      skillRankings: makeUniqueRankings(answers.skillRankings),
      skillRoles: [],
      primaryGoal: answers.primaryGoal ?? PLAYER_SETUP_GOALS[0],
      trainingDaysPerUnit: numberValue(
        answers.trainingDaysPerUnit ?? firstRunPreferences.trainingFrequency ?? firstRunPreferences.trainingDays,
        3,
      ),
      trainingPeriodUnit: answers.trainingPeriodUnit === "month" || (
        answers.trainingPeriodUnit === undefined && firstRunPreferences.frequencyUnit === "month"
      ) ? "month" : "week",
      experienceYears: experienceValue(answers.experienceYears),
      competitiveExperienceYears: numberValue(answers.competitiveExperienceYears, 0),
      teamName: answers.teamName ?? careerProfile?.teamName ?? "",
      teamRole: answers.teamRole ?? PLAYER_SETUP_TEAM_ROLES[0],
      positions,
      aspiration: careerProfile?.aspiration ?? "",
      gradeLevel: answers.gradeLevel ?? null,
      seriousness: answers.seriousness ?? null,
      trainingFrequency: answers.trainingFrequency ?? null,
      sessionLengthMinutes: Number.isFinite(sessionLengthMinutes) && sessionLengthMinutes > 0
        ? sessionLengthMinutes
        : null,
      nextSession: normalizeDateTime(answers.nextSession ?? firstRunPreferences.nextSession),
      teamType: answers.teamType ?? null,
    });
  }, [
    concise,
    playerSetupResponse,
    isCareerProfileLoading,
    careerProfile,
    user?.firstName,
    user?.lastName,
  ]);

  useEffect(() => {
    form.reset({
      headline: profile?.headline || "",
      bio: profile?.bio || "",
      age: userProfile?.age ?? 0,
      skillLevel: DIFFICULTY_LEVELS.includes(userProfile?.skillLevel as (typeof DIFFICULTY_LEVELS)[number])
        ? userProfile!.skillLevel as (typeof DIFFICULTY_LEVELS)[number]
        : "beginner",
      preferredWorkoutLoggingMode: userProfile?.preferredWorkoutLoggingMode ?? null,
      birthMonth: careerProfile?.birthMonth ?? null,
      birthYear: careerProfile?.birthYear ?? null,
      country: userProfile?.country || "USA",
      city: userProfile?.city || "",
      state: userProfile?.state || "",
      zipCode: (userProfile as any)?.zipCode || "",
      jerseyNumber: careerProfile?.jerseyNumber ?? 0,
      positions: concise && playerSetupResponse?.answers?.positions !== undefined
        ? normalizeBasketballPositions(playerSetupResponse.answers.positions)
        : normalizeBasketballPositions(careerProfile?.positions),
      gradeLevel: careerProfile?.gradeLevel
        ?? setupGradeToCareerGrade[playerSetupResponse?.answers?.gradeLevel ?? ""]
        ?? "",
      teamName: concise && typeof playerSetupResponse?.answers?.teamName === "string"
        ? playerSetupResponse.answers.teamName
        : careerProfile?.teamName ?? "",
      aspiration: careerProfile?.aspiration ?? "",
      focusSkill: careerProfile?.focusSkill ?? null,
      primaryReason: careerProfile?.primaryReason ?? null,
      competitiveBasketball: careerProfile?.competitiveBasketball ?? null,
      basketballLifestyle: careerProfile?.basketballLifestyle ?? [],
      cardCareerStats: profile?.cardCareerStats?.length
        ? profile.cardCareerStats.slice(0, 3)
        : ["ppg", "rpg", "apg"],
      displayStats: profile?.displayStats?.length
        ? profile.displayStats.slice(0, 3)
        : ["ppg", "height", "weight"],
      heightFeet: profile?.heightFeet || 0,
      heightInches: profile?.heightInches || 0,
      weight: profile?.weight || 0,
      wingspan: profile?.wingspan || "",
      schoolName: profile?.schoolName || "",
      gradYear: profile?.gradYear || 0,
      gpa: profile?.gpa || "",
      highlightVideoUrl: profile?.highlightVideoUrl || "",
      socialTwitter: profile?.socialTwitter || "",
      socialInstagram: profile?.socialInstagram || "",
      socialTiktok: profile?.socialTiktok || "",
      socialYoutube: profile?.socialYoutube || "",
      isPublic: profile?.isPublic ?? false,
      showSkills: profile?.showSkills ?? true,
      showArchetype: profile?.showArchetype ?? true,
      showLocation: profile?.showLocation ?? true,
      showPhysical: profile?.showPhysical ?? true,
      showAcademic: profile?.showAcademic ?? true,
      showSocialLinks: profile?.showSocialLinks ?? true,
      showEmail: profile?.showEmail ?? false,
      showHighlightReel: profile?.showHighlightReel ?? true,
      showStats: profile?.showStats ?? true,
      showAchievements: profile?.showAchievements ?? true,
      showVideos: profile?.showVideos ?? true,
      showPersonalRecords: profile?.showPersonalRecords ?? true,
      showTrainingLog: profile?.showTrainingLog ?? false,
      cardShowPlayerCard: profile?.cardShowPlayerCard ?? true,
      cardShowArchetype: profile?.cardShowArchetype ?? true,
      cardShowBio: profile?.cardShowBio ?? true,
      cardShowSocials: profile?.cardShowSocials ?? true,
      cardShowHighlightReel: profile?.cardShowHighlightReel ?? true,
      cardShowMeasurements: profile?.cardShowMeasurements ?? false,
      cardShowAcademic: profile?.cardShowAcademic ?? false,
    });
  }, [profile, userProfile, careerProfile, playerSetupResponse, concise, form]);

  const saveMutation = useMutation({
    mutationFn: async ({
      data,
      setupDraft: currentSetupDraft,
      careerSkillDraft: currentCareerSkillDraft,
    }: ProfileSaveVariables) => {
      if (concise && !currentSetupDraft) {
        throw new Error("Player setup answers could not be loaded. Reload the page and try again.");
      }
      const {
        city,
        state,
        zipCode,
        country,
        age,
        skillLevel,
        preferredWorkoutLoggingMode,
        birthMonth,
        birthYear,
        jerseyNumber,
        positions,
        gradeLevel,
        teamName,
        aspiration,
        focusSkill,
        primaryReason,
        competitiveBasketball,
        basketballLifestyle,
        ...playerFields
      } = data;
      const payload: any = { ...playerFields };
      const firstName = concise && currentSetupDraft
        ? currentSetupDraft.firstName.trim()
        : user?.firstName?.trim() || "";
      const lastName = concise && currentSetupDraft
        ? currentSetupDraft.lastName.trim()
        : user?.lastName?.trim() || "";
      const fullName = [firstName, lastName].filter(Boolean).join(" ")
        || user?.email?.split("@")[0]
        || "Player";
      payload.slug = makeProfileSlug(fullName, user?.id);
      const userProfileData = { ...(userProfile || {}) } as Record<string, unknown>;
      delete userProfileData.activityVisibility;
      if (payload.heightFeet === 0) payload.heightFeet = null;
      if (payload.heightInches === 0) payload.heightInches = null;
      if (payload.weight === 0) payload.weight = null;
      if (payload.gradYear === 0) payload.gradYear = null;
      if (payload.headline === "") payload.headline = null;
      if (payload.bio === "") payload.bio = null;
      if (payload.wingspan === "") payload.wingspan = null;
      if (payload.schoolName === "") payload.schoolName = null;
      if (payload.gpa === "") payload.gpa = null;
      if (payload.highlightVideoUrl === "") payload.highlightVideoUrl = null;
      if (payload.socialTwitter === "") payload.socialTwitter = null;
      if (payload.socialInstagram === "") payload.socialInstagram = null;
      if (payload.socialTiktok === "") payload.socialTiktok = null;
      if (payload.socialYoutube === "") payload.socialYoutube = null;
      if (concise && currentSetupDraft) {
        const [,, , , savedPlayerProfile] = await Promise.all([
          apiRequest("PUT", "/api/user/name", { firstName, lastName }),
          apiRequest("PUT", "/api/player-setup", {
          answers: {
            firstName,
            lastName,
            currentSituation: currentSetupDraft.currentSituation,
            skillRankings: currentSetupDraft.skillRankings,
            skillRoles: PLAYER_SETUP_RANK_FIELDS.map(({ key }) => currentSetupDraft.skillRankings[key]),
            primaryGoal: currentSetupDraft.primaryGoal,
            seriousness: currentSetupDraft.seriousness ?? null,
            trainingFrequency: currentSetupDraft.trainingFrequency ?? null,
            trainingDaysPerUnit: currentSetupDraft.trainingDaysPerUnit,
            trainingPeriodUnit: currentSetupDraft.trainingPeriodUnit,
            sessionLengthMinutes: currentSetupDraft.sessionLengthMinutes ?? null,
            nextSession: currentSetupDraft.nextSession ?? null,
            experienceYears: currentSetupDraft.experienceYears,
            competitiveExperienceYears: currentSetupDraft.competitiveExperienceYears,
            gradeLevel: gradeLevel ? careerGradeToSetupGrade[gradeLevel] ?? null : null,
            teamType: currentSetupDraft.teamType ?? null,
            teamName: teamName?.trim() || "",
            teamRole: currentSetupDraft.teamRole,
            positions,
          },
          }),
          apiRequest("PUT", "/api/profile", {
            ...userProfileData,
            country: country || "USA",
            city: city || "",
            state: state || "",
            zipCode: zipCode || "",
            displayName: fullName,
            age: age || null,
            skillLevel,
            preferredWorkoutLoggingMode,
          }),
          apiRequest("PUT", "/api/career", {
          jerseyNumber,
          positions,
          birthMonth,
          birthYear,
          gradeLevel: gradeLevel || null,
          teamName: teamName || null,
          aspiration: aspiration || null,
          focusSkill,
          primaryReason,
          competitiveBasketball,
          basketballLifestyle,
          ...(birthYear != null ? {
            isMinor: new Date().getFullYear() - birthYear < 18 ||
              (new Date().getFullYear() - birthYear === 18 &&
                birthMonth != null && birthMonth > new Date().getMonth() + 1),
          } : {}),
          schoolName: payload.schoolName,
          ...currentCareerSkillDraft,
          }),
          apiRequest("PUT", "/api/player-profile", payload),
        ]);
        return await savedPlayerProfile.json() as PlayerProfile;
      }
      await apiRequest("PUT", "/api/profile", {
        ...userProfileData,
        country: country || "USA",
        city: city || "",
        state: state || "",
        zipCode: zipCode || "",
        displayName: fullName,
        age: age || null,
        skillLevel,
        preferredWorkoutLoggingMode,
      });
      const savedPlayerProfile = await apiRequest("PUT", "/api/player-profile", payload);
      return await savedPlayerProfile.json() as PlayerProfile;
    },
    onSuccess: (savedPlayerProfile: PlayerProfile, variables: ProfileSaveVariables) => {
      if (!variables.exitAfterSave) return;
      queryClient.setQueryData(["/api/player-profile"], savedPlayerProfile);
      const keysToRefresh = ["/api/player-profile", "/api/profile", "/api/user/location"];
      if (concise) {
        keysToRefresh.push(
          "/api/career",
          "/api/stats/career",
          "/api/player-setup",
          "/api/auth/user",
        );
      }
      for (const slug of new Set([profile?.slug, savedPlayerProfile.slug].filter(Boolean))) {
        void queryClient.invalidateQueries({ queryKey: ["/api/player", slug] });
      }
      void Promise.all(keysToRefresh.map(queryKey =>
        queryClient.invalidateQueries({ queryKey: [queryKey] }),
      ));
      toast({
        title: "Profile Saved",
        description: "Your player profile has been updated.",
      });
      if (concise) {
        onSaved?.();
      }
    },
    onError: (error: any, variables: ProfileSaveVariables) => {
      if (!variables.exitAfterSave) {
        setAutosaveStatus("error");
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to save profile.",
        variant: "destructive",
      });
    },
  });

  const enqueueProfileSave = useCallback((variables: ProfileSaveVariables) => {
    const queuedSave = saveQueueRef.current.then(() => saveMutation.mutateAsync(variables));
    saveQueueRef.current = queuedSave.then(() => undefined, () => undefined);
    return queuedSave;
  }, [saveMutation.mutateAsync]);

  const watchedFormSnapshot = JSON.stringify(form.watch());
  const setupDraftSnapshot = JSON.stringify(setupDraft);
  const careerSkillSnapshot = JSON.stringify(careerSkillDraft);
  const autosaveFingerprint = JSON.stringify({
    form: watchedFormSnapshot,
    setup: setupDraftSnapshot,
    skills: careerSkillSnapshot,
  });
  latestAutosaveFingerprintRef.current = autosaveFingerprint;

  useEffect(() => {
    if (
      !concise ||
      isLoading ||
      isUserProfileLoading ||
      isCareerProfileLoading ||
      isPlayerSetupLoading ||
      !setupDraft
    ) return;

    if (autosaveBaselineRef.current === null) {
      autosaveBaselineRef.current = autosaveFingerprint;
      setAutosaveStatus("saved");
      return;
    }
    if (autosaveFingerprint === autosaveBaselineRef.current) return;

    setAutosaveStatus("unsaved");
    const timeout = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      const parsed = playerProfileFormSchema.safeParse(form.getValues());
      const setupIssue = getSetupDraftValidationIssue(setupDraft);
      if (!parsed.success || setupIssue) {
        setAutosaveStatus("error");
        return;
      }

      setAutosaveStatus("saving");
      void enqueueProfileSave({
        data: parsed.data,
        setupDraft,
        careerSkillDraft,
        exitAfterSave: false,
      }).then(() => {
        autosaveBaselineRef.current = autosaveFingerprint;
        setAutosaveStatus(
          latestAutosaveFingerprintRef.current === autosaveFingerprint ? "saved" : "unsaved",
        );
      }).catch(() => {
        setAutosaveStatus("error");
      });
    }, 700);
    autosaveTimerRef.current = timeout;

    return () => {
      window.clearTimeout(timeout);
      if (autosaveTimerRef.current === timeout) autosaveTimerRef.current = null;
    };
  }, [
    concise,
    isLoading,
    isUserProfileLoading,
    isCareerProfileLoading,
    isPlayerSetupLoading,
    setupDraft,
    careerSkillDraft,
    autosaveFingerprint,
    enqueueProfileSave,
    form,
  ]);

  useEffect(() => () => {
    if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "image/heif"];
    const contentType = file.type || "image/jpeg";
    const fileName = file.name || "photo.jpg";
    if (file.type && !allowedTypes.includes(file.type)) {
      toast({ title: "Invalid file type", description: "Please upload a JPEG, PNG, GIF, WebP, or HEIC image.", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10MB.", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const urlRes = await apiRequest("POST", "/api/user/uploads/photo-url", {
        name: fileName,
        size: file.size,
        contentType,
      });
      const { uploadURL, objectPath } = await urlRes.json();

      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Upload failed");

      await apiRequest("PUT", "/api/profile", { ...(userProfile || {}), profilePhotoUrl: objectPath });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({ title: "Photo updated" });
    } catch (err) {
      toast({ title: "Upload failed", description: "Could not upload photo. Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const profilePhotoSrc = userProfile?.profilePhotoUrl
    ? getObjectUrl(userProfile.profilePhotoUrl)
    : (user?.profileImageUrl ? getObjectUrl(user.profileImageUrl) : undefined);

  const getInitials = () => {
    if (user?.firstName && user?.lastName) return `${user.firstName[0]}${user.lastName[0]}`;
    if (user?.firstName) return user.firstName[0];
    return "?";
  };

  const onSubmit = (data: PlayerProfileFormData) => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    if (concise) {
      if (!setupDraft) {
        toast({
          title: "Player setup still loading",
          description: "Wait for your setup answers to load, then try saving again.",
          variant: "destructive",
        });
        return;
      }
      const setupIssue = getSetupDraftValidationIssue(setupDraft);
      if (setupIssue) {
        toast({ ...setupIssue, variant: "destructive" });
        return;
      }
    }
    void enqueueProfileSave({
      data,
      setupDraft,
      careerSkillDraft,
      exitAfterSave: true,
    }).catch(() => {});
  };

  const onInvalid = (errors: any) => {
    const firstError = Object.values(errors)[0] as { message?: string } | undefined;
    toast({
      title: "Check your profile details",
      description: firstError?.message || "Review the highlighted fields before saving.",
      variant: "destructive",
    });
  };

  if (concise && isPlayerSetupError) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-zinc-950 p-4" role="alert">
        <p className="text-sm font-semibold text-zinc-100">Player setup answers could not be loaded.</p>
        <p className="mt-1 text-xs text-zinc-400">Retry before editing so your saved answers are not overwritten.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void refetchPlayerSetup()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (
    isLoading ||
    isUserProfileLoading ||
    (concise && (isCareerProfileLoading || isPlayerSetupLoading || !setupDraft))
  ) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return (
    <div className={concise ? "flex h-full min-h-0 flex-col" : "space-y-6"}>
      {concise && (
        <div className="flex min-h-10 shrink-0 items-center gap-2">
          <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-bold uppercase tracking-wide text-white" data-testid="text-page-title">
            {conciseProfileSteps[wizardStep]?.title || conciseProfileSteps[0].title}
          </h1>
          {autosaveStatus !== "idle" && (
            <span className="shrink-0 text-[9px] text-zinc-500" aria-live="polite" data-testid="text-profile-autosave-status">
              {autosaveStatus === "saving" ? "Saving…" :
                autosaveStatus === "saved" ? "Saved" :
                  autosaveStatus === "unsaved" ? "Unsaved" : "Not saved"}
            </span>
          )}
          <span className="whitespace-nowrap text-[11px] font-medium text-zinc-400" data-testid="text-profile-step-count">
            {wizardStep + 1} / {conciseProfileSteps.length}
          </span>
          <Dialog open={isPageJumpOpen} onOpenChange={setIsPageJumpOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full border border-orange-500/55 bg-white/[0.04] text-white hover:bg-white/10"
                aria-label="Open page list"
                data-testid="button-profile-page-list"
              >
                <List className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80dvh] max-w-sm overflow-y-auto rounded-2xl border-orange-500/40 bg-zinc-950/95 text-white shadow-2xl backdrop-blur-xl">
              <DialogHeader>
                <DialogTitle className="font-heading uppercase tracking-wide">Go to page</DialogTitle>
              </DialogHeader>
              <div className="grid gap-2">
                {conciseProfileSteps.map((step, index) => (
                  <Button
                    key={step.title}
                    type="button"
                    variant="outline"
                    className={`h-10 justify-start rounded-xl border-orange-500/40 text-left ${
                      wizardStep === index ? "bg-white/10 text-white" : "bg-transparent text-zinc-300"
                    }`}
                    onClick={() => {
                      setWizardStep(index);
                      setIsPageJumpOpen(false);
                    }}
                    data-testid={`button-profile-page-${index + 1}`}
                  >
                    <span className="mr-2 w-5 text-xs text-zinc-500">{index + 1}</span>
                    {step.title}
                  </Button>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-full border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
            onClick={() => void form.handleSubmit(onSubmit, onInvalid)()}
            aria-label="Save and exit profile editor"
            title="Save and exit"
            data-testid="button-profile-exit"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      {!concise && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={profilePhotoSrc} />
                  <AvatarFallback className="bg-primary text-2xl text-primary-foreground">
                    {getInitials()}
                  </AvatarFallback>
                </Avatar>
                <label
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90"
                  data-testid="button-upload-player-photo"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <div className="text-[10px] font-medium text-white">...</div>
                  </div>
                )}
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold" data-testid="text-player-name">
                  {user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user?.firstName || "Player"}
                </p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Form {...form}>
        <form
          onSubmit={(event) => {
            if (concise) {
              event.preventDefault();
              return;
            }
            void form.handleSubmit(onSubmit)(event);
          }}
          onKeyDown={(event) => {
            if (!concise || event.key !== "Enter") return;
            const target = event.target as HTMLElement;
            const isMultilineOrSelect = target.tagName === "TEXTAREA" || target.getAttribute("role") === "combobox";
            const isSaveButton = target.closest("button")?.dataset.testid === "button-save-profile";
            if (!isMultilineOrSelect && !isSaveButton) event.preventDefault();
          }}
          className={concise ? "flex min-h-0 flex-1 flex-col" : "space-y-6"}
        >
          <div className={concise ? "min-h-0 overflow-hidden space-y-2" : "space-y-6"}>
          {!concise && <Card>
            <CardHeader>
              <CardTitle className="text-lg">About</CardTitle>
              <CardDescription>Tell coaches and recruiters about yourself</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="headline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Headline</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='e.g. "Class of 2027 | Point Guard | Dallas, TX"'
                        data-testid="input-headline"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Write a short bio about your basketball journey, goals, and what makes you stand out..."
                        className="min-h-[100px] resize-none"
                        data-testid="input-bio"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>}

          <Card className={concise ? "border-0 bg-transparent shadow-none" : "contents"}>
            {concise && (
              <CardHeader className="hidden" />
            )}
            <CardContent className={concise ? "space-y-2 px-0 pb-0 pt-0" : "contents"}>
              {concise && (
                <>
                  {wizardStep === 0 && <section className="space-y-2">
                    {setupDraft && (
                      <div className="grid grid-cols-2 gap-2">
                        <label className="grid gap-1">
                          <span className={conciseProfileLabelClass}>First name</span>
                          <Input
                            className={conciseProfileInputClass}
                            value={setupDraft.firstName}
                            onChange={(event) => updateSetupDraft("firstName", event.target.value)}
                            maxLength={80}
                            autoComplete="given-name"
                            data-testid="input-setup-first-name"
                          />
                        </label>
                        <label className="grid gap-1">
                          <span className={conciseProfileLabelClass}>Last name</span>
                          <Input
                            className={conciseProfileInputClass}
                            value={setupDraft.lastName}
                            onChange={(event) => updateSetupDraft("lastName", event.target.value)}
                            maxLength={80}
                            autoComplete="family-name"
                            data-testid="input-setup-last-name"
                          />
                        </label>
                        <label className="grid gap-2">
                          <span className={conciseProfileLabelClass}>Where are you in basketball?</span>
                          <Select
                            value={setupDraft.currentSituation}
                            onValueChange={(value) => updateSetupDraft("currentSituation", value)}
                          >
                            <SelectTrigger className={conciseProfileSelectClass} data-testid="select-current-situation">
                              <SelectValue placeholder="Select your level" />
                            </SelectTrigger>
                            <SelectContent>
                              {PLAYER_SETUP_SITUATIONS.map((situation) => (
                                <SelectItem key={situation} value={situation}>{situation}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </label>
                        <FormField
                          control={form.control}
                          name="aspiration"
                          render={({ field }) => (
                            <FormItem className="space-y-2">
                              <FormLabel className={conciseProfileLabelClass}>Basketball goal</FormLabel>
                              <Select value={field.value || ""} onValueChange={field.onChange}>
                                <FormControl>
                                  <SelectTrigger className={conciseProfileSelectClass} data-testid="select-profile-aspiration">
                                    <SelectValue placeholder="Choose your goal" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {BASKETBALL_ASPIRATIONS.map((aspiration) => (
                                    <SelectItem key={aspiration} value={aspiration}>
                                      {aspirationLabels[aspiration] || aspiration}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="primaryReason"
                          render={({ field }) => (
                            <FormItem className="col-span-2 space-y-1">
                              <FormLabel className={conciseProfileLabelClass}>Main reason for using PLAYR1</FormLabel>
                              <Select
                                value={field.value ?? ""}
                                onValueChange={field.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger className={conciseProfileSelectClass} data-testid="select-primary-reason">
                                    <SelectValue placeholder="Choose one" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {getLegacyPrimaryReasonLabel(field.value) && (
                                    <SelectItem value={field.value!} disabled>
                                      {getLegacyPrimaryReasonLabel(field.value)}
                                    </SelectItem>
                                  )}
                                  {playerPrimaryReasonOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="skillLevel"
                          render={({ field }) => (
                            <FormItem className="space-y-2">
                              <FormLabel className={conciseProfileLabelClass}>Community skill level</FormLabel>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <FormControl>
                                  <SelectTrigger className={conciseProfileSelectClass} data-testid="select-community-skill-level">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {DIFFICULTY_LEVELS.map((level) => (
                                    <SelectItem key={level} value={level} className="capitalize">{level}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="jerseyNumber"
                          render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel className={conciseProfileLabelClass}>Jersey #</FormLabel>
                              <FormControl>
                                <Input
                                className={conciseProfileInputClass}
                                  type="number"
                                  min={0}
                                  max={99}
                                  placeholder="0"
                                  data-testid="input-jersey-number"
                                  {...field}
                                  onChange={(event) => field.onChange(Number(event.target.value) || 0)}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <p className={conciseProfileLabelClass}>Position(s)</p>
                      <div className="flex flex-wrap gap-2">
                        {BASKETBALL_POSITIONS.map((position) => {
                          const selected = form.watch("positions").includes(position);
                          return (
                            <button
                              key={position}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                const positions = form.getValues("positions");
                                const nextPositions = positions.includes(position)
                                  ? positions.filter((item) => item !== position)
                                  : [...positions, position];
                                form.setValue("positions", nextPositions, { shouldDirty: true });
                                updateSetupDraft("positions", nextPositions);
                              }}
                              className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ${
                                selected
                                  ? "border-orange-400/80 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                                  : "border-orange-500/30 bg-white/[0.025] text-zinc-400 hover:border-orange-400/70 hover:text-zinc-200"
                              }`}
                              data-testid={`button-setup-position-${position.toLowerCase()}`}
                            >
                              {position}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>}
                  {wizardStep === 1 && setupDraft && <section className="space-y-3">
                    <fieldset className="space-y-2">
                      <legend className={conciseProfileLabelClass}>Rank your skills</legend>
                      <div className="grid grid-cols-2 gap-3">
                        {PLAYER_SETUP_RANK_FIELDS.map(({ key, label }) => (
                          <label key={key} className="min-w-0 space-y-2">
                            <span className={`${conciseProfileLabelClass} text-[9px]`}>{label}</span>
                            <Select
                              value={setupDraft.skillRankings[key]}
                              onValueChange={(value) => updateSetupDraft("skillRankings", {
                                ...setupDraft.skillRankings,
                                [key]: value,
                              })}
                            >
                              <SelectTrigger className={conciseProfileSelectClass} data-testid={`select-skill-${key}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PLAYER_SETUP_SKILLS.map((skill) => (
                                  <SelectItem
                                    key={skill}
                                    value={skill}
                                    disabled={Object.entries(setupDraft.skillRankings).some(([otherKey, otherValue]) =>
                                      otherKey !== key && otherValue === skill
                                    )}
                                  >
                                    {skill}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="min-w-0 space-y-1">
                        <span className={conciseProfileLabelClass}>Main goal</span>
                        <Select
                          value={setupDraft.primaryGoal}
                          onValueChange={(value) => updateSetupDraft("primaryGoal", value)}
                        >
                          <SelectTrigger className={conciseProfileSelectClass} data-testid="select-primary-goal">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PLAYER_SETUP_GOALS.map((goal) => (
                              <SelectItem key={goal} value={goal}>{goal}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>
                      <FormField
                        control={form.control}
                        name="focusSkill"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel className={conciseProfileLabelClass}>Primary skill focus</FormLabel>
                            <Select
                              value={field.value || "none"}
                              onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                            >
                              <FormControl>
                                <SelectTrigger className={conciseProfileSelectClass} data-testid="select-focus-skill">
                                  <SelectValue placeholder="Choose a skill" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="none">Not set</SelectItem>
                                {DRILL_CATEGORIES.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />
                    </div>
                  </section>}
                  {wizardStep === 2 && <section className="grid grid-cols-1 gap-y-3">
                    {careerSkillFields.map(({ key, label }) => (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <label htmlFor={`profile-${key}`} className={conciseProfileLabelClass}>{label}</label>
                          <span className="font-heading text-sm text-white">{careerSkillDraft[key]}</span>
                        </div>
                        <Slider
                          id={`profile-${key}`}
                          min={1}
                          max={10}
                          step={1}
                          value={[careerSkillDraft[key]]}
                          onValueChange={([value]) => setCareerSkillDraft((current) => ({ ...current, [key]: value }))}
                          aria-label={`${label} rating`}
                          data-testid={`slider-${key}`}
                        />
                      </div>
                    ))}
                  </section>}
                  {wizardStep === 3 && setupDraft && <section className="grid grid-cols-2 gap-2">
                    <label className="col-span-2 min-w-0 space-y-1">
                      <span className={conciseProfileLabelClass}>Training days per</span>
                      <div className="grid grid-cols-[0.8fr_1.2fr] gap-3">
                        <Input
                          className={conciseProfileInputClass}
                          type="number"
                          min={0}
                          max={setupDraft.trainingPeriodUnit === "week" ? 7 : 31}
                          step={1}
                          value={setupDraft.trainingDaysPerUnit}
                          onChange={(event) => updateSetupDraft("trainingDaysPerUnit", Number(event.target.value))}
                          data-testid="input-training-days"
                        />
                        <Select
                          value={setupDraft.trainingPeriodUnit}
                          onValueChange={(value: "week" | "month") => updateSetupDraft("trainingPeriodUnit", value)}
                        >
                          <SelectTrigger className={conciseProfileSelectClass} data-testid="select-training-period">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="week">per week</SelectItem>
                            <SelectItem value="month">per month</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </label>
                    <label className="min-w-0 space-y-1">
                      <span className={conciseProfileLabelClass}>Usual session length</span>
                      <Select
                        value={setupDraft.sessionLengthMinutes ? String(setupDraft.sessionLengthMinutes) : "none"}
                        onValueChange={(value) => updateSetupDraft("sessionLengthMinutes", value === "none" ? null : Number(value))}
                      >
                        <SelectTrigger className={conciseProfileSelectClass} data-testid="select-session-length">
                          <SelectValue placeholder="Choose session length" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not set</SelectItem>
                          {[20, 30, 45, 60, 75, 90].map((minutes) => (
                            <SelectItem key={minutes} value={String(minutes)}>{minutes} minutes</SelectItem>
                          ))}
                          {setupDraft.sessionLengthMinutes && ![20, 30, 45, 60, 75, 90].includes(setupDraft.sessionLengthMinutes) && (
                            <SelectItem value={String(setupDraft.sessionLengthMinutes)}>{setupDraft.sessionLengthMinutes} minutes</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </label>
                    <div className="min-w-0 space-y-1">
                      <span id="label-next-session" className={conciseProfileLabelClass}>Next planned training</span>
                      <Popover open={nextSessionCalendarOpen} onOpenChange={setNextSessionCalendarOpen}>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            aria-labelledby="label-next-session"
                            className={`${conciseProfileInputClass} flex w-full items-center justify-between gap-2 text-left`}
                            data-testid="button-next-session-calendar"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <CalendarDays className="h-4 w-4 shrink-0 text-orange-400" />
                              <span className={`truncate ${setupDraft.nextSession ? "text-white" : "text-zinc-500"}`}>
                                {setupDraft.nextSession && !Number.isNaN(new Date(setupDraft.nextSession).getTime())
                                  ? new Date(setupDraft.nextSession).toLocaleString(undefined, {
                                      weekday: "short",
                                      month: "short",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })
                                  : "Choose date and time"}
                              </span>
                            </span>
                            <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${nextSessionCalendarOpen ? "rotate-180" : ""}`} />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          align="start"
                          side="bottom"
                          sideOffset={8}
                          className="w-[min(21rem,calc(100vw-2.5rem))] border border-white/10 bg-zinc-950/95 p-3 text-zinc-100 shadow-[0_16px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl"
                        >
                          <div className="mb-1 flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">
                            <CalendarDays className="h-3.5 w-3.5" /> Pick your next session
                          </div>
                          <Calendar
                            mode="single"
                            selected={setupDraft.nextSession && !Number.isNaN(new Date(setupDraft.nextSession).getTime())
                              ? new Date(setupDraft.nextSession)
                              : undefined}
                            onSelect={(date) => {
                              if (!date) return;
                              const [hours, minutes] = nextSessionTime.split(":").map(Number);
                              const selectedDate = new Date(date);
                              selectedDate.setHours(hours, minutes, 0, 0);
                              updateSetupDraft("nextSession", selectedDate.toISOString());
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
                            data-testid="calendar-next-session"
                          />
                          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-1 pt-3">
                            <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              <Clock3 className="h-3.5 w-3.5 text-orange-400" /> Time
                            </span>
                            <input
                              type="time"
                              value={nextSessionTime}
                              onChange={(event) => {
                                const time = event.currentTarget.value;
                                setNextSessionTime(time);
                                if (!setupDraft.nextSession) return;
                                const date = new Date(setupDraft.nextSession);
                                if (Number.isNaN(date.getTime())) return;
                                const [hours, minutes] = time.split(":").map(Number);
                                date.setHours(hours, minutes, 0, 0);
                                updateSetupDraft("nextSession", date.toISOString());
                              }}
                              aria-label="Next planned training time"
                              className="h-9 rounded-full border border-orange-500/25 bg-black/70 px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-orange-400"
                              data-testid="input-next-session-time"
                            />
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => updateSetupDraft("nextSession", null)}
                              className="h-8 rounded-lg px-2 text-xs font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
                              data-testid="button-clear-next-session"
                            >
                              Clear date
                            </button>
                            <button
                              type="button"
                              onClick={() => setNextSessionCalendarOpen(false)}
                              className="h-8 rounded-lg border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-white transition hover:border-orange-400/40 hover:bg-white/10"
                              data-testid="button-done-next-session"
                            >
                              Done
                            </button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <label className="min-w-0 space-y-1">
                      <span className={conciseProfileLabelClass}>How seriously do you train?</span>
                      <Select
                        value={setupDraft.seriousness || "none"}
                        onValueChange={(value) => updateSetupDraft("seriousness", value === "none" ? null : value)}
                      >
                        <SelectTrigger className={conciseProfileSelectClass} data-testid="select-training-seriousness">
                          <SelectValue placeholder="Choose one" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not set</SelectItem>
                          {playerSetupSeriousnessOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </label>
                    <FormField
                      control={form.control}
                      name="preferredWorkoutLoggingMode"
                      render={({ field }) => (
                        <FormItem className="col-span-2 space-y-1">
                          <FormLabel className={conciseProfileLabelClass}>Workout logging preference</FormLabel>
                          <Select
                            value={field.value ?? ""}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger className={conciseProfileSelectClass} data-testid="select-workout-logging-mode">
                                <SelectValue placeholder="Not set" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="complete">Quick Complete</SelectItem>
                              <SelectItem value="track">Track Stats</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <div className="col-span-2 grid grid-cols-2 gap-2">
                      <label className="min-w-0 space-y-2">
                        <span className={conciseProfileLabelClass}>Years playing basketball</span>
                        <Input
                          className={conciseProfileInputClass}
                          type="text"
                          inputMode="numeric"
                          value={String(setupDraft.experienceYears)}
                          onChange={(event) => {
                            const value = event.target.value;
                            const numeric = Number(value);
                            updateSetupDraft(
                              "experienceYears",
                              value !== "" && Number.isFinite(numeric) ? numeric : value,
                            );
                          }}
                          data-testid="input-experience-years"
                        />
                      </label>
                      <label className="min-w-0 space-y-2">
                        <span className={conciseProfileLabelClass}>Competitive years</span>
                        <Input
                          className={conciseProfileInputClass}
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          value={setupDraft.competitiveExperienceYears}
                          onChange={(event) => updateSetupDraft("competitiveExperienceYears", Number(event.target.value))}
                          data-testid="input-competitive-experience-years"
                        />
                      </label>
                    </div>
                  </section>}
                  {wizardStep === 4 && setupDraft && <section className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <FormField
                        control={form.control}
                        name="teamName"
                        render={({ field }) => (
                          <FormItem className="min-w-0 space-y-1">
                            <FormLabel className={conciseProfileLabelClass}>Team name</FormLabel>
                            <FormControl>
                              <Input
                                className={conciseProfileInputClass}
                                placeholder="Team name"
                                maxLength={120}
                                {...field}
                                onChange={(event) => {
                                  field.onChange(event);
                                  updateSetupDraft("teamName", event.target.value);
                                }}
                                data-testid="input-setup-team-name"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <label className="min-w-0 space-y-1">
                        <span className={conciseProfileLabelClass}>Current team role</span>
                        <Select
                          value={setupDraft.teamRole}
                          onValueChange={(value) => updateSetupDraft("teamRole", value)}
                        >
                          <SelectTrigger className={conciseProfileSelectClass} data-testid="select-team-role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PLAYER_SETUP_TEAM_ROLES.map((role) => (
                              <SelectItem key={role} value={role}>{role}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </label>
                      <label className="min-w-0 space-y-1">
                        <span className={conciseProfileLabelClass}>Team type</span>
                        <Select
                          value={setupDraft.teamType || "none"}
                          onValueChange={(value) => updateSetupDraft("teamType", value === "none" ? null : value)}
                        >
                          <SelectTrigger className={conciseProfileSelectClass} data-testid="select-team-type">
                            <SelectValue placeholder="Choose team type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Not set</SelectItem>
                            {playerSetupTeamTypeOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </label>
                      <FormField
                        control={form.control}
                        name="competitiveBasketball"
                        render={({ field }) => (
                          <FormItem className="min-w-0 space-y-1">
                            <FormLabel className={conciseProfileLabelClass}>Do you play competitive basketball?</FormLabel>
                            <Select
                              value={field.value == null ? "none" : field.value ? "yes" : "no"}
                              onValueChange={(value) => field.onChange(value === "none" ? null : value === "yes")}
                            >
                              <FormControl>
                                <SelectTrigger className={conciseProfileSelectClass} data-testid="select-competitive-basketball">
                                  <SelectValue placeholder="Choose one" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="none">Not set</SelectItem>
                                <SelectItem value="yes">Yes</SelectItem>
                                <SelectItem value="no">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />
                    </div>
                  </section>}
                  {wizardStep === 6 && <section className="space-y-2">
                    <FormField
                      control={form.control}
                      name="headline"
                      render={({ field }) => (
                        <FormItem className="space-y-1">
                          <FormLabel className={conciseProfileLabelClass}>Headline</FormLabel>
                          <FormControl>
                            <Input className={conciseProfileInputClass} placeholder="A quick introduction" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className={conciseProfileLabelClass}>Bio</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={2}
                              className={`${conciseProfileInputClass} min-h-[68px] resize-none py-2`}
                              placeholder="A few lines about your game and goals"
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <div className="space-y-2">
                      <p className={conciseProfileLabelClass}>Basketball lifestyle</p>
                      <div className="flex flex-wrap gap-2">
                        {basketballLifestyleOptions.map((option) => {
                          const selected = form.watch("basketballLifestyle").includes(option.value);
                          return (
                            <button
                              key={option.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                const selectedValues = form.getValues("basketballLifestyle");
                                form.setValue(
                                  "basketballLifestyle",
                                  selected
                                    ? selectedValues.filter((value) => value !== option.value)
                                    : [...selectedValues, option.value],
                                  { shouldDirty: true },
                                );
                              }}
                              className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ${
                                selected
                                  ? "border-orange-400/80 bg-white/10 text-white"
                                  : "border-orange-500/30 bg-white/[0.025] text-zinc-400 hover:border-orange-400/70 hover:text-zinc-200"
                              }`}
                              data-testid={`button-basketball-lifestyle-${option.value}`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>}
                  {wizardStep === 7 && <section className="space-y-2">
                    <div
                      aria-label="Profile name"
                      className="rounded-xl border border-orange-500/40 bg-white/[0.025] px-3 py-2 text-sm font-medium text-white"
                    >
                      {`${setupDraft?.firstName || ""} ${setupDraft?.lastName || ""}`.trim()}
                    </div>
                    <FormField
                      control={form.control}
                      name="highlightVideoUrl"
                      render={({ field }) => (
                        <FormItem className="space-y-1">
                          <FormLabel className={conciseProfileLabelClass}>Highlight video</FormLabel>
                          <FormControl>
                            <Input className={conciseProfileInputClass} placeholder="Paste video link" data-testid="input-highlight-video" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        ["socialTwitter", "Twitter / X", "@handle"],
                        ["socialInstagram", "Instagram", "@handle"],
                        ["socialTiktok", "TikTok", "@handle"],
                        ["socialYoutube", "YouTube", "Channel URL"],
                      ] as const).map(([name, label, placeholder]) => (
                        <FormField
                          key={name}
                          control={form.control}
                          name={name}
                          render={({ field }) => (
                            <FormItem className="min-w-0 space-y-1">
                              <FormLabel className={`${conciseProfileLabelClass} text-[9px]`}>{label}</FormLabel>
                              <FormControl>
                                <Input className={conciseProfileInputClass} placeholder={placeholder} data-testid={`input-${name}`} {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  </section>}
                </>
              )}

          {(!concise || wizardStep === 4) && <Card className={concise ? "contents" : undefined}>
            <CardHeader className={concise ? "hidden" : undefined}>
              <CardTitle className={`flex items-center gap-2 ${concise ? "text-xs" : "text-lg"}`}>
                <MapPin className={concise ? "h-4 w-4 text-orange-400" : "h-5 w-5"} />
                Location
              </CardTitle>
            </CardHeader>
            <CardContent className={concise ? "grid grid-cols-2 gap-2 p-0" : "space-y-4"}>
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem className={concise ? "col-span-2 space-y-1" : undefined}>
                    <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Country</FormLabel>
                    <Select onValueChange={v => { field.onChange(v); form.setValue("state", ""); }} value={field.value || "USA"}>
                      <FormControl>
                        <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-country">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COUNTRIES.map(c => (
                          <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className={`col-span-2 grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-1" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>City</FormLabel>
                      <FormControl>
                        <Input className={concise ? conciseProfileInputClass : undefined} placeholder="Your city" data-testid="input-city" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => {
                    const countryVal = form.watch("country") || "USA";
                    return (
                      <FormItem className={concise ? "space-y-1" : undefined}>
                        <FormLabel className={concise ? conciseProfileLabelClass : undefined}>
                          {countryVal === "USA" ? "State" : countryVal === "CAN" ? "Province" : "Region / Province"}
                        </FormLabel>
                        {countryVal === "USA" ? (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-state">
                                <SelectValue placeholder="Select state" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {US_STATES.map(st => (
                                <SelectItem key={st} value={st}>{st}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : countryVal === "CAN" ? (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-province">
                                <SelectValue placeholder="Select province" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CANADIAN_PROVINCES.map(p => (
                                <SelectItem key={p.code} value={p.code}>{p.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <FormControl>
                            <Input className={concise ? conciseProfileInputClass : undefined} placeholder="Region / Province (optional)" data-testid="input-region" {...field} />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                {concise && (
                  <FormField
                    control={form.control}
                    name="zipCode"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className={conciseProfileLabelClass}>Postal code</FormLabel>
                        <FormControl>
                          <Input className={conciseProfileInputClass} placeholder="Postal code" data-testid="input-profile-postal-code" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </CardContent>
          </Card>}

          {(!concise || wizardStep === 5) && <Card className={concise ? "contents" : undefined}>
            <CardHeader className={concise ? "hidden" : undefined}>
              <CardTitle className={`flex items-center gap-2 ${concise ? "text-xs" : "text-lg"}`}>
                <Ruler className={concise ? "h-4 w-4 text-orange-400" : "h-5 w-5"} />
                Physical Attributes
              </CardTitle>
            </CardHeader>
            <CardContent className={concise ? "grid grid-cols-2 gap-2 p-0" : "space-y-4"}>
              {concise && (
                <div className="col-span-2 grid grid-cols-3 gap-2">
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem className="space-y-1">
                      <FormLabel className={conciseProfileLabelClass}>Age</FormLabel>
                      <FormControl>
                        <Input
                          className={conciseProfileInputClass}
                          type="number"
                          min={0}
                          max={120}
                          placeholder="Age"
                          value={field.value || ""}
                          onChange={(event) => field.onChange(Number(event.target.value) || 0)}
                          data-testid="input-player-age"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                  <FormField
                    control={form.control}
                    name="birthMonth"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className={conciseProfileLabelClass}>Birth month</FormLabel>
                        <Select
                          value={field.value ? String(field.value) : "none"}
                          onValueChange={(value) => field.onChange(value === "none" ? null : Number(value))}
                        >
                          <FormControl>
                            <SelectTrigger className={conciseProfileSelectClass} data-testid="select-birth-month">
                              <SelectValue placeholder="Month" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Not set</SelectItem>
                            {monthNames.map((month, index) => (
                              <SelectItem key={month} value={String(index + 1)}>{month}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="birthYear"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel className={conciseProfileLabelClass}>Birth year</FormLabel>
                        <Select
                          value={field.value ? String(field.value) : "none"}
                          onValueChange={(value) => field.onChange(value === "none" ? null : Number(value))}
                        >
                          <FormControl>
                            <SelectTrigger className={conciseProfileSelectClass} data-testid="select-birth-year">
                              <SelectValue placeholder="Year" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Not set</SelectItem>
                            {Array.from({ length: Math.max(1, new Date().getFullYear() - 1939) }, (_, index) => new Date().getFullYear() - index).map((year) => (
                              <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>
              )}
              <div className={`col-span-2 grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="heightFeet"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-2" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Height (ft)</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value ? String(field.value) : ""}
                          onValueChange={(val) => field.onChange(parseInt(val) || 0)}
                        >
                          <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-height-feet">
                            <SelectValue placeholder="Feet" />
                          </SelectTrigger>
                          <SelectContent>
                            {[3, 4, 5, 6, 7].map((ft) => (
                              <SelectItem key={ft} value={String(ft)}>
                                {ft}'
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="heightInches"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-2" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Height (in)</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value !== undefined ? String(field.value) : ""}
                          onValueChange={(val) => field.onChange(parseInt(val))}
                        >
                          <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-height-inches">
                            <SelectValue placeholder="Inches" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 12 }, (_, i) => (
                              <SelectItem key={i} value={String(i)}>
                                {i}"
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className={`col-span-2 grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-2" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Weight (lbs)</FormLabel>
                      <FormControl>
                        <Input
                          className={concise ? conciseProfileInputClass : undefined}
                          type="number"
                          placeholder="175"
                          data-testid="input-weight"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="wingspan"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-2" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Wingspan</FormLabel>
                      <FormControl>
                        <Input
                          className={concise ? conciseProfileInputClass : undefined}
                          placeholder={`6'8"`}
                          data-testid="input-wingspan"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>}

          {(!concise || wizardStep === 5) && <Card className={concise ? "contents" : undefined}>
            <CardHeader className={concise ? "hidden" : undefined}>
              <CardTitle className={`flex items-center gap-2 ${concise ? "text-xs" : "text-lg"}`}>
                <GraduationCap className={concise ? "h-4 w-4 text-orange-400" : "h-5 w-5"} />
                Academics
              </CardTitle>
            </CardHeader>
            <CardContent className={concise ? "grid grid-cols-2 gap-2 p-0" : "space-y-4"}>
              <FormField
                control={form.control}
                name="gradeLevel"
                render={({ field }) => (
                  <FormItem className={concise ? "space-y-1" : undefined}>
                    <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Grade / year</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-grade-level">
                          <SelectValue placeholder="Select grade" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {GRADE_LEVELS.map((grade) => (
                          <SelectItem key={grade} value={grade}>{gradeLabels[grade] || grade}</SelectItem>
                        ))}
                        <SelectItem value="not-applicable">Not in school</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="schoolName"
                render={({ field }) => (
                  <FormItem className={concise ? "col-span-2 space-y-1" : undefined}>
                    <FormLabel className={concise ? conciseProfileLabelClass : undefined}>{concise ? "School" : "School Name"}</FormLabel>
                    <FormControl>
                      <Input
                        className={concise ? conciseProfileInputClass : undefined}
                        placeholder="e.g., Lincoln High School"
                        data-testid="input-school-name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
                <div className={`col-span-2 grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="gradYear"
                  render={({ field }) => (
                        <FormItem className={concise ? "space-y-1" : undefined}>
                          <FormLabel className={concise ? conciseProfileLabelClass : undefined}>Graduation Year</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value ? String(field.value) : ""}
                          onValueChange={(val) => field.onChange(parseInt(val) || 0)}
                        >
                          <SelectTrigger className={concise ? conciseProfileSelectClass : undefined} data-testid="select-grad-year">
                            <SelectValue placeholder="Year" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 15 }, (_, i) => 2024 + i).map((yr) => (
                              <SelectItem key={yr} value={String(yr)}>
                                {yr}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gpa"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-1" : undefined}>
                      <FormLabel className={concise ? conciseProfileLabelClass : undefined}>GPA</FormLabel>
                      <FormControl>
                        <Input
                          className={concise ? conciseProfileInputClass : undefined}
                          placeholder="3.5"
                          data-testid="input-gpa"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>}
            </CardContent>
          </Card>

          {!concise && <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Video className="h-5 w-5" />
                Highlight Video
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="highlightVideoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Highlight Video URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://youtube.com/watch?v=..."
                        data-testid="input-highlight-video"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>YouTube, Hudl, or other video link</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>}

          {!concise && <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <LinkIcon className="h-5 w-5" />
                Social Media
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="socialTwitter"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Twitter / X</FormLabel>
                    <FormControl>
                      <Input placeholder="@handle" data-testid="input-social-twitter" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="socialInstagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram</FormLabel>
                    <FormControl>
                      <Input placeholder="@handle" data-testid="input-social-instagram" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="socialTiktok"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>TikTok</FormLabel>
                    <FormControl>
                      <Input placeholder="@handle" data-testid="input-social-tiktok" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="socialYoutube"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube</FormLabel>
                    <FormControl>
                      <Input placeholder="Channel URL" data-testid="input-social-youtube" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>}

          {false && <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Visibility Settings
              </CardTitle>
              <CardDescription>Control what visitors can see on your public profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <FormField
                control={form.control}
                name="isPublic"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        Public Profile
                      </FormLabel>
                      <FormDescription>Make your profile visible to anyone with the link</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-public"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="showStats"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        Career Stats
                      </FormLabel>
                      <FormDescription>Show game averages and season stats</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-show-stats"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="showAchievements"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <Trophy className="h-4 w-4" />
                        Awards
                      </FormLabel>
                      <FormDescription>Show team awards and achievements</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-show-achievements"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="showPersonalRecords"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <Medal className="h-4 w-4" />
                        Personal Records
                      </FormLabel>
                      <FormDescription>Show your personal best scores and records</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-show-personal-records"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="showVideos"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        Videos
                      </FormLabel>
                      <FormDescription>Show your public training videos</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-show-videos"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <FormField
                control={form.control}
                name="showTrainingLog"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <FormLabel className="flex items-center gap-2">
                        <ClipboardList className="h-4 w-4" />
                        Training Log
                      </FormLabel>
                      <FormDescription>Show your training activity</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-show-training-log"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>}

          </div>
          {concise ? (
            <div className="mt-3 grid shrink-0 grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-9 justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.035] px-3 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                onClick={() => setWizardStep(Math.max(0, wizardStep - 1))}
                disabled={wizardStep === 0 || saveMutation.isPending}
                data-testid="button-profile-step-back"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <Button
                type="button"
                onClick={wizardStep < conciseProfileSteps.length - 1
                  ? () => setWizardStep(wizardStep + 1)
                  : () => void form.handleSubmit(onSubmit, onInvalid)()}
                disabled={saveMutation.isPending || isCareerProfileLoading}
                className="h-9 justify-center gap-1.5 rounded-full border border-white/25 bg-white/[0.12] px-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.18]"
                data-testid={wizardStep === conciseProfileSteps.length - 1 ? "button-save-profile" : "button-profile-step-next"}
              >
                {wizardStep === conciseProfileSteps.length - 1 ? (
                  <><Save className="h-3.5 w-3.5" />{saveMutation.isPending ? "Saving…" : "Save profile"}</>
                ) : <>Continue <ArrowRight className="h-3.5 w-3.5" /></>}
              </Button>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                data-testid="button-save-profile"
              >
                <Save className="h-4 w-4 mr-1" />
                {saveMutation.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
}

export default function PlayerProfilePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search.replace(/^\?/, ""));
  const requestedReturnTo = searchParams.get("returnTo");
  const returnTo = ["/hub", "/profile", "/profile-hub", "/career"].includes(requestedReturnTo ?? "")
    ? requestedReturnTo!
    : "/hub";

  return (
    <main className="mx-auto h-full min-h-0 w-full max-w-[520px] overflow-hidden bg-black px-4 py-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] text-[#f5f2eb]">
      <PlayerProfileSection concise onSaved={() => setLocation(returnTo)} />
    </main>
  );
}
