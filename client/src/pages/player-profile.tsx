import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShareMenu } from "@/components/share-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ExternalLink,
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
  Calendar,
  Camera,
  MapPin,
  UserRound,
} from "lucide-react";
import {
  BASKETBALL_POSITIONS,
  BASKETBALL_ASPIRATIONS,
  CANADIAN_PROVINCES,
  COUNTRIES,
  DIFFICULTY_LEVELS,
  DRILL_CATEGORIES,
  FRIEND_ACTIVITY_TYPES,
  GRADE_LEVELS,
  PLAYER_CARD_CAREER_STAT_KEYS,
  PROFILE_DISPLAY_STAT_KEYS,
  US_STATES,
} from "@shared/schema";
import type { FriendActivityType, PlayerCardCareerStatKey, PlayerProfile, ProfileDisplayStatKey, Season } from "@shared/schema";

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

const playerProfileFormSchema = z.object({
  slug: z.string()
    .min(3, "URL slug must be at least 3 characters")
    .max(50, "URL slug must be at most 50 characters")
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers, and hyphens allowed"),
  headline: z.string().max(120, "Headline must be under 120 characters").optional().or(z.literal("")),
  bio: z.string().max(1000, "Bio must be under 1000 characters").optional().or(z.literal("")),
  displayName: z.string().max(120).optional().or(z.literal("")),
  age: z.coerce.number().int().min(0).max(120).default(0),
  skillLevel: z.enum(DIFFICULTY_LEVELS).default("beginner"),
  preferredWorkoutLoggingMode: z.enum(["complete", "track"]).nullable().default(null),
  birthMonth: z.number().int().min(1).max(12).nullable().default(null),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().default(null),
  parentEmail: z.string().email().max(254).or(z.literal("")).default(""),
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
  primaryReason: z.string().max(40).nullable().default(null),
  competitiveBasketball: z.boolean().nullable().default(null),
  basketballLifestyle: z.array(z.string().max(40)).max(8).default([]),
  playr1Moment: z.string().max(500).default(""),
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

const cardCareerStatLabels: Record<PlayerCardCareerStatKey, string> = {
  ppg: "PPG",
  rpg: "RPG",
  apg: "APG",
  spg: "SPG",
  bpg: "BPG",
  games: "GP",
  record: "W-L",
};
const profileDisplayStatLabels: Record<ProfileDisplayStatKey, string> = {
  ppg: "PPG",
  rpg: "RPG",
  apg: "APG",
  spg: "SPG",
  bpg: "BPG",
  games: "Games played",
  record: "W-L record",
  height: "Height",
  weight: "Weight",
  wingspan: "Wingspan",
  shooting: "Shooting",
  ballHandling: "Ball handling",
  passing: "Passing",
  finishing: "Finishing",
  defense: "Defense",
  basketballIq: "Basketball IQ",
  athletics: "Athletics",
  gradYear: "Graduation year",
  gpa: "GPA",
};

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
const playerSetupFrequencyOptions = [
  "Never",
  "Rarely",
  "1 to 2 Times a Week",
  "3 to 4 Times a Week",
  "5 to 6 Times a Week",
  "Daily",
];
const playerSetupTeamTypeOptions = ["School", "Club / AAU", "Recreation", "Intramural", "No current team"];
const playerPrimaryReasonOptions = [
  { value: "game-stats", label: "Track game stats" },
  { value: "skill-development", label: "Develop my skills" },
  { value: "find-trainer", label: "Find a trainer" },
  { value: "find-team", label: "Find a team" },
];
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
  { title: "Training Preferences" },
  { title: "Team & Location" },
  { title: "Physical & Academics" },
  { title: "About" },
  { title: "Public Profile" },
  { title: "Visibility" },
  { title: "Community Sharing" },
  { title: "Card Visibility" },
  { title: "Card Stats" },
] as const;

const conciseProfileLabelClass = "text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]";
const conciseProfileInputClass = "auth-pill-input h-[54px] min-w-0 px-5 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] focus-visible:ring-0 focus-visible:ring-offset-0";
const conciseProfileSelectClass = "auth-pill-input h-[54px] rounded-full px-5 text-[15px] text-[#f5f2eb] focus:ring-0 focus:ring-offset-0";
const careerSkillFields = [
  { key: "skillBallHandling", label: "Ball handling" },
  { key: "skillShooting", label: "Shooting" },
  { key: "skillPassing", label: "Passing" },
  { key: "skillFinishing", label: "Finishing" },
  { key: "skillDefense", label: "Defense" },
  { key: "skillBasketballIQ", label: "Basketball IQ" },
  { key: "skillAthletics", label: "Athletics" },
] as const;
const profileVisibilityFields = [
  ["showStats", "Career stats"],
  ["showAchievements", "Awards"],
  ["showVideos", "Videos"],
  ["showPersonalRecords", "Personal records"],
  ["showTrainingLog", "Training log"],
  ["showSkills", "Skill ratings"],
  ["showArchetype", "Player archetype"],
  ["showLocation", "Location"],
  ["showPhysical", "Measurements"],
  ["showAcademic", "Academics"],
  ["showSocialLinks", "Social links"],
  ["showEmail", "Email address"],
  ["showHighlightReel", "Highlight reel"],
] as const;
const cardVisibilityFields = [
  ["cardShowPlayerCard", "Player card"],
  ["cardShowArchetype", "Player archetype"],
  ["cardShowBio", "Bio"],
  ["cardShowSocials", "Social links"],
  ["cardShowHighlightReel", "Highlight reel"],
  ["cardShowMeasurements", "Measurements"],
  ["cardShowAcademic", "Academics"],
] as const;
const activityVisibilityLabels: Record<FriendActivityType, string> = {
  completed_workout: "Workout completed",
  completed_personal_challenge: "Personal challenge completed",
  started_program: "Program started",
  completed_program: "Program completed",
  three_point_challenge_score: "3-point challenge score",
  group_challenge_progress: "Group challenge progress",
  project_milestone_completed: "Project milestone completed",
  game_logged: "Game logged",
  game_day: "Game day",
};
type CareerSkillKey = (typeof careerSkillFields)[number]["key"];
type CareerSkillRatings = Record<CareerSkillKey, number>;

type PlayerProfileFormData = z.infer<typeof playerProfileFormSchema>;

function makeProfileSlug(name: string, userId?: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "player";
  return `${base}${userId ? `-${userId.slice(-5)}` : ""}`;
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
  const profileName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email?.split("@")[0] || "player";
  const fallbackSlug = makeProfileSlug(profileName, user?.id);
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const [uploading, setUploading] = useState(false);
  const [uploadingCardPhoto, setUploadingCardPhoto] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [careerSkillDraft, setCareerSkillDraft] = useState<CareerSkillRatings>({
    skillBallHandling: 5,
    skillShooting: 5,
    skillPassing: 5,
    skillFinishing: 5,
    skillDefense: 5,
    skillBasketballIQ: 5,
    skillAthletics: 5,
  });
  const [activityVisibilityDraft, setActivityVisibilityDraft] = useState<Record<string, boolean>>(
    Object.fromEntries(FRIEND_ACTIVITY_TYPES.map((type) => [type, true])),
  );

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
  function updateSetupDraft<K extends keyof PlayerSetupAnswers>(
    key: K,
    value: PlayerSetupAnswers[K],
  ) {
    setSetupDraft((current) => current ? { ...current, [key]: value } : current);
  }

  const { data: userSeasons = [] } = useQuery<Season[]>({
    queryKey: ["/api/seasons"],
  });

  const {
    data: activityVisibility,
    isLoading: isActivityVisibilityLoading,
  } = useQuery<Record<string, boolean>>({
    queryKey: ["/api/community/activity-settings"],
    enabled: concise,
  });

  useEffect(() => {
    if (!activityVisibility) return;
    setActivityVisibilityDraft(Object.fromEntries(
      FRIEND_ACTIVITY_TYPES.map((type) => [type, activityVisibility[type] !== false]),
    ));
  }, [activityVisibility]);

  const toggleSeasonVisibility = useMutation({
    mutationFn: async ({ seasonId, isPublicProfile }: { seasonId: string; isPublicProfile: boolean }) => {
      return await apiRequest("PUT", `/api/seasons/${seasonId}`, { isPublicProfile });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      if (profile?.slug) {
        queryClient.invalidateQueries({ queryKey: ["/api/player", profile.slug] });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update season visibility.",
        variant: "destructive",
      });
    },
  });

  const form = useForm<PlayerProfileFormData>({
    resolver: zodResolver(playerProfileFormSchema),
    defaultValues: {
      slug: "",
      headline: "",
      bio: "",
      displayName: "",
      age: 0,
      skillLevel: "beginner",
      preferredWorkoutLoggingMode: null,
      birthMonth: null,
      birthYear: null,
      parentEmail: "",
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
      playr1Moment: "",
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
      slug: profile?.slug || fallbackSlug,
      headline: profile?.headline || "",
      bio: profile?.bio || "",
      displayName: userProfile?.displayName || "",
      age: userProfile?.age ?? 0,
      skillLevel: DIFFICULTY_LEVELS.includes(userProfile?.skillLevel as (typeof DIFFICULTY_LEVELS)[number])
        ? userProfile!.skillLevel as (typeof DIFFICULTY_LEVELS)[number]
        : "beginner",
      preferredWorkoutLoggingMode: userProfile?.preferredWorkoutLoggingMode ?? null,
      birthMonth: careerProfile?.birthMonth ?? null,
      birthYear: careerProfile?.birthYear ?? null,
      parentEmail: careerProfile?.parentEmail ?? "",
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
      playr1Moment: careerProfile?.playr1Moment ?? "",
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
  }, [profile, userProfile, careerProfile, playerSetupResponse, concise, form, fallbackSlug]);

  useEffect(() => {
    if (!profile?.slug && !form.getValues("slug")) {
      form.setValue("slug", fallbackSlug);
    }
  }, [profile?.slug, fallbackSlug, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: PlayerProfileFormData) => {
      if (concise && !setupDraft) {
        throw new Error("Player setup answers could not be loaded. Reload the page and try again.");
      }
      const {
        city,
        state,
        zipCode,
        country,
        displayName,
        age,
        skillLevel,
        preferredWorkoutLoggingMode,
        birthMonth,
        birthYear,
        parentEmail,
        jerseyNumber,
        positions,
        gradeLevel,
        teamName,
        aspiration,
        focusSkill,
        primaryReason,
        competitiveBasketball,
        basketballLifestyle,
        playr1Moment,
        ...playerFields
      } = data;
      const payload: any = { ...playerFields };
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
      if (concise && setupDraft) {
        await apiRequest("PUT", "/api/player-setup", {
          answers: {
            firstName: setupDraft.firstName.trim(),
            lastName: setupDraft.lastName.trim(),
            currentSituation: setupDraft.currentSituation,
            skillRankings: setupDraft.skillRankings,
            skillRoles: PLAYER_SETUP_RANK_FIELDS.map(({ key }) => setupDraft.skillRankings[key]),
            primaryGoal: setupDraft.primaryGoal,
            seriousness: setupDraft.seriousness ?? null,
            trainingFrequency: setupDraft.trainingFrequency ?? null,
            trainingDaysPerUnit: setupDraft.trainingDaysPerUnit,
            trainingPeriodUnit: setupDraft.trainingPeriodUnit,
            sessionLengthMinutes: setupDraft.sessionLengthMinutes ?? null,
            nextSession: setupDraft.nextSession ?? null,
            experienceYears: setupDraft.experienceYears,
            competitiveExperienceYears: setupDraft.competitiveExperienceYears,
            gradeLevel: gradeLevel ? careerGradeToSetupGrade[gradeLevel] ?? null : null,
            teamType: setupDraft.teamType ?? null,
            teamName: teamName?.trim() || "",
            teamRole: setupDraft.teamRole,
            positions,
          },
        });
      }
      const userProfileData = { ...(userProfile || {}) } as Record<string, unknown>;
      delete userProfileData.activityVisibility;
      await apiRequest("PUT", "/api/profile", {
        ...userProfileData,
        country: country || "USA",
        city: city || "",
        state: state || "",
        zipCode: zipCode || "",
        displayName: displayName || "",
        age: age || null,
        skillLevel,
        preferredWorkoutLoggingMode,
      });
      if (concise) {
        await apiRequest("PATCH", "/api/community/activity-settings", {
          visibility: activityVisibilityDraft,
        });
      }
      if (concise) {
        await apiRequest("PUT", "/api/career", {
          jerseyNumber,
          positions,
          birthMonth,
          birthYear,
          parentEmail: parentEmail || null,
          gradeLevel: gradeLevel || null,
          teamName: teamName || null,
          aspiration: aspiration || null,
          focusSkill,
          primaryReason,
          competitiveBasketball,
          basketballLifestyle,
          playr1Moment: playr1Moment || null,
          ...(birthYear != null ? {
            isMinor: new Date().getFullYear() - birthYear < 18 ||
              (new Date().getFullYear() - birthYear === 18 &&
                birthMonth != null && birthMonth > new Date().getMonth() + 1),
          } : {}),
          schoolName: payload.schoolName,
          ...careerSkillDraft,
        });
      }
      const savedPlayerProfile = await apiRequest("PUT", "/api/player-profile", payload);
      return await savedPlayerProfile.json() as PlayerProfile;
    },
    onSuccess: async (savedPlayerProfile: PlayerProfile) => {
      queryClient.setQueryData(["/api/player-profile"], savedPlayerProfile);
      const keysToRefresh = ["/api/player-profile", "/api/profile", "/api/user/location"];
      if (concise) {
        keysToRefresh.push(
          "/api/career",
          "/api/stats/career",
          "/api/player-setup",
          "/api/auth/user",
          "/api/community/activity-settings",
        );
      }
      if (profile?.slug) {
        queryClient.invalidateQueries({ queryKey: ["/api/player", profile.slug] });
      }
      await Promise.all(keysToRefresh.map(queryKey =>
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
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save profile.",
        variant: "destructive",
      });
    },
  });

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

  const handleCardPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "image/heif"];
    const contentType = file.type || "image/jpeg";
    if (file.type && !allowedTypes.includes(file.type)) {
      toast({ title: "Invalid file type", description: "Please upload a JPEG, PNG, GIF, WebP, or HEIC image.", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10MB.", variant: "destructive" });
      return;
    }

    setUploadingCardPhoto(true);
    try {
      const response = await apiRequest("POST", "/api/user/uploads/photo-url", {
        name: file.name || "player-card.jpg",
        size: file.size,
        contentType,
      });
      const { uploadURL, objectPath } = await response.json();
      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!uploadResponse.ok) throw new Error("Upload failed");
      await apiRequest("PUT", "/api/career", { cardPhotoUrl: objectPath });
      await queryClient.invalidateQueries({ queryKey: ["/api/career"] });
      toast({ title: "Player card photo updated" });
    } catch {
      toast({ title: "Upload failed", description: "Could not upload the player card photo. Please try again.", variant: "destructive" });
    } finally {
      setUploadingCardPhoto(false);
      e.target.value = "";
    }
  };

  const profilePhotoSrc = userProfile?.profilePhotoUrl
    ? getObjectUrl(userProfile.profilePhotoUrl)
    : (user?.profileImageUrl ? getObjectUrl(user.profileImageUrl) : undefined);
  const cardPhotoSrc = careerProfile?.cardPhotoUrl ? getObjectUrl(careerProfile.cardPhotoUrl) : undefined;

  const getInitials = () => {
    if (user?.firstName && user?.lastName) return `${user.firstName[0]}${user.lastName[0]}`;
    if (user?.firstName) return user.firstName[0];
    return "?";
  };

  const onSubmit = (data: PlayerProfileFormData) => {
    if (concise) {
      if (!setupDraft) {
        toast({
          title: "Player setup still loading",
          description: "Wait for your setup answers to load, then try saving again.",
          variant: "destructive",
        });
        return;
      }
      if (!setupDraft.firstName.trim() || !setupDraft.lastName.trim()) {
        toast({
          title: "Add your name",
          description: "First and last name are required.",
          variant: "destructive",
        });
        return;
      }
      if (new Set(Object.values(setupDraft.skillRankings)).size !== 4) {
        toast({
          title: "Choose four different skills",
          description: "Each skill rank must be unique.",
          variant: "destructive",
        });
        return;
      }
      const maxTrainingDays = setupDraft.trainingPeriodUnit === "week" ? 7 : 31;
      if (
        !Number.isInteger(setupDraft.trainingDaysPerUnit) ||
        setupDraft.trainingDaysPerUnit < 0 ||
        setupDraft.trainingDaysPerUnit > maxTrainingDays
      ) {
        toast({
          title: "Check your training schedule",
          description: `Training days must be a whole number from 0 to ${maxTrainingDays} per ${setupDraft.trainingPeriodUnit}.`,
          variant: "destructive",
        });
        return;
      }
      const experience = String(setupDraft.experienceYears).trim();
      const isExperienceRange = ["0", "1 to 3", "4 to 6", "7 to 10", "10+"].includes(experience);
      const numericExperience = Number(experience);
      if (
        !experience ||
        (!isExperienceRange && (!Number.isFinite(numericExperience) || numericExperience < 0 || numericExperience > 100)) ||
        !Number.isFinite(setupDraft.competitiveExperienceYears) ||
        setupDraft.competitiveExperienceYears < 0 ||
        setupDraft.competitiveExperienceYears > 100
      ) {
        toast({
          title: "Check your playing experience",
          description: "Enter years from 0 to 100 for both experience fields.",
          variant: "destructive",
        });
        return;
      }
    }
    saveMutation.mutate(data);
  };

  const slugValue = form.watch("slug");
  const isPublicValue = form.watch("isPublic");
  const profileUrl = slugValue ? `${window.location.origin}/player/${slugValue}` : "";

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
    (concise && (isCareerProfileLoading || isPlayerSetupLoading || isActivityVisibilityLoading || !setupDraft))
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
    <div className={concise ? "space-y-4" : "space-y-6"}>
      {concise && (
        <div className="flex items-center justify-end">
          <span className="font-heading text-sm uppercase tracking-[0.14em] text-[#F77818]" data-testid="text-profile-step-count">
            Page {wizardStep + 1} of {conciseProfileSteps.length}
          </span>
        </div>
      )}
      {(!concise || wizardStep === 0) && (
        <Card className={concise ? "border-0 bg-transparent shadow-none" : undefined}>
          <CardContent className={concise ? "px-0 py-1" : "pt-6"}>
            <div className={`flex items-center gap-3 ${concise ? "justify-center" : "flex-col"}`}>
              <div className="relative">
                <Avatar className={concise ? "h-14 w-14" : "h-24 w-24"}>
                  <AvatarImage src={profilePhotoSrc} />
                  <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                    {getInitials()}
                  </AvatarFallback>
                </Avatar>
                <label
                  className="absolute bottom-0 right-0 flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground cursor-pointer hover:opacity-90 transition-opacity"
                  data-testid="button-upload-player-photo"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full">
                    <div className="text-white text-[10px] font-medium">...</div>
                  </div>
                )}
              </div>
              {concise
                ? <span className={conciseProfileLabelClass}>Profile photo</span>
                : <div className="text-center">
                    <p className="font-semibold text-lg" data-testid="text-player-name">
                      {user?.firstName && user?.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user?.firstName || "Player"}
                    </p>
                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                  </div>}
              {concise && (
                <label className="flex cursor-pointer flex-col items-center gap-2">
                  <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-orange-500/70 bg-zinc-950 text-orange-300">
                    {cardPhotoSrc ? (
                      <img src={cardPhotoSrc} alt="Player card photo" className="h-full w-full object-cover" />
                    ) : (
                      <Camera className="h-5 w-5" />
                    )}
                    {uploadingCardPhoto && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs text-white">…</span>}
                  </span>
                  <span className={conciseProfileLabelClass}>Card photo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,image/heic,image/heif"
                    className="hidden"
                    onChange={handleCardPhotoUpload}
                    disabled={uploadingCardPhoto}
                    data-testid="input-upload-card-photo"
                  />
                </label>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {!concise && false && profile?.slug && isPublicValue && (
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Globe className="h-4 w-4 text-green-500 shrink-0" />
              <span className="text-sm text-muted-foreground truncate" data-testid="text-profile-url">
                {profileUrl}
              </span>
            </div>
            <div className="flex gap-2">
              <ShareMenu
                url={`/player/${profile?.slug || ""}`}
                title={`${user?.firstName || ""} ${user?.lastName || ""} - PLAYR1 Player Profile`.trim()}
                description="Check out my basketball profile on PLAYR1!"
                testId="button-share-player-profile"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation(`/player/${profile?.slug || ""}?returnTo=${encodeURIComponent(search ? `${location}?${search}` : location)}`)}
                data-testid="button-preview-profile"
              >
                <ExternalLink className="h-4 w-4 mr-1" />
                Preview
              </Button>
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
          className={concise ? "space-y-3" : "space-y-6"}
        >
          {!concise && <Card>
            <CardHeader>
              <CardTitle className="text-lg">Profile URL</CardTitle>
              <CardDescription>Choose a unique URL-friendly username for your profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profile Slug</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground whitespace-nowrap">/player/</span>
                        <Input
                          placeholder="john-smith"
                          data-testid="input-slug"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                        />
                      </div>
                    </FormControl>
                    <FormDescription>Only lowercase letters, numbers, and hyphens</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>}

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
            <CardContent className={concise ? "space-y-4 px-0 pb-0 pt-0" : "contents"}>
              {concise && (
                <>
                  {wizardStep === 0 && <section className="space-y-2">
                    {setupDraft && (
                      <div className="grid grid-cols-1 gap-4">
                        <label className="grid gap-2">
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
                        <label className="grid gap-2">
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
                            <FormItem className="space-y-2">
                              <FormLabel className={conciseProfileLabelClass}>Main reason for using PLAYR1</FormLabel>
                              <Select
                                value={field.value || "none"}
                                onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                              >
                                <FormControl>
                                  <SelectTrigger className={conciseProfileSelectClass} data-testid="select-primary-reason">
                                    <SelectValue placeholder="Choose one" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="none">Not set</SelectItem>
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
                          name="displayName"
                          render={({ field }) => (
                            <FormItem className="space-y-2">
                              <FormLabel className={conciseProfileLabelClass}>Public display name</FormLabel>
                              <FormControl>
                                <Input className={conciseProfileInputClass} placeholder="Name shown on your profile" maxLength={120} {...field} />
                              </FormControl>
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
                              className={`rounded-full border px-4 py-2 text-[11px] font-semibold transition ${
                                selected
                                   ? "border-orange-400 bg-orange-500/15 text-orange-100"
                                   : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-orange-400/60"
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
                    <div className="grid grid-cols-1 gap-4">
                      <label className="min-w-0 space-y-2">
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
                  {wizardStep === 2 && <section className="space-y-5">
                    {careerSkillFields.map(({ key, label }) => (
                      <div key={key} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label htmlFor={`profile-${key}`} className={conciseProfileLabelClass}>{label}</label>
                          <span className="font-heading text-lg text-white">{careerSkillDraft[key]}</span>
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
                  {wizardStep === 3 && setupDraft && <section className="space-y-4">
                    <label className="min-w-0 space-y-2">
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
                    <label className="min-w-0 space-y-2">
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
                    <label className="min-w-0 space-y-2">
                      <span className={conciseProfileLabelClass}>Next planned training</span>
                      <Input
                        className={conciseProfileInputClass}
                        type="datetime-local"
                        value={toLocalDateTimeInput(setupDraft.nextSession)}
                        onChange={(event) => {
                          const date = event.target.value ? new Date(event.target.value) : null;
                          updateSetupDraft("nextSession", date && !Number.isNaN(date.getTime()) ? date.toISOString() : null);
                        }}
                        data-testid="input-next-session"
                      />
                    </label>
                    <label className="min-w-0 space-y-2">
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
                    <label className="min-w-0 space-y-2">
                      <span className={conciseProfileLabelClass}>Current training frequency</span>
                      <Select
                        value={setupDraft.trainingFrequency || "none"}
                        onValueChange={(value) => updateSetupDraft("trainingFrequency", value === "none" ? null : value)}
                      >
                        <SelectTrigger className={conciseProfileSelectClass} data-testid="select-current-training-frequency">
                          <SelectValue placeholder="Choose frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not set</SelectItem>
                          {playerSetupFrequencyOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </label>
                    <FormField
                      control={form.control}
                      name="preferredWorkoutLoggingMode"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className={conciseProfileLabelClass}>Workout logging preference</FormLabel>
                          <Select
                            value={field.value || "none"}
                            onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                          >
                            <FormControl>
                              <SelectTrigger className={conciseProfileSelectClass} data-testid="select-workout-logging-mode">
                                <SelectValue placeholder="Use app default" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">Use app default</SelectItem>
                              <SelectItem value="complete">Quick Complete</SelectItem>
                              <SelectItem value="track">Track Stats</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    <div className="grid grid-cols-1 gap-4">
                      <FormField
                        control={form.control}
                        name="teamName"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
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
                      <label className="min-w-0 space-y-2">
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
                      <label className="min-w-0 space-y-2">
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
                          <FormItem className="space-y-2">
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
                        <FormItem className="space-y-2">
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
                              rows={3}
                              className={`${conciseProfileInputClass} min-h-[110px] resize-y rounded-[28px] py-4`}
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
                              className={`rounded-full border px-4 py-2 text-[11px] font-semibold transition ${
                                selected
                                  ? "border-orange-400 bg-orange-500/15 text-orange-100"
                                  : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-orange-400/60"
                              }`}
                              data-testid={`button-basketball-lifestyle-${option.value}`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="playr1Moment"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className={conciseProfileLabelClass}>PLAYR1 moment</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={2}
                              maxLength={500}
                              className={`${conciseProfileInputClass} min-h-[88px] resize-y rounded-[28px] py-4`}
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </section>}
                  {wizardStep === 7 && <section className="space-y-4">
                    <FormField
                      control={form.control}
                      name="slug"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className={conciseProfileLabelClass}>Profile URL</FormLabel>
                          <FormControl>
                            <Input
                              className={conciseProfileInputClass}
                              placeholder="your-player-name"
                              data-testid="input-slug"
                              {...field}
                              onChange={(event) => field.onChange(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="highlightVideoUrl"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className={conciseProfileLabelClass}>Highlight video</FormLabel>
                          <FormControl>
                            <Input className={conciseProfileInputClass} placeholder="Paste video link" data-testid="input-highlight-video" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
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
                            <FormItem className="min-w-0 space-y-2">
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
                  {wizardStep === 8 && <section className="space-y-3">
                    <FormField
                      control={form.control}
                      name="isPublic"
                      render={({ field }) => (
                        <FormItem className="flex min-h-[58px] items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
                          <FormLabel className={`${conciseProfileLabelClass} cursor-pointer`}>Public profile</FormLabel>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-is-public" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <p className={`${conciseProfileLabelClass} pt-2`}>Public profile sections</p>
                    {profileVisibilityFields.map(([name, label]) => (
                      <FormField
                        key={name}
                        control={form.control}
                        name={name}
                        render={({ field }) => (
                          <FormItem className="flex min-h-[58px] items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
                            <FormLabel className={`${conciseProfileLabelClass} cursor-pointer`}>{label}</FormLabel>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} data-testid={`switch-${name}`} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    ))}
                  </section>}
                  {wizardStep === 9 && <section className="space-y-3">
                    {FRIEND_ACTIVITY_TYPES.map((type) => (
                      <label
                        key={type}
                        className="flex min-h-[58px] items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3"
                      >
                        <span className={conciseProfileLabelClass}>{activityVisibilityLabels[type]}</span>
                        <Switch
                          checked={activityVisibilityDraft[type] !== false}
                          onCheckedChange={(checked) => setActivityVisibilityDraft((current) => ({ ...current, [type]: checked }))}
                          aria-label={`Share ${activityVisibilityLabels[type].toLowerCase()} with your circle`}
                          data-testid={`switch-activity-${type}`}
                        />
                      </label>
                    ))}
                  </section>}
                  {wizardStep === 10 && <section className="space-y-3">
                    {cardVisibilityFields.map(([name, label]) => (
                      <FormField
                        key={name}
                        control={form.control}
                        name={name}
                        render={({ field }) => (
                          <FormItem className="flex min-h-[58px] items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
                            <FormLabel className={`${conciseProfileLabelClass} cursor-pointer`}>{label}</FormLabel>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} data-testid={`switch-${name}`} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    ))}
                  </section>}
                  {wizardStep === 11 && <section className="space-y-3">
                    <p className={conciseProfileLabelClass}>Player card stats</p>
                    <div className="grid grid-cols-3 gap-2">
                      {PLAYER_CARD_CAREER_STAT_KEYS.map((key) => {
                        const selectedStats = form.watch("cardCareerStats") || [];
                        const selected = selectedStats.includes(key);
                        const atLimit = selectedStats.length >= 3;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={selected}
                            disabled={!selected && atLimit}
                            onClick={() => {
                              const current = form.getValues("cardCareerStats") || [];
                              const next = current.includes(key)
                                ? current.length > 1 ? current.filter((stat) => stat !== key) : current
                                : current.length < 3
                                  ? [...current, key]
                                  : current;
                              form.setValue("cardCareerStats", next, { shouldDirty: true, shouldValidate: true });
                            }}
                            className={`rounded-full border px-3 py-2 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              selected
                                ? "border-orange-400 bg-orange-500/15 text-orange-100"
                                : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-orange-400/60"
                            }`}
                            data-testid={`button-card-stat-${key}`}
                          >
                            {cardCareerStatLabels[key]}
                          </button>
                        );
                      })}
                    </div>
                    <p className={`${conciseProfileLabelClass} pt-3`}>Profile summary stats</p>
                    <div className="grid grid-cols-2 gap-2">
                      {PROFILE_DISPLAY_STAT_KEYS.map((key) => {
                        const selectedStats = form.watch("displayStats") || [];
                        const selected = selectedStats.includes(key);
                        const atLimit = selectedStats.length >= 3;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={selected}
                            disabled={!selected && atLimit}
                            onClick={() => {
                              const current = form.getValues("displayStats") || [];
                              const next = current.includes(key)
                                ? current.length > 1 ? current.filter((stat) => stat !== key) : current
                                : current.length < 3
                                  ? [...current, key]
                                  : current;
                              form.setValue("displayStats", next, { shouldDirty: true, shouldValidate: true });
                            }}
                            className={`rounded-full border px-3 py-2 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              selected
                                ? "border-orange-400 bg-orange-500/15 text-orange-100"
                                : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-orange-400/60"
                            }`}
                            data-testid={`button-summary-stat-${key}`}
                          >
                            {profileDisplayStatLabels[key]}
                          </button>
                        );
                      })}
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
            <CardContent className={concise ? "space-y-4 p-0" : "space-y-4"}>
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem className={concise ? "space-y-2" : undefined}>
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
              <div className={`grid grid-cols-2 ${concise ? "gap-3" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem className={concise ? "space-y-2" : undefined}>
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
                      <FormItem className={concise ? "space-y-2" : undefined}>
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
                      <FormItem className="space-y-2">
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
            <CardContent className={concise ? "space-y-4 p-0" : "space-y-4"}>
              {concise && (
                <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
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
              )}
              {concise && (
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="birthMonth"
                    render={({ field }) => (
                      <FormItem className="space-y-2">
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
                      <FormItem className="space-y-2">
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
              {concise && (
                <FormField
                  control={form.control}
                  name="parentEmail"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className={conciseProfileLabelClass}>Parent or guardian email</FormLabel>
                      <FormControl>
                        <Input
                          className={conciseProfileInputClass}
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <div className={`grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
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

              <div className={`grid grid-cols-2 ${concise ? "gap-2" : "gap-4"}`}>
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
            <CardContent className={concise ? "space-y-4 p-0" : "space-y-4"}>
              <FormField
                control={form.control}
                name="gradeLevel"
                render={({ field }) => (
                  <FormItem className={concise ? "space-y-2" : undefined}>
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
                  <FormItem className={concise ? "space-y-2" : undefined}>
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
                <div className={`grid grid-cols-2 ${concise ? "gap-3" : "gap-4"}`}>
                <FormField
                  control={form.control}
                  name="gradYear"
                  render={({ field }) => (
                        <FormItem className={concise ? "space-y-2" : undefined}>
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
                    <FormItem className={concise ? "space-y-2" : undefined}>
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

          {(!concise || wizardStep === 8) && userSeasons.length > 0 && (
            <Card className={concise ? "contents" : undefined}>
              <CardHeader className={concise ? "hidden" : undefined}>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Season Visibility
                </CardTitle>
                <CardDescription>Choose which seasons appear on your public profile</CardDescription>
              </CardHeader>
              <CardContent className={concise ? "space-y-2 p-0 pt-4" : "space-y-3"}>
                {concise && <p className={conciseProfileLabelClass}>Season visibility</p>}
                {userSeasons.map((season) => (
                  <div
                    key={season.id}
                    className={`flex items-center justify-between gap-4 ${concise ? "rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3" : ""}`}
                    data-testid={`season-visibility-${season.id}`}
                  >
                    <div className="space-y-0.5">
                      <div className={concise ? "text-sm font-semibold text-white" : "text-sm font-medium"}>{season.name}</div>
                      <div className={concise ? "text-xs text-zinc-400" : "text-xs text-muted-foreground"}>
                        {season.teamName && `${season.teamName} - `}{season.year}
                      </div>
                    </div>
                    <Switch
                      checked={season.isPublicProfile ?? false}
                      onCheckedChange={(checked) => {
                        toggleSeasonVisibility.mutate({ seasonId: season.id, isPublicProfile: checked });
                      }}
                      data-testid={`switch-season-${season.id}`}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {concise ? (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="auth-pill-input h-[58px] justify-center gap-2 rounded-full px-4 text-[15px] font-semibold text-[#f5f2eb] hover:bg-white/[0.06] disabled:opacity-40"
                onClick={() => setWizardStep(Math.max(0, wizardStep - 1))}
                disabled={wizardStep === 0 || saveMutation.isPending}
                data-testid="button-profile-step-back"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                type="button"
                onClick={wizardStep < conciseProfileSteps.length - 1
                  ? () => setWizardStep(wizardStep + 1)
                  : () => void form.handleSubmit(onSubmit)()}
                disabled={saveMutation.isPending || isCareerProfileLoading}
                className="h-[58px] justify-center gap-2 rounded-full border border-orange-300/70 bg-[#F77818] px-5 text-[15px] font-bold text-black shadow-[0_0_20px_rgba(247,120,24,0.25)] hover:bg-[#ff8a2a]"
                data-testid={wizardStep === conciseProfileSteps.length - 1 ? "button-save-profile" : "button-profile-step-next"}
              >
                {wizardStep === conciseProfileSteps.length - 1 ? (
                  <><Save className="h-4 w-4" />{saveMutation.isPending ? "Saving..." : "Save profile"}</>
                ) : <>Continue <ArrowRight className="h-4 w-4" /></>}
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
    <main className="mx-auto min-h-full w-full max-w-[520px] bg-black px-5 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-[#f5f2eb]">
      <header className="mb-5">
        <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-white" data-testid="text-page-title">
          Edit Profile
        </h1>
      </header>
      <PlayerProfileSection concise onSaved={() => setLocation(returnTo)} />
    </main>
  );
}
