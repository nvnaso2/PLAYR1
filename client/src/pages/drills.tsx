import { useState, useMemo, useEffect, useRef } from "react";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useQuery, useMutation } from "@tanstack/react-query";
import { QueryError } from "@/components/query-error";
import { Link, useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { DrillCard } from "@/components/drill-card";
import { DrillLibraryCard } from "@/components/drill-library-card";
import { ProWorkoutBuilder } from "@/components/pro-workout-builder";
import { normalizeWorkoutReturnTo } from "@/lib/workout-draft";
import { Playr1Logo } from "@/components/playr1-logo";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getEstimatedDrillDurationSeconds } from "@shared/drill-duration";
import { track } from "@/lib/track";
import { countSavedWorkouts, getSavedWorkoutLimit, isAtSavedWorkoutLimit } from "@shared/workout-limits";
import { useShootingCohortAdminQuery } from "@/lib/shooting-cohort-api";
import type { CohortWorkoutAssignmentDetails } from "@/lib/cohort-workout-types";
import { 
  Search, 
  Play,
  Users,
  User,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Share2,
  Target,
  Dumbbell,
  Plus,
  Trash2,
  Check,
  Save,
  X,
  ListFilter,
} from "lucide-react";
import type {
  Drill,
  DrillCategory,
  DifficultyLevel,
  CohortWorkoutBuildDrafts,
  CohortWorkoutBuildDayDraft as CohortWorkoutDayDraft,
  CohortWorkoutBuildDrillDraft as CohortWorkoutDrillDraft,
} from "@shared/schema";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  WORKOUT_BUILDER_FORMATS_BY_SKILL,
  WORKOUT_BUILDER_SKILL_OPTIONS,
  WORKOUT_SKILL_OPTIONS,
  type WorkoutBuilderFormatTag,
  type WorkoutBuilderSkillTag,
} from "@shared/workout-builder-taxonomy";

const drillGridClass = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";
type DrillSortOrder = "title-asc" | "title-desc" | "difficulty-asc" | "difficulty-desc" | "duration-asc" | "duration-desc";

const DRILL_SORT_OPTIONS: Array<{ value: DrillSortOrder; label: string }> = [
  { value: "title-asc", label: "Name: A to Z" },
  { value: "title-desc", label: "Name: Z to A" },
  { value: "difficulty-asc", label: "Difficulty: Easy to Hard" },
  { value: "difficulty-desc", label: "Difficulty: Hard to Easy" },
  { value: "duration-asc", label: "Time: Shortest First" },
  { value: "duration-desc", label: "Time: Longest First" },
];

const WEEKDAY_ORDER: Record<string, number> = {
  Monday: 0,
  Tuesday: 1,
  Wednesday: 2,
  Thursday: 3,
  Friday: 4,
  Saturday: 5,
  Sunday: 6,
};

function estimateCohortWorkoutMinutes(draft: CohortWorkoutDayDraft, drills: Drill[]): number {
  const totalSeconds = draft.drills.reduce((total, entry) => {
    const entryMinutes = entry.defaultDuration ? Number(entry.defaultDuration) : null;
    if (entryMinutes && Number.isFinite(entryMinutes)) return total + entryMinutes * 60;
    const drill = drills.find((item) => item.id === entry.drillId);
    const variation = drill?.drillVariations?.find((item) => item.id === entry.variationId);
    return total + (variation?.durationSeconds ?? drill?.duration ?? 300);
  }, 0);
  return Math.max(1, Math.ceil(totalSeconds / 60));
}

const DIFFICULTY_RANK: Record<string, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

function sortDrills(drills: Drill[], sortOrder: DrillSortOrder): Drill[] {
  return [...drills].sort((a, b) => {
    if (sortOrder === "title-asc" || sortOrder === "title-desc") {
      const titleOrder = a.title.localeCompare(b.title);
      return sortOrder === "title-asc" ? titleOrder : -titleOrder;
    }

    if (sortOrder === "difficulty-asc" || sortOrder === "difficulty-desc") {
      const difficultyOrder = (DIFFICULTY_RANK[a.difficulty ?? ""] ?? -1) - (DIFFICULTY_RANK[b.difficulty ?? ""] ?? -1);
      const ordered = sortOrder === "difficulty-asc" ? difficultyOrder : -difficultyOrder;
      return ordered || a.title.localeCompare(b.title);
    }

    const aDuration = getEstimatedDrillDurationSeconds(a);
    const bDuration = getEstimatedDrillDurationSeconds(b);
    if (aDuration == null || bDuration == null) {
      if (aDuration == null && bDuration == null) return a.title.localeCompare(b.title);
      return aDuration == null ? 1 : -1;
    }
    const durationOrder = aDuration - bDuration;
    const ordered = sortOrder === "duration-asc" ? durationOrder : -durationOrder;
    return ordered || a.title.localeCompare(b.title);
  });
}

function matchesLibraryFilters(
  drill: Drill,
  searchQuery: string,
  skillTags: WorkoutBuilderSkillTag[],
  formatTags: WorkoutBuilderFormatTag[],
): boolean {
  const query = searchQuery.trim().toLowerCase();
  const matchesSearch = !query
    || drill.title.toLowerCase().includes(query)
    || Boolean(drill.description?.toLowerCase().includes(query));
  const drillSkills = getWorkoutSkillTags(drill);
  const drillFormats = getWorkoutFormatTags(drill);
  const matchesSkills = skillTags.length === 0 || skillTags.some((tag) => drillSkills.includes(tag));
  const matchesFormats = formatTags.length === 0 || formatTags.some((tag) => drillFormats.includes(tag));
  return matchesSearch && matchesSkills && matchesFormats;
}

function DrillRows({ drills, selectionMode, selectedDrillIds, onSelect }: {
  drills: Drill[];
  selectionMode?: boolean;
  selectedDrillIds?: Set<string>;
  onSelect?: (id: string) => void;
}) {
  const formatTagsByValue = new Map<WorkoutBuilderFormatTag, { value: WorkoutBuilderFormatTag; label: string }>();
  WORKOUT_BUILDER_SKILL_OPTIONS.forEach((skill) => {
    WORKOUT_BUILDER_FORMATS_BY_SKILL[skill.value].forEach((tag) => {
      formatTagsByValue.set(tag.value, { value: tag.value, label: tag.label });
    });
  });
  const formatTags = [...formatTagsByValue.values()];
  const rows = [
    ...WORKOUT_SKILL_OPTIONS.filter((skill) => !["defense", "rebounding"].includes(skill.value)).map((skill) => ({
      key: `skill-${skill.value}`,
      title: skill.label,
      items: drills.filter((drill) => getWorkoutSkillTags(drill).includes(skill.value)),
    })),
    ...formatTags.map((tag) => ({
      key: `format-${tag.value}`,
      title: tag.label,
      items: drills.filter((drill) => getWorkoutFormatTags(drill).includes(tag.value)),
    })),
    ...(["beginner", "intermediate", "advanced"] as const).map((level) => ({
      key: `level-${level}`,
      title: `${level[0].toUpperCase()}${level.slice(1)}`,
      items: drills.filter((drill) => drill.difficulty === level),
    })),
  ].filter((row) => row.items.length > 0);

  if (!rows.length) return <DrillGrid drills={drills} viewMode="grid" searchQuery="" isLoading={false} selectionMode={selectionMode} selectedDrillIds={selectedDrillIds} onSelect={onSelect} />;
  return <div className="space-y-7">{rows.map((row) => (
    <section key={row.key} aria-label={`${row.title} drills`}>
      <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-black uppercase tracking-wide text-white">
        {row.title}
        <span
          className="font-mono text-[10px] font-bold tabular-nums text-white"
          aria-label={`${row.items.length} drills`}
          data-testid={`count-drill-row-${row.key}`}
        >
          {row.items.length}
        </span>
      </h2>
      <div className="flex snap-x gap-3 overflow-x-auto pb-3">
        {row.items.map((drill) => <div key={`${row.title}-${drill.id}`} className="w-[190px] shrink-0 snap-start sm:w-[220px]">
          {selectionMode
            ? <DrillCard drill={drill} viewMode="grid" hubFeatured selectable selected={selectedDrillIds?.has(drill.id)} onSelect={onSelect} />
            : <DrillLibraryCard drill={drill} />}
        </div>)}
      </div>
    </section>
  ))}</div>;
}

function DrillGrid({ drills, viewMode, searchQuery, isLoading, showShareToggle, onToggleShare, onDelete, selectionMode, selectedDrillIds, onSelect }: {
  drills: Drill[] | undefined; 
  viewMode: "grid" | "list"; 
  searchQuery: string;
  isLoading: boolean;
  showShareToggle?: boolean;
  onToggleShare?: (drillId: string, isShared: boolean) => void;
  onDelete?: (drillId: string) => void;
  selectionMode?: boolean;
  selectedDrillIds?: Set<string>;
  onSelect?: (drillId: string) => void;
}) {
  if (isLoading) {
    return (
      <div className={viewMode === "grid" ? drillGridClass : "space-y-2"}>
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <Skeleton className="aspect-[11/5]" />
            <CardContent className="space-y-2 p-3">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!drills || drills.length === 0) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center px-4 py-8 text-center">
          <Dumbbell className="mb-3 h-8 w-8 text-white/45" aria-hidden="true" />
          <h3 className="font-heading text-base font-black uppercase tracking-wide text-white">No drills to show</h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {searchQuery 
              ? `No drills match "${searchQuery}". Try a different search term.`
              : "No drills available in this category yet. Check back soon!"}
          </p>
      </div>
    );
  }

  return (
    <>
      <div className={viewMode === "grid" ? drillGridClass : "space-y-2"}>
        {drills.map((drill) => (
          <div key={drill.id} className="relative">
            <DrillCard
              drill={drill}
              viewMode={viewMode}
              hubFeatured
              fitContent={Boolean(showShareToggle || onDelete)}
              selectable={selectionMode}
              selected={selectedDrillIds?.has(drill.id)}
              onSelect={onSelect}
            />
            {(showShareToggle || onDelete) && (
              <div
                className="mt-2 flex min-h-12 items-center justify-between gap-2 rounded-lg border border-white/10 bg-zinc-950/90 px-2.5 py-2"
                onClick={(e) => e.stopPropagation()}
              >
                {showShareToggle && onToggleShare ? (
                  <div className="flex min-w-0 items-center gap-2">
                    <Share2 className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold leading-tight text-white">Community sharing</p>
                      <p id={`drill-share-state-${drill.id}`} className="mt-0.5 truncate text-[10px] leading-tight text-zinc-400">
                        {drill.isShared ? "Visible to other players" : "Private"}
                      </p>
                    </div>
                  </div>
                ) : <div />}
                <div className="flex items-center gap-2">
                  {showShareToggle && onToggleShare && (
                    <Switch
                      checked={drill.isShared || false}
                      onCheckedChange={(checked) => onToggleShare(drill.id, checked)}
                      aria-label={`Share ${drill.title} with the Community`}
                      aria-describedby={`drill-share-state-${drill.id}`}
                      data-testid={`switch-share-drill-${drill.id}`}
                    />
                  )}
                  {onDelete && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          aria-label={`Delete ${drill.title}`}
                          title="Delete drill"
                          data-testid={`button-delete-drill-${drill.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Drill</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{drill.title}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            destructive
                            onClick={() => onDelete(drill.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            data-testid={`button-confirm-delete-drill-${drill.id}`}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="text-center text-sm text-muted-foreground">
        Showing {drills.length} {drills.length === 1 ? 'drill' : 'drills'}
      </div>
    </>
  );
}

export default function Drills() {
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const urlCategory = params.get("category") || "all";
  const urlTab = params.get("tab") || "handlz";
  const launchedFromTrain = params.get("build") === "1";
  const adminCatalogCreateMode = params.get("adminCatalogCreate") === "1";
  const saveTemplateMode = launchedFromTrain && (params.get("intent") === "save" || adminCatalogCreateMode);
  const proBuildRequested = params.get("build") === "pro";
  const fromStartChoice = params.get("fromStartChoice") === "1";
  const workoutReturnTo = normalizeWorkoutReturnTo(params.get("returnTo"));
  const cohortAssignmentMode = params.get("cohortAssign") === "1";
  const cohortEditAssignmentId = params.get("cohortEditAssignmentId") || "";
  const cohortEditMode = Boolean(cohortEditAssignmentId);
  const cohortBuilderMode = cohortAssignmentMode || cohortEditMode;
  const cohortPlayerId = params.get("cohortPlayerId") || "";
  const cohortWeek = Number(params.get("cohortWeek"));
  
  const [activeTab, setActiveTab] = useState(urlTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortOrder, setSortOrder] = useState<DrillSortOrder>("title-asc");
  const [selectedSkillTags, setSelectedSkillTags] = useState<WorkoutBuilderSkillTag[]>([]);
  const [selectedFormatTags, setSelectedFormatTags] = useState<WorkoutBuilderFormatTag[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(launchedFromTrain || cohortBuilderMode);
  const [showProBuilder, setShowProBuilder] = useState(proBuildRequested);
  const [selectedDrillIds, setSelectedDrillIds] = useState<Set<string>>(new Set());
  const [selectedVariationIds, setSelectedVariationIds] = useState<Record<string, string>>({});
  const [selectedWorkoutMode, setSelectedWorkoutMode] = useState<"complete" | "track">("track");
  const [isSaveTemplateDialogOpen, setIsSaveTemplateDialogOpen] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState("");
  const [saveTemplateDescription, setSaveTemplateDescription] = useState("");
  const [cohortDayIndex, setCohortDayIndex] = useState(0);
  const [cohortDayDrafts, setCohortDayDrafts] = useState<CohortWorkoutBuildDrafts>({});
  const [cohortSaveDialogOpen, setCohortSaveDialogOpen] = useState(false);
  const [cohortSaveIntent, setCohortSaveIntent] = useState<"continue" | "exit" | "send">("continue");
  const [cohortSaveName, setCohortSaveName] = useState("");
  const [cohortSaveDescription, setCohortSaveDescription] = useState("");
  const [cohortSaveNotes, setCohortSaveNotes] = useState("");
  const [variationDialogDrill, setVariationDialogDrill] = useState<Drill | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState("");
  const [, setLocation] = useLocation();
  const { openProOffer } = useProUpgrade();
  const { user } = useAuth();
  const { toast } = useToast();
  const adminCheckQuery = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
    enabled: (cohortBuilderMode || adminCatalogCreateMode) && Boolean(user),
    retry: false,
  });
  const cohortEditAssignmentQuery = useQuery<CohortWorkoutAssignmentDetails>({
    queryKey: [`/api/admin/custom-workout-assignments/${encodeURIComponent(cohortEditAssignmentId)}`],
    enabled: cohortEditMode && adminCheckQuery.data?.isAdmin === true,
    retry: false,
    refetchOnMount: "always",
  });
  const cohortAdminQuery = useShootingCohortAdminQuery(cohortBuilderMode && adminCheckQuery.data?.isAdmin === true);
  const cohortMember = cohortAdminQuery.data?.applications.find(
    (application) => application.userId === cohortPlayerId && application.status === "active",
  ) ?? null;
  const cohortPlayerName = cohortMember?.displayName?.trim() || cohortMember?.email?.trim() || "Player";
  const cohortPracticeDays = cohortEditMode
    ? [cohortEditAssignmentQuery.data?.cohortDay || "Unscheduled"]
    : [...(cohortMember?.answers.practiceDays ?? [])]
      .sort((a, b) => (WEEKDAY_ORDER[a] ?? 7) - (WEEKDAY_ORDER[b] ?? 7));
  const activeCohortDay = cohortPracticeDays[cohortDayIndex] ?? "";
  const cohortDraftQueryUrl = `/api/admin/shooting-cohort-workout-drafts/${encodeURIComponent(cohortPlayerId)}?week=${cohortWeek}`;
  const cohortDraftQueryKey = [cohortDraftQueryUrl];
  const cohortDraftQuery = useQuery<{
    drafts: CohortWorkoutBuildDrafts;
    currentDayIndex: number;
    updatedAt: string | null;
  }>({
    queryKey: cohortDraftQueryKey,
    enabled: cohortAssignmentMode
      && adminCheckQuery.data?.isAdmin === true
      && Boolean(cohortMember)
      && Number.isInteger(cohortWeek)
      && cohortWeek >= 1
      && cohortWeek <= 8,
    retry: false,
    refetchOnMount: "always",
  });
  const hydratedCohortDraftRef = useRef<string | null>(null);

  const createDefaultCohortDayDraft = (): CohortWorkoutDayDraft => ({
    name: "",
    duration: "",
    notes: "",
    drills: [],
    saved: false,
  });
  const getCohortDayDraft = (day: string) => cohortDayDrafts[day] ?? createDefaultCohortDayDraft();
  const activeCohortDayDraft = activeCohortDay ? getCohortDayDraft(activeCohortDay) : null;
  const activeSelectedDrillIds = cohortBuilderMode
    ? new Set(activeCohortDayDraft?.drills.map((entry) => entry.drillId) ?? [])
    : selectedDrillIds;

  const { data: savedWorkouts, isLoading: savedWorkoutsLoading } = useQuery<Array<{ id: string; isAssigned?: boolean }>>({
    queryKey: ["/api/workouts/personal"],
    enabled: !adminCatalogCreateMode,
  });
  const { data: subscription, isLoading: subscriptionLoading } = useQuery<{ plan?: string }>({
    queryKey: ["/api/billing/subscription"],
    enabled: !adminCatalogCreateMode,
  });
  const savedWorkoutLimit = getSavedWorkoutLimit(subscription?.plan);
  const savedWorkoutLimitReached = !adminCatalogCreateMode && !savedWorkoutsLoading
    && !subscriptionLoading
    && isAtSavedWorkoutLimit(countSavedWorkouts(savedWorkouts ?? []), savedWorkoutLimit);
  const saveTemplateMutation = useMutation({
    mutationFn: async (payload: {
      name: string;
      description: string;
      drillEntries: Array<{
        drillId: string;
        variationId?: string | null;
        defaultDuration?: number | null;
        defaultReps?: number | null;
      }>;
      estimatedDuration?: number;
    }) => adminCatalogCreateMode
      ? apiRequest("POST", "/api/workouts/handlz", payload)
      : apiRequest("POST", "/api/workouts", {
        ...payload,
        isFavorite: false,
      }),
    onSuccess: () => {
      if (adminCatalogCreateMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/handlz"] });
        toast({ title: "Workout added to the PLAYR1 library" });
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/library"] });
        toast({ title: "Workout saved" });
      }
      track("drill_library_workout_saved", { drillCount: selectedDrillIds.size });
      setIsSaveTemplateDialogOpen(false);
      setSaveTemplateName("");
      setSaveTemplateDescription("");
      setSelectedDrillIds(new Set());
      setSelectedVariationIds({});
      setLocation(adminCatalogCreateMode
        ? workoutReturnTo ?? "/admin?tab=training&training=workouts"
        : "/log", { replace: true });
    },
    onError: (error: Error) => {
      if (error.message.includes("WORKOUT_LIMIT_REACHED")) {
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] });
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

  const cohortAssignmentMutation = useMutation({
    mutationFn: (drafts: CohortWorkoutBuildDrafts) => {
      if (!cohortPlayerId || !Number.isInteger(cohortWeek) || cohortWeek < 1 || cohortWeek > 8) {
        throw new Error("The selected player or cohort week is invalid. Return to the cohort profile and try again.");
      }
      return apiRequest("POST", "/api/admin/custom-workout-assignments/batch", {
        playerId: cohortPlayerId,
        cohortWeek,
        assignments: cohortPracticeDays.map((day) => {
          const draft = drafts[day] ?? getCohortDayDraft(day);
          return {
            cohortDay: day,
            name: draft.name.trim(),
            estimatedDuration: draft.duration ? Number(draft.duration) : null,
            notes: draft.notes.trim() || null,
            drills: draft.drills.map((entry, index) => ({
              drillId: entry.drillId,
              sortOrder: index,
              variationId: entry.variationId || null,
              defaultDuration: entry.defaultDuration ? Number(entry.defaultDuration) : null,
              defaultSets: entry.defaultSets ? Number(entry.defaultSets) : null,
              defaultReps: entry.defaultReps ? Number(entry.defaultReps) : null,
              coachingNotes: entry.coachingNotes?.trim() || null,
            })),
          };
        }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/custom-workout-assignments"] });
      toast({
        title: "Practice-day workouts assigned",
        description: `One different workout is now scheduled for each of ${cohortPracticeDays.length} practice days.`,
      });
      setCohortDayDrafts({});
      queryClient.setQueryData(cohortDraftQueryKey, {
        drafts: {},
        currentDayIndex: 0,
        updatedAt: null,
      });
      setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
    },
    onError: (error: Error) => toast({
      title: "Could not assign practice-day workouts",
      description: error.message,
      variant: "destructive",
    }),
  });

  const cohortEditMutation = useMutation({
    mutationFn: async (input: {
      name: string;
      description: string;
      estimatedDuration: number;
      notes: string;
      drills: Array<{
        drillId: string;
        variationId: string | null;
        sortOrder: number;
        defaultDuration: number | null;
        defaultSets: number | null;
        defaultReps: number | null;
        coachingNotes: string | null;
      }>;
    }) => {
      if (!cohortEditAssignmentId) throw new Error("The assigned workout could not be identified.");
      const response = await apiRequest(
        "PUT",
        `/api/admin/custom-workout-assignments/${encodeURIComponent(cohortEditAssignmentId)}`,
        input,
      );
      return response.json() as Promise<{ replacedCompleted: boolean }>;
    },
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/admin/custom-workout-assignments"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/admin/custom-workout-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/workouts/personal"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/custom-workout-assignments"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/custom-workout-requests"] }),
      ]);
      toast({
        title: result.replacedCompleted ? "Updated workout assigned" : "Workout updated",
        description: result.replacedCompleted
          ? "A new version is assigned. The completed workout history is unchanged."
          : "The revised workout is saved, and completed session history is unchanged.",
      });
      setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
    },
    onError: (error: Error) => toast({
      title: "Could not update the workout",
      description: error.message,
      variant: "destructive",
    }),
  });

  const cohortDraftSaveMutation = useMutation({
    mutationFn: (input: {
      drafts: CohortWorkoutBuildDrafts;
      currentDayIndex: number;
      action: "continue" | "exit" | "send";
      savedDay?: string;
    }) => {
      if (!cohortPlayerId || !Number.isInteger(cohortWeek) || cohortWeek < 1 || cohortWeek > 8) {
        throw new Error("The selected player or cohort week is invalid. Return to the cohort profile and try again.");
      }
      return apiRequest("PUT", `/api/admin/shooting-cohort-workout-drafts/${encodeURIComponent(cohortPlayerId)}`, {
        cohortWeek,
        currentDayIndex: input.currentDayIndex,
        drafts: input.drafts,
      });
    },
    onSuccess: async (_response, input) => {
      const draftCache = {
        drafts: input.drafts,
        currentDayIndex: input.currentDayIndex,
        updatedAt: new Date().toISOString(),
      };
      queryClient.setQueryData(cohortDraftQueryKey, draftCache);
      setCohortDayDrafts(input.drafts);
      setCohortDayIndex(input.currentDayIndex);
      setCohortSaveDialogOpen(false);

      if (input.action === "continue") {
        const nextDay = cohortPracticeDays[input.currentDayIndex];
        toast({
          title: `${input.savedDay || "Practice-day"} workout saved`,
          description: nextDay ? `Next up: ${nextDay}.` : "Your progress is saved.",
        });
      } else if (input.action === "exit") {
        toast({ title: "Workout progress saved", description: "You can resume this player’s week from the cohort profile." });
        setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
      } else {
        cohortAssignmentMutation.mutate(input.drafts);
      }
    },
    onError: (error: Error) => toast({
      title: "Could not save workout progress",
      description: error.message,
      variant: "destructive",
    }),
  });

  useEffect(() => {
    if (!cohortAssignmentMode || !cohortDraftQuery.isSuccess || cohortDraftQuery.isFetching || !cohortPlayerId) return;
    const key = `${cohortPlayerId}:${cohortWeek}`;
    if (hydratedCohortDraftRef.current === key) return;
    hydratedCohortDraftRef.current = key;
    const savedDrafts = cohortDraftQuery.data?.drafts ?? {};
    setCohortDayDrafts(savedDrafts);
    const maxDayIndex = Math.max(0, cohortPracticeDays.length - 1);
    const resumeIndex = Math.min(Math.max(0, cohortDraftQuery.data?.currentDayIndex ?? 0), maxDayIndex);
    setCohortDayIndex(resumeIndex);
    if (Object.keys(savedDrafts).length > 0) {
      const resumeDay = cohortPracticeDays[resumeIndex];
      toast({
        title: "Workout progress restored",
        description: resumeDay ? `Continue with ${resumeDay}.` : "Continue building this week.",
      });
    }
  }, [
    cohortAssignmentMode,
    cohortDraftQuery.data,
    cohortDraftQuery.isFetching,
    cohortDraftQuery.isSuccess,
    cohortPlayerId,
    cohortWeek,
    cohortPracticeDays,
    toast,
  ]);

  useEffect(() => {
    const assignment = cohortEditAssignmentQuery.data;
    if (!cohortEditMode || !assignment?.workout || assignment.playerId !== cohortPlayerId) return;
    const key = `edit:${cohortEditAssignmentId}`;
    if (hydratedCohortDraftRef.current === key) return;
    hydratedCohortDraftRef.current = key;

    const day = assignment.cohortDay || "Unscheduled";
    const workout = assignment.workout;
    const draft: CohortWorkoutDayDraft = {
      name: workout.workout.name,
      duration: workout.workout.estimatedDuration == null ? "" : String(workout.workout.estimatedDuration),
      notes: assignment.notes ?? "",
      drills: workout.drills.map((entry) => ({
        drillId: entry.drillId,
        variationId: entry.variationId ?? "",
        defaultDuration: entry.defaultDuration == null ? "" : String(entry.defaultDuration),
        defaultSets: entry.defaultSets == null ? "" : String(entry.defaultSets),
        defaultReps: entry.defaultReps == null ? "" : String(entry.defaultReps),
        coachingNotes: entry.coachingNotes ?? "",
      })),
      saved: true,
    };
    setCohortDayDrafts({ [day]: draft });
    setCohortDayIndex(0);
    setCohortSaveName(draft.name);
    setCohortSaveDescription(workout.workout.description ?? "");
    setCohortSaveNotes(draft.notes);
  }, [cohortEditAssignmentId, cohortEditAssignmentQuery.data, cohortEditMode, cohortPlayerId]);

  const updateActiveCohortDraft = (updates: Partial<CohortWorkoutDayDraft>) => {
    if (!activeCohortDay) return;
    setCohortDayDrafts((current) => ({
      ...current,
      [activeCohortDay]: {
        ...(current[activeCohortDay] ?? createDefaultCohortDayDraft()),
        ...updates,
      },
    }));
  };

  const updateCohortDrillDraft = (
    drillId: string,
    updates: Partial<CohortWorkoutDrillDraft>,
  ) => {
    if (!activeCohortDayDraft) return;
    updateActiveCohortDraft({
      drills: activeCohortDayDraft.drills.map((entry) =>
        entry.drillId === drillId ? { ...entry, ...updates } : entry,
      ),
      saved: false,
    });
  };

  const moveCohortDrill = (drillId: string, offset: -1 | 1) => {
    if (!activeCohortDayDraft) return;
    const fromIndex = activeCohortDayDraft.drills.findIndex((entry) => entry.drillId === drillId);
    const toIndex = fromIndex + offset;
    if (fromIndex < 0 || toIndex < 0 || toIndex >= activeCohortDayDraft.drills.length) return;
    const drills = [...activeCohortDayDraft.drills];
    [drills[fromIndex], drills[toIndex]] = [drills[toIndex], drills[fromIndex]];
    updateActiveCohortDraft({ drills, saved: false });
  };

  const toggleDrillSelection = (drillId: string, variationId = "") => {
    if (cohortBuilderMode && activeCohortDayDraft) {
      const existingIndex = activeCohortDayDraft.drills.findIndex((entry) => entry.drillId === drillId);
      const drill = allAvailableDrills.find((item) => item.id === drillId);
      const variation = drill?.drillVariations?.find((item) => item.id === variationId);
      const drills = existingIndex >= 0
        ? activeCohortDayDraft.drills.filter((entry) => entry.drillId !== drillId)
        : [...activeCohortDayDraft.drills, {
          drillId,
          variationId,
          defaultDuration: variation?.durationSeconds ? String(Math.max(1, Math.ceil(variation.durationSeconds / 60))) : "",
          defaultSets: "",
          defaultReps: variation?.targetReps ? String(variation.targetReps) : "",
          coachingNotes: "",
        }];
      updateActiveCohortDraft({ drills, saved: false });
      return;
    }
    const wasSelected = selectedDrillIds.has(drillId);
    if (wasSelected) {
      setSelectedVariationIds((current) => {
        const next = { ...current };
        delete next[drillId];
        return next;
      });
    }
    setSelectedDrillIds((current) => {
      const next = new Set(current);
      if (next.has(drillId)) next.delete(drillId);
      else next.add(drillId);
      return next;
    });
  };

  const openCohortSaveDialog = (intent?: "continue" | "exit" | "send") => {
    if (!activeCohortDayDraft || activeCohortDayDraft.drills.length === 0) return;
    setCohortSaveName(activeCohortDayDraft.name || `${activeCohortDay} Workout`);
    if (!cohortEditMode) setCohortSaveDescription("");
    setCohortSaveNotes(activeCohortDayDraft.notes);
    setCohortSaveIntent(intent ?? (cohortEditMode || cohortDayIndex === cohortPracticeDays.length - 1 ? "send" : "continue"));
    setCohortSaveDialogOpen(true);
  };

  const saveActiveCohortDay = (action: "continue" | "exit" | "send" = cohortSaveIntent) => {
    if (!activeCohortDay || !activeCohortDayDraft) return;
    if (!cohortSaveName.trim()) {
      toast({ title: "Name this workout", description: "Enter a name before saving.", variant: "destructive" });
      return;
    }
    const invalidDrillTarget = activeCohortDayDraft.drills.some((entry) => {
      const duration = entry.defaultDuration ? Number(entry.defaultDuration) : null;
      const sets = entry.defaultSets ? Number(entry.defaultSets) : null;
      const reps = entry.defaultReps ? Number(entry.defaultReps) : null;
      return (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 240))
        || (sets !== null && (!Number.isInteger(sets) || sets < 1 || sets > 20))
        || (reps !== null && (!Number.isInteger(reps) || reps < 1 || reps > 500))
        || (entry.coachingNotes?.length ?? 0) > 500;
    });
    if (invalidDrillTarget) {
      toast({
        title: "Check the drill targets",
        description: "Minutes must be 1–240, sets 1–20, reps 1–500, and coaching notes 500 characters or fewer.",
        variant: "destructive",
      });
      return;
    }
    const estimatedMinutes = estimateCohortWorkoutMinutes(activeCohortDayDraft, allAvailableDrills);
    if (estimatedMinutes > 240) {
      toast({
        title: "This workout is over four hours",
        description: "Remove a few drills so the estimated time is 240 minutes or less.",
        variant: "destructive",
      });
      return;
    }

    const savedDraft: CohortWorkoutDayDraft = {
      ...activeCohortDayDraft,
      name: cohortSaveName.trim(),
      notes: cohortSaveNotes.trim(),
      duration: String(estimatedMinutes),
      saved: true,
    };

    if (cohortEditMode) {
      cohortEditMutation.mutate({
        name: savedDraft.name,
        description: cohortSaveDescription.trim(),
        estimatedDuration: estimatedMinutes,
        notes: savedDraft.notes,
        drills: savedDraft.drills.map((entry, index) => ({
          drillId: entry.drillId,
          variationId: entry.variationId || null,
          sortOrder: index,
          defaultDuration: entry.defaultDuration ? Number(entry.defaultDuration) : null,
          defaultSets: entry.defaultSets ? Number(entry.defaultSets) : null,
          defaultReps: entry.defaultReps ? Number(entry.defaultReps) : null,
          coachingNotes: entry.coachingNotes?.trim() || null,
        })),
      });
      return;
    }

    const nextDrafts = { ...cohortDayDrafts, [activeCohortDay]: savedDraft };
    const nextIndex = (action === "continue" || action === "exit")
      && cohortDayIndex < cohortPracticeDays.length - 1
      ? cohortDayIndex + 1
      : cohortDayIndex;
    cohortDraftSaveMutation.mutate({
      drafts: nextDrafts,
      currentDayIndex: nextIndex,
      action,
      savedDay: activeCohortDay,
    });
  };

  const saveAndExitCohortBuilder = () => {
    if (cohortDraftSaveMutation.isPending || cohortAssignmentMutation.isPending || cohortEditMutation.isPending) return;
    if (cohortEditMode) {
      if (activeCohortDayDraft?.drills.length && !activeCohortDayDraft.saved) {
        openCohortSaveDialog("exit");
      } else {
        setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
      }
      return;
    }
    if (Object.keys(cohortDayDrafts).length === 0 && !activeCohortDayDraft?.drills.length) {
      setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
      return;
    }
    if (activeCohortDayDraft?.drills.length && !activeCohortDayDraft.saved) {
      openCohortSaveDialog("exit");
      return;
    }
    cohortDraftSaveMutation.mutate({
      drafts: cohortDayDrafts,
      currentDayIndex: cohortDayIndex,
      action: "exit",
    });
  };

  const closeSelectionMode = () => {
    if (cohortBuilderMode) {
      saveAndExitCohortBuilder();
      return;
    }
    if (fromStartChoice) {
      setLocation(workoutReturnTo && workoutReturnTo !== "/log" ? workoutReturnTo : "/log?workoutChoice=1", { replace: true });
      return;
    }
    if (launchedFromTrain) {
      setLocation(workoutReturnTo ?? "/log", { replace: true });
      return;
    }
    setSelectionMode(false);
    setSelectedDrillIds(new Set());
    setSelectedVariationIds({});
  };

  const startSelectedWorkout = (mode: "complete" | "track") => {
    if (selectedDrillIds.size === 0) return;
    const ids = Array.from(selectedDrillIds).join(",");
    track("drill_library_workout_started", { mode, drillCount: selectedDrillIds.size });
    const startParams = new URLSearchParams({ startDrills: ids, mode });
    const variations = Object.fromEntries(
      Object.entries(selectedVariationIds).filter(([drillId]) => selectedDrillIds.has(drillId)),
    );
    if (Object.keys(variations).length) startParams.set("startVariations", JSON.stringify(variations));
    if (params.get("challengeSlot") === "builder") startParams.set("challengeSlot", "builder");
    if (workoutReturnTo) startParams.set("returnTo", workoutReturnTo);
    setLocation(`/log?${startParams.toString()}`);
  };

  useEffect(() => {
    track("drill_library_view", {
      tab: activeTab,
      category: selectedCategory,
    });
  }, []);

  useEffect(() => {
    const hasFilter = selectedCategory !== "all";
    const hasSearch = searchQuery.trim().length >= 2;
    if (!hasFilter && !hasSearch) return;

    const timer = window.setTimeout(() => {
      track("drill_library_filter", {
        tab: activeTab,
        category: selectedCategory,
        searchLength: hasSearch ? searchQuery.trim().length : 0,
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [activeTab, selectedCategory, searchQuery]);

  const { data: drills, isLoading, isError: drillsError, refetch: refetchDrills } = useQuery<Drill[]>({
    queryKey: ['/api/drills'],
  });

  const { data: communityDrills, isLoading: communityLoading } = useQuery<Drill[]>({
    queryKey: ['/api/drills/community'],
  });

  const shareMutation = useMutation({
    mutationFn: async ({ drillId, isShared }: { drillId: string; isShared: boolean }) => {
      await apiRequest("PUT", `/api/drills/${drillId}/share`, { isShared });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drills/community'] });
    },
    onError: () => {
      toast({ title: "Failed to update sharing", variant: "destructive" });
    },
  });

  const handleToggleShare = (drillId: string, isShared: boolean) => {
    shareMutation.mutate({ drillId, isShared });
    toast({ 
      title: isShared ? "Drill shared with community" : "Drill unshared",
      description: isShared ? "Other players can now see and use this drill." : "This drill is now private.",
    });
  };

  const deleteDrillMutation = useMutation({
    mutationFn: async (drillId: string) => {
      await apiRequest("DELETE", `/api/user/drills/${drillId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/my-drills'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drills/community'] });
      toast({ title: "Drill deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete drill", variant: "destructive" });
    },
  });

  const adminDrills = useMemo(() => {
    if (!drills) return [];
    return drills.filter(d => !d.userId);
  }, [drills]);

  const myDrills = useMemo(() => {
    if (!drills || !user) return [];
    return drills.filter(d => d.userId === user.id);
  }, [drills, user]);

  const allAvailableDrills = useMemo(() => Array.from(new Map(
    [...adminDrills, ...(communityDrills ?? []), ...myDrills].map((drill) => [drill.id, drill]),
  ).values()), [adminDrills, communityDrills, myDrills]);
  const submitSavedWorkout = () => {
    const drillIds = Array.from(selectedDrillIds);
    if (!drillIds.length || !saveTemplateName.trim() || savedWorkoutLimitReached) return;
    const drillEntries = drillIds.map((drillId) => {
      const drill = allAvailableDrills.find((item) => item.id === drillId);
      const variationId = selectedVariationIds[drillId] ?? null;
      const variation = drill?.drillVariations?.find((item) => item.id === variationId);
      return {
        drillId,
        variationId,
        defaultDuration: variation?.durationSeconds
          ? Math.max(1, Math.ceil(variation.durationSeconds / 60))
          : null,
        defaultReps: variation?.targetReps ?? null,
      };
    });
    const durationSeconds = drillEntries.reduce((total, entry) => {
      const drill = allAvailableDrills.find((item) => item.id === entry.drillId);
      const variation = drill?.drillVariations?.find((item) => item.id === entry.variationId);
      return total + (variation?.durationSeconds ?? drill?.duration ?? 0);
    }, 0);
    const estimatedDuration = durationSeconds > 0 ? Math.ceil(durationSeconds / 60) : undefined;
    saveTemplateMutation.mutate({
      name: saveTemplateName.trim(),
      description: saveTemplateDescription.trim(),
      drillEntries,
      ...(estimatedDuration ? { estimatedDuration } : {}),
    });
  };

  const handleDrillSelection = (drillId: string) => {
    if (!cohortBuilderMode) {
      if (selectedDrillIds.has(drillId)) {
        toggleDrillSelection(drillId);
        return;
      }
      const drill = allAvailableDrills.find((item) => item.id === drillId);
      if (drill?.drillVariations?.length) {
        setVariationDialogDrill(drill);
        setSelectedVariationId(selectedVariationIds[drillId] ?? "");
        return;
      }
      toggleDrillSelection(drillId);
      return;
    }
    if (activeCohortDayDraft?.drills.some((entry) => entry.drillId === drillId)) {
      toggleDrillSelection(drillId);
      return;
    }

    const drill = allAvailableDrills.find((item) => item.id === drillId);
    if (drill?.drillVariations?.length) {
      setVariationDialogDrill(drill);
      setSelectedVariationId("");
      return;
    }
    toggleDrillSelection(drillId);
  };

  const openVariationPicker = (entry: CohortWorkoutDrillDraft) => {
    const drill = allAvailableDrills.find((item) => item.id === entry.drillId);
    if (!drill?.drillVariations?.length) return;
    setVariationDialogDrill(drill);
    setSelectedVariationId(entry.variationId);
  };

  const saveCohortVariation = () => {
    if (!variationDialogDrill || !activeCohortDayDraft || !selectedVariationId) return;
    const variation = variationDialogDrill.drillVariations?.find((item) => item.id === selectedVariationId);
    if (!variation) return;

    const existingIndex = activeCohortDayDraft.drills.findIndex((entry) => entry.drillId === variationDialogDrill.id);
    const nextEntry: CohortWorkoutDrillDraft = {
      drillId: variationDialogDrill.id,
      variationId: variation.id,
      defaultDuration: variation.durationSeconds ? String(Math.max(1, Math.ceil(variation.durationSeconds / 60))) : "",
      defaultSets: "",
      defaultReps: variation.targetReps ? String(variation.targetReps) : "",
      coachingNotes: "",
    };
    const drills = [...activeCohortDayDraft.drills];
    if (existingIndex >= 0) {
      const existing = drills[existingIndex];
      drills[existingIndex] = existing.variationId === variation.id
        ? { ...nextEntry, ...existing }
        : nextEntry;
    }
    else drills.push(nextEntry);

    updateActiveCohortDraft({ drills, saved: false });
    setVariationDialogDrill(null);
  };

  const saveWorkoutVariation = () => {
    if (!variationDialogDrill || !selectedVariationId) return;
    setSelectedDrillIds((current) => new Set(current).add(variationDialogDrill.id));
    setSelectedVariationIds((current) => ({
      ...current,
      [variationDialogDrill.id]: selectedVariationId,
    }));
    setVariationDialogDrill(null);
  };

  const openWorkoutVariationPicker = (drillId: string) => {
    const drill = allAvailableDrills.find((item) => item.id === drillId);
    if (!drill?.drillVariations?.length) return;
    setVariationDialogDrill(drill);
    setSelectedVariationId(selectedVariationIds[drillId] ?? "");
  };

  const filterDrills = (drillList: Drill[] | undefined) => sortDrills(
    (drillList ?? []).filter((drill) =>
      matchesLibraryFilters(drill, searchQuery, selectedSkillTags, selectedFormatTags)
      && (selectedCategory === "all" || drill.category === selectedCategory)
    ),
    sortOrder,
  );

  const filteredHandlzDrills = useMemo(() => filterDrills(adminDrills), [
    adminDrills, searchQuery, selectedCategory, selectedSkillTags, selectedFormatTags, sortOrder,
  ]);
  const filteredCommunityDrills = useMemo(() => filterDrills(communityDrills), [
    communityDrills, searchQuery, selectedCategory, selectedSkillTags, selectedFormatTags, sortOrder,
  ]);
  const filteredMyDrills = useMemo(() => filterDrills(myDrills), [
    myDrills, searchQuery, selectedCategory, selectedSkillTags, selectedFormatTags, sortOrder,
  ]);

  const activeDrills = activeTab === "community"
    ? communityDrills ?? []
    : activeTab === "my-drills"
      ? myDrills
      : adminDrills;
  const matchingActiveDrillCount = activeDrills.filter((drill) =>
    matchesLibraryFilters(drill, searchQuery, selectedSkillTags, selectedFormatTags)
    && (selectedCategory === "all" || drill.category === selectedCategory)
  ).length;
  const activeFilterCount = selectedSkillTags.length + selectedFormatTags.length + Number(selectedCategory !== "all");
  const hasLibraryFilters = activeFilterCount > 0 || selectedCategory !== "all" || searchQuery.trim().length > 0;

  if ((cohortBuilderMode || adminCatalogCreateMode) && adminCheckQuery.isLoading) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Checking admin access…</div>;
  }

  if (adminCatalogCreateMode && adminCheckQuery.data?.isAdmin !== true) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-300">Only an admin can add workouts to the PLAYR1 library.</div>;
  }

  if (cohortBuilderMode && adminCheckQuery.data?.isAdmin !== true) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-300">Only a cohort administrator can assign these workouts.</div>;
  }

  if (cohortBuilderMode && cohortAdminQuery.isLoading) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Loading the selected player’s schedule…</div>;
  }

  if (cohortBuilderMode && (
    cohortAdminQuery.isError
    || !cohortMember
    || (cohortAssignmentMode && (
      !Number.isInteger(cohortWeek)
      || cohortWeek < 1
      || cohortWeek > 8
    ))
  )) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-6 text-center">
        <p className="text-sm font-semibold text-rose-200">The selected active player could not be loaded.</p>
        <Button type="button" variant="outline" onClick={closeSelectionMode} className="border-white/15 text-zinc-200">
          Return to cohort profiles
        </Button>
      </div>
    );
  }

  if (cohortEditMode && cohortEditAssignmentQuery.isLoading) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Loading the assigned workout…</div>;
  }

  if (cohortEditMode && (
    cohortEditAssignmentQuery.isError
    || !cohortEditAssignmentQuery.data
    || cohortEditAssignmentQuery.data.playerId !== cohortPlayerId
    || !cohortEditAssignmentQuery.data.workout
  )) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-6 text-center">
        <p className="text-sm font-semibold text-rose-200">The assigned workout could not be loaded.</p>
        <div className="flex justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => cohortEditAssignmentQuery.refetch()} className="border-white/15 text-zinc-200">
            Try again
          </Button>
          <Button type="button" variant="outline" onClick={() => setLocation("/admin/shooting-cohort?view=profiles", { replace: true })} className="border-white/15 text-zinc-200">
            Return to profiles
          </Button>
        </div>
      </div>
    );
  }

  const cohortEditHydrationKey = `edit:${cohortEditAssignmentId}`;
  if (cohortEditMode && hydratedCohortDraftRef.current !== cohortEditHydrationKey) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Preparing the assigned workout for editing…</div>;
  }

  const cohortDraftHydrationKey = `${cohortPlayerId}:${cohortWeek}`;
  if (cohortAssignmentMode && cohortDraftQuery.isError) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-6 text-center">
        <p className="text-sm font-semibold text-rose-200">Saved workout progress could not be loaded.</p>
        <div className="flex justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => cohortDraftQuery.refetch()} className="border-white/15 text-zinc-200">
            Try again
          </Button>
          <Button type="button" variant="outline" onClick={() => setLocation("/admin/shooting-cohort?view=profiles", { replace: true })} className="border-white/15 text-zinc-200">
            Return to profiles
          </Button>
        </div>
      </div>
    );
  }

  if (cohortAssignmentMode && (
    cohortDraftQuery.isLoading
    || cohortDraftQuery.isFetching
    || (cohortDraftQuery.isSuccess && hydratedCohortDraftRef.current !== cohortDraftHydrationKey)
  )) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Restoring saved workout progress…</div>;
  }

  if (drillsError) {
    return (
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        {fromStartChoice && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/log?workoutChoice=1", { replace: true })}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to workout choices
          </Button>
        )}
        <QueryError message="Unable to load the drill library. Check your connection and try again." onRetry={refetchDrills} />
      </div>
    );
  }

  if (showProBuilder) {
    return <ProWorkoutBuilder
      drills={adminDrills}
      plan={subscription?.plan}
      onUpgrade={() => openProOffer("Pro Workout Builder")}
      onUseWorkout={(ids) => {
        track("drill_library_workout_started", { mode: "track", drillCount: ids.length, source: "workout_builder" });
        const startParams = new URLSearchParams({ startDrills: ids.join(","), mode: "track" });
        if (workoutReturnTo) startParams.set("returnTo", workoutReturnTo);
        setLocation(`/log?${startParams.toString()}`);
      }}
    />;
  }

  return (
    <div className={selectionMode
      ? "mx-auto flex h-full min-h-0 max-w-7xl flex-col gap-4 overflow-hidden p-4 sm:p-6"
      : "mx-auto max-w-7xl space-y-6 p-4 sm:p-6"
    }>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="whitespace-nowrap text-xl font-bold sm:text-2xl" data-testid="text-page-title">
            {selectionMode ? cohortEditMode ? "Edit Assigned Workout" : "Build Your Workout" : "Drill Library"}
          </h1>
          {selectionMode && cohortBuilderMode && (
            <p className="mt-1 text-sm text-muted-foreground">
              {cohortEditMode
                ? `Edit ${cohortEditAssignmentQuery.data?.workout?.workout.name || "assigned workout"} for ${cohortPlayerName}`
                : `Build separate workouts for ${cohortPlayerName}`}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {searchOpen && (
            <Input
              autoFocus
              placeholder="Search drills"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !searchQuery) setSearchOpen(false);
              }}
              className="h-10 w-28 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500 sm:w-52"
              data-testid="input-search-drills"
            />
          )}
          <Button type="button" variant="outline" size="icon" onClick={() => {
            if (searchOpen && searchQuery) setSearchQuery("");
            else setSearchOpen((open) => !open);
          }} aria-label={searchOpen ? (searchQuery ? "Clear drill search" : "Close drill search") : "Search drills"}
             className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-300 transition hover:border-white/40 hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,0.10)]">
            {searchOpen && !searchQuery ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </Button>
          {user && !selectionMode && (
            <Button onClick={() => setLocation("/log?create=1")} variant="outline" size="icon" aria-label="Create a drill" title="Create a drill" className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-100 transition hover:border-white/40 hover:bg-zinc-900 hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,0.10)]" data-testid="button-create-drill-nav">
              <Plus className="h-5 w-5" />
            </Button>
          )}
          {user && selectionMode && (
            <Button
              onClick={closeSelectionMode}
              variant="outline"
              size="icon"
              aria-label={cohortBuilderMode ? "Return to cohort profiles" : fromStartChoice ? "Return to workout choices" : "Close workout builder"}
              title={cohortBuilderMode ? "Return to cohort profiles" : fromStartChoice ? "Return to workout choices" : "Close workout builder"}
              className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-orange-400/50"
            >
              {cohortBuilderMode ? <ArrowLeft className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(tab) => {
          setActiveTab(tab);
          setSelectedCategory("all");
        }}
        className={selectionMode ? "workout-builder-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 pr-1" : undefined}
      >
        <div className="flex flex-col gap-2">
          <TabsList
            className={`grid h-auto w-full max-w-[560px] ${adminCatalogCreateMode ? "grid-cols-1" : user ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-xl border border-border/60 bg-muted/30 p-1`}
            data-testid="tabs-drill-library"
          >
            <TabsTrigger
              value="handlz"
              data-testid="tab-handlz-drills"
              aria-label="PLAYR1 drills"
              className="group h-9 gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Playr1Logo className="h-4 w-[58px] object-contain" />
            </TabsTrigger>
            {!adminCatalogCreateMode && <TabsTrigger
              value="community"
              data-testid="tab-community-drills"
              className="group h-9 gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-data-[state=active]:text-white/80 sm:h-4 sm:w-4" />
              <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">Community</span>
            </TabsTrigger>}
            {user && !adminCatalogCreateMode && (
              <TabsTrigger
                value="my-drills"
                data-testid="tab-my-drills"
                className="group h-9 gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-data-[state=active]:text-white/80 sm:h-4 sm:w-4" />
                <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">My Drills</span>
              </TabsTrigger>
            )}
          </TabsList>
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-xs text-muted-foreground" aria-live="polite">
              Showing {activeTab === "community" ? filteredCommunityDrills.length : activeTab === "my-drills" ? filteredMyDrills.length : filteredHandlzDrills.length} of {activeDrills.length} drills
              {activeFilterCount > 0 ? ` · ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}
              {sortOrder !== "title-asc" ? ` · ${DRILL_SORT_OPTIONS.find((option) => option.value === sortOrder)?.label}` : ""}
            </p>
            <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                aria-label={`Sort and filter drills${activeFilterCount ? `, ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}`}
                title="Sort and filter drills"
                className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-zinc-700 bg-zinc-900 p-0 text-zinc-100 hover:border-orange-400/60 sm:self-auto"
                data-testid="button-drill-sort-filter"
              >
                <ListFilter className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold leading-none text-black">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[88vh] overflow-y-auto border-zinc-700 bg-zinc-950 text-zinc-100 sm:max-w-xl">
              <DialogHeader>
                <DialogTitle className="font-heading text-xl font-black uppercase">Sort & Filter Drills</DialogTitle>
                <DialogDescription className="text-zinc-400">
                  Choose an order and narrow the list by skill or tag. Selections within each group match any selected option.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6">
                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-white">Sort by</span>
                  <select
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value as DrillSortOrder)}
                    className="h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-orange-400"
                    data-testid="select-drill-sort-order"
                  >
                    {DRILL_SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <fieldset className="space-y-3">
                  <legend className="text-sm font-semibold text-white">Filter by skill and tag</legend>
                  <div className="space-y-3">
                    {WORKOUT_BUILDER_SKILL_OPTIONS.map((skill) => {
                      const checked = selectedSkillTags.includes(skill.value);
                      const formats = WORKOUT_BUILDER_FORMATS_BY_SKILL[skill.value];
                      return (
                        <section key={skill.value} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                          <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-white">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(value) => setSelectedSkillTags((current) => value
                                ? [...current, skill.value]
                                : current.filter((tag) => tag !== skill.value))}
                            />
                            <span>{skill.label}</span>
                          </label>
                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {formats.map((tag) => {
                              const tagChecked = selectedFormatTags.includes(tag.value);
                              return (
                                <label key={tag.value} className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs hover:border-zinc-600 sm:text-sm">
                                  <Checkbox
                                    checked={tagChecked}
                                    onCheckedChange={(value) => setSelectedFormatTags((current) => value
                                      ? [...current, tag.value]
                                      : current.filter((selected) => selected !== tag.value))}
                                  />
                                  <span>{tag.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="flex justify-between gap-3 border-t border-zinc-800 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-zinc-300 hover:text-white"
                    onClick={() => {
                      setSortOrder("title-asc");
                      setSelectedSkillTags([]);
                      setSelectedFormatTags([]);
                      setSelectedCategory("all");
                      setSearchQuery("");
                    }}
                  >
                    Clear filters
                  </Button>
                  <Button type="button" onClick={() => setFiltersOpen(false)} className="bg-[#f26a1b] text-black hover:bg-[#ff7a2f]">
                    Show {matchingActiveDrillCount} drills
                  </Button>
                </div>
              </div>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        {cohortBuilderMode && activeCohortDayDraft && (
          <section className="mt-2 space-y-2" data-testid="cohort-assignment-day-panel">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
                  {cohortEditMode
                    ? cohortEditAssignmentQuery.data?.cohortWeek
                      ? `Week ${cohortEditAssignmentQuery.data.cohortWeek} · Editing assigned workout`
                      : "Unscheduled · Editing assigned workout"
                    : `Week ${cohortWeek} · Workout ${cohortDayIndex + 1} of ${cohortPracticeDays.length}`}
                </p>
                <h2 className="font-heading text-lg font-black uppercase text-white">{activeCohortDay}</h2>
              </div>
              <p className="text-xs text-zinc-500">
                {cohortPracticeDays.filter((day) => getCohortDayDraft(day).saved).length}/{cohortPracticeDays.length} saved
              </p>
            </div>
            <div className="flex gap-1" aria-hidden="true">
              {cohortPracticeDays.map((day, index) => (
                <span
                  key={day}
                  className={`h-1 flex-1 rounded-full ${
                    index < cohortDayIndex || getCohortDayDraft(day).saved
                      ? "bg-orange-400"
                      : index === cohortDayIndex
                        ? "bg-orange-400/50"
                        : "bg-white/10"
                  }`}
                />
              ))}
            </div>
            {cohortDayIndex > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCohortDayIndex((current) => Math.max(0, current - 1))}
                className="h-7 px-1 text-xs text-zinc-500 hover:text-white"
                data-testid="button-previous-practice-day"
              >
                <ArrowLeft className="mr-1 h-3 w-3" />
                Previous day
              </Button>
            )}
          </section>
        )}

        <div className="mt-4 space-y-3">
          <TabsContent value="handlz" className="mt-0 space-y-4">
            {selectionMode && isLoading
              ? <DrillGrid drills={filteredHandlzDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
              : selectionMode || (!isLoading && !hasLibraryFilters && sortOrder === "title-asc")
                ? <DrillRows drills={filteredHandlzDrills} selectionMode={selectionMode} selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
                : <DrillGrid
                  drills={filteredHandlzDrills}
                  viewMode={viewMode}
                  searchQuery={searchQuery}
                  isLoading={isLoading}
                  selectionMode={selectionMode}
                  selectedDrillIds={activeSelectedDrillIds}
                  onSelect={handleDrillSelection}
                />}
          </TabsContent>

          <TabsContent value="community" className="mt-0 space-y-4">
            {selectionMode && communityLoading
              ? <DrillGrid drills={filteredCommunityDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
              : selectionMode
                ? <DrillRows drills={filteredCommunityDrills} selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
                : <DrillGrid
                  drills={filteredCommunityDrills}
                  viewMode={viewMode}
                  searchQuery={searchQuery}
                  isLoading={communityLoading}
                  selectionMode={selectionMode}
                  selectedDrillIds={activeSelectedDrillIds}
                  onSelect={handleDrillSelection}
                />}
          </TabsContent>

          {user && (
            <TabsContent value="my-drills" className="mt-0 space-y-4">
              {selectionMode && isLoading
                ? <DrillGrid drills={filteredMyDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
                : selectionMode
                  ? <DrillRows drills={filteredMyDrills} selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={handleDrillSelection} />
                  : <DrillGrid
                    drills={filteredMyDrills}
                    viewMode={viewMode}
                    searchQuery={searchQuery}
                    isLoading={isLoading}
                    showShareToggle
                    onToggleShare={handleToggleShare}
                    onDelete={(drillId) => deleteDrillMutation.mutate(drillId)}
                    selectionMode={selectionMode}
                    selectedDrillIds={activeSelectedDrillIds}
                    onSelect={handleDrillSelection}
                  />}
            </TabsContent>
          )}
        </div>
        {cohortBuilderMode && activeCohortDayDraft && (
          <section className="mt-3 space-y-2" data-testid="cohort-selected-drills">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xs font-black uppercase tracking-wide text-zinc-300">Selected drills</h3>
              <span className="font-mono text-[10px] text-zinc-500">{activeCohortDayDraft.drills.length}</span>
            </div>
            {activeCohortDayDraft.drills.length === 0 ? (
              <p className="text-xs text-zinc-500">Choose drills from the library to build this day.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {activeCohortDayDraft.drills.map((entry, index) => {
                  const drill = allAvailableDrills.find((item) => item.id === entry.drillId);
                  const variation = drill?.drillVariations?.find((item) => item.id === entry.variationId);
                  return (
                    <div key={entry.drillId} className="space-y-2 py-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-5 shrink-0 font-mono text-[10px] text-orange-300">{String(index + 1).padStart(2, "0")}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{drill?.title || entry.drillId}</p>
                          {variation && <p className="truncate text-[11px] text-orange-200">{variation.title}</p>}
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => moveCohortDrill(entry.drillId, -1)}
                          disabled={index === 0}
                          className="h-7 w-7 shrink-0 text-zinc-500 hover:text-white disabled:opacity-30"
                          aria-label={`Move ${drill?.title || "drill"} earlier`}
                          data-testid={`button-move-cohort-drill-up-${entry.drillId}`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => moveCohortDrill(entry.drillId, 1)}
                          disabled={index === activeCohortDayDraft.drills.length - 1}
                          className="h-7 w-7 shrink-0 text-zinc-500 hover:text-white disabled:opacity-30"
                          aria-label={`Move ${drill?.title || "drill"} later`}
                          data-testid={`button-move-cohort-drill-down-${entry.drillId}`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        {drill?.drillVariations?.length ? (
                          <Button type="button" variant="ghost" size="sm" onClick={() => openVariationPicker(entry)} className="h-7 px-2 text-[10px] text-zinc-400 hover:text-white">
                            Change
                          </Button>
                        ) : null}
                        <Button type="button" size="icon" variant="ghost" onClick={() => toggleDrillSelection(entry.drillId)} className="h-7 w-7 shrink-0 text-zinc-500 hover:text-rose-300" aria-label={`Remove ${drill?.title || "drill"}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pl-7">
                        <label className="space-y-1">
                          <span className="block font-mono text-[8px] uppercase tracking-wide text-zinc-500">Minutes</span>
                          <Input
                            type="number"
                            min={1}
                            max={240}
                            value={entry.defaultDuration}
                            onChange={(event) => updateCohortDrillDraft(entry.drillId, { defaultDuration: event.target.value })}
                            className="h-8 border-white/10 bg-black/40 px-2 text-xs text-white"
                            aria-label={`${drill?.title || "Drill"} duration in minutes`}
                            data-testid={`input-cohort-drill-duration-${entry.drillId}`}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="block font-mono text-[8px] uppercase tracking-wide text-zinc-500">Sets</span>
                          <Input
                            type="number"
                            min={1}
                            max={20}
                            value={entry.defaultSets ?? ""}
                            onChange={(event) => updateCohortDrillDraft(entry.drillId, { defaultSets: event.target.value })}
                            className="h-8 border-white/10 bg-black/40 px-2 text-xs text-white"
                            aria-label={`${drill?.title || "Drill"} sets`}
                            data-testid={`input-cohort-drill-sets-${entry.drillId}`}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="block font-mono text-[8px] uppercase tracking-wide text-zinc-500">Reps</span>
                          <Input
                            type="number"
                            min={1}
                            max={500}
                            value={entry.defaultReps}
                            onChange={(event) => updateCohortDrillDraft(entry.drillId, { defaultReps: event.target.value })}
                            className="h-8 border-white/10 bg-black/40 px-2 text-xs text-white"
                            aria-label={`${drill?.title || "Drill"} reps`}
                            data-testid={`input-cohort-drill-reps-${entry.drillId}`}
                          />
                        </label>
                      </div>
                      <label className="block space-y-1 pl-7">
                        <span className="block font-mono text-[8px] uppercase tracking-wide text-zinc-500">Coaching notes</span>
                        <Input
                          value={entry.coachingNotes ?? ""}
                          maxLength={500}
                          onChange={(event) => updateCohortDrillDraft(entry.drillId, { coachingNotes: event.target.value })}
                          placeholder="Optional note for this drill"
                          className="h-8 border-white/10 bg-black/40 px-2 text-xs text-white placeholder:text-zinc-600"
                          aria-label={`${drill?.title || "Drill"} coaching notes`}
                          data-testid={`input-cohort-drill-notes-${entry.drillId}`}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </Tabs>
      {selectionMode && (
        cohortBuilderMode ? (
          <div className="z-30 shrink-0 border-t border-white/10 bg-zinc-950/95 px-1 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4" data-testid="cohort-assignment-tray">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-black">
                {activeCohortDayDraft?.drills.length ?? 0}
              </span>
              <div className="min-w-0">
                <p className="font-heading text-xs uppercase tracking-wide text-white sm:text-sm">{activeCohortDay} · {activeCohortDayDraft?.drills.length ?? 0} drills selected</p>
                <p className="truncate text-[10px] text-zinc-500 sm:text-xs">
                  {cohortEditMode ? "Only this assigned workout will change." : "Save this workout or save your place and exit."}
                </p>
              </div>
            </div>
            <div className="mt-2 flex w-full gap-2 sm:mt-0 sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={saveAndExitCohortBuilder}
                disabled={cohortDraftSaveMutation.isPending || cohortAssignmentMutation.isPending || cohortEditMutation.isPending}
                className="h-10 flex-1 gap-2 border-white/15 text-zinc-200 hover:bg-white/5 sm:flex-none"
                data-testid="button-save-exit-cohort-workout"
              >
                <ArrowLeft className="h-4 w-4" />
                Save & exit
              </Button>
              <Button
                type="button"
                onClick={() => openCohortSaveDialog()}
                disabled={!activeCohortDayDraft?.drills.length || cohortDraftSaveMutation.isPending || cohortAssignmentMutation.isPending || cohortEditMutation.isPending}
                className="h-10 flex-1 gap-2 bg-orange-500 font-bold text-black hover:bg-orange-400 disabled:opacity-40 sm:flex-none"
                data-testid="button-save-cohort-workout"
              >
                <Check className="h-4 w-4" />
                {cohortEditMode ? "Update workout" : `Save ${activeCohortDay} workout`}
              </Button>
            </div>
          </div>
        ) : (
          <div className="z-30 shrink-0 rounded-xl border border-zinc-700 bg-zinc-950/95 p-2.5 shadow-xl backdrop-blur" data-testid="drill-selection-tray">
            {!cohortBuilderMode && Object.entries(selectedVariationIds).some(([drillId]) => selectedDrillIds.has(drillId)) && (
              <div className="mb-2 flex max-w-full gap-1.5 overflow-x-auto pb-0.5" aria-label="Selected shot-count options" data-testid="selected-drill-variations">
                {Object.entries(selectedVariationIds)
                  .filter(([drillId]) => selectedDrillIds.has(drillId))
                  .map(([drillId, variationId]) => {
                    const drill = allAvailableDrills.find((item) => item.id === drillId);
                    const variation = drill?.drillVariations?.find((item) => item.id === variationId);
                    if (!drill || !variation) return null;
                    return (
                      <button
                        key={drillId}
                        type="button"
                        onClick={() => openWorkoutVariationPicker(drillId)}
                        className="shrink-0 rounded-full border border-orange-400/40 bg-orange-400/10 px-2.5 py-1 text-[10px] font-semibold text-orange-100 hover:border-orange-300"
                        aria-label={`Change ${drill.title} shot-count option, currently ${variation.title}`}
                        data-testid={`button-change-selected-variation-${drillId}`}
                      >
                        {drill.title}: {variation.title} · Change
                      </button>
                    );
                  })}
              </div>
            )}
            <div className={saveTemplateMode
              ? "flex items-center justify-between gap-2"
              : "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f26a1b] text-xs font-bold text-black">
                  {activeSelectedDrillIds.size}
                </span>
                <p className="truncate font-heading text-xs uppercase tracking-wide text-white sm:text-sm">
                  {activeSelectedDrillIds.size} drill{activeSelectedDrillIds.size === 1 ? "" : "s"} selected
                </p>
              </div>
              <div className={saveTemplateMode ? "flex shrink-0 items-center gap-2" : "flex w-full items-center gap-2 sm:w-auto"}>
                {saveTemplateMode ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={activeSelectedDrillIds.size === 0}
                    onClick={() => setIsSaveTemplateDialogOpen(true)}
                    className="h-10 shrink-0 gap-1.5 rounded-full bg-[#f26a1b] px-3 text-[11px] font-bold text-black hover:bg-[#ff7a2f] sm:px-4 sm:text-sm"
                    data-testid="button-save-selected-workout"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Workout
                  </Button>
                ) : (
                  <>
                    <ToggleGroup
                      type="single"
                      value={selectedWorkoutMode}
                      onValueChange={(value) => {
                        if (value === "complete" || value === "track") setSelectedWorkoutMode(value);
                      }}
                      aria-label="Choose workout tracking mode"
                      className="grid h-10 min-w-0 flex-1 grid-cols-2 rounded-full border border-white/10 bg-black p-1 sm:flex-none"
                      data-testid="toggle-workout-mode"
                    >
                      <ToggleGroupItem
                        type="button"
                        value="complete"
                        aria-label="Quick Complete"
                        className="h-8 min-w-0 gap-1 rounded-full px-2 text-[11px] text-zinc-400 hover:text-white data-[state=on]:bg-[#f26a1b] data-[state=on]:text-black data-[state=on]:shadow-sm sm:px-3 sm:text-xs"
                        data-testid="toggle-workout-mode-complete"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        Quick
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        type="button"
                        value="track"
                        aria-label="Track Stats"
                        className="h-8 min-w-0 gap-1 rounded-full px-2 text-[11px] text-zinc-400 hover:text-white data-[state=on]:bg-[#f26a1b] data-[state=on]:text-black data-[state=on]:shadow-sm sm:px-3 sm:text-xs"
                        data-testid="toggle-workout-mode-track"
                      >
                        <Target className="h-3.5 w-3.5 shrink-0" />
                        Track
                      </ToggleGroupItem>
                    </ToggleGroup>
                    <Button
                      type="button"
                      size="sm"
                      disabled={activeSelectedDrillIds.size === 0}
                      onClick={() => startSelectedWorkout(selectedWorkoutMode)}
                      className="h-10 shrink-0 gap-1.5 rounded-full bg-[#f26a1b] px-4 text-xs font-bold text-black hover:bg-[#ff7a2f] sm:text-sm"
                      data-testid="button-start-selected-workout"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Start Workout
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )
      )}
      <Dialog open={isSaveTemplateDialogOpen} onOpenChange={setIsSaveTemplateDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[#090909] text-zinc-100" data-testid="dialog-save-selected-workout">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">Save Workout</DialogTitle>
            <DialogDescription>Give this workout a name so you can start it later.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitSavedWorkout();
            }}
            className="space-y-4"
          >
            <label className="block space-y-2 text-sm font-medium" htmlFor="input-saved-template-name">
              Workout Name
              <Input
                id="input-saved-template-name"
                value={saveTemplateName}
                onChange={(event) => setSaveTemplateName(event.target.value)}
                placeholder="e.g., Midrange Workout"
                maxLength={100}
                autoFocus
                data-testid="input-saved-template-name"
              />
            </label>
            <label className="block space-y-2 text-sm font-medium" htmlFor="input-saved-template-description">
              Description <span className="font-normal text-zinc-500">(optional)</span>
              <Textarea
                id="input-saved-template-description"
                value={saveTemplateDescription}
                onChange={(event) => setSaveTemplateDescription(event.target.value)}
                placeholder="Add a short note about this workout"
                maxLength={1000}
                data-testid="input-saved-template-description"
              />
            </label>
            {savedWorkoutLimitReached && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f26a1b]/25 bg-[#f26a1b]/[0.06] p-3">
                <p className="text-xs text-zinc-300">Free accounts can save up to 3 workouts.</p>
                <Button type="button" size="sm" variant="outline" onClick={() => openProOffer("unlimited saved workouts")}>
                  Upgrade to Pro
                </Button>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsSaveTemplateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!saveTemplateName.trim() || saveTemplateMutation.isPending || savedWorkoutLimitReached || selectedDrillIds.size === 0}
                className="bg-[#f26a1b] font-bold text-black hover:bg-[#ff7a2f]"
                data-testid="button-confirm-save-selected-workout"
              >
                {saveTemplateMutation.isPending ? "Saving..." : "Save Workout"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(variationDialogDrill)}
        onOpenChange={(open) => {
          if (!open) setVariationDialogDrill(null);
        }}
      >
        <DialogContent className="max-w-md border-white/10 bg-zinc-950 text-white" data-testid="dialog-cohort-drill-variation">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">Choose a variation</DialogTitle>
            <DialogDescription className="text-zinc-400">
              {variationDialogDrill?.title} has multiple options. Choose one for this workout.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(variationDialogDrill?.drillVariations ?? []).map((variation) => {
              const selected = selectedVariationId === variation.id;
              const details = [
                variation.durationSeconds ? `${Math.ceil(variation.durationSeconds / 60)} min` : null,
                variation.difficulty,
              ].filter(Boolean).join(" · ");
              return (
                <button
                  key={variation.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedVariationId(variation.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selected ? "border-orange-400 bg-orange-400/10" : "border-white/10 bg-white/[0.02] hover:border-white/25"
                  }`}
                  data-testid={`button-select-variation-${variation.id}`}
                >
                  <span className="block font-heading text-sm font-bold uppercase">{variation.title}</span>
                  {details && <span className="mt-1 block text-xs text-zinc-400">{details}</span>}
                  {variation.description && <span className="mt-1 block text-xs leading-relaxed text-zinc-500">{variation.description}</span>}
                </button>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setVariationDialogDrill(null)} className="border-white/15 text-zinc-300">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={cohortBuilderMode ? saveCohortVariation : saveWorkoutVariation}
              disabled={!selectedVariationId}
              className="bg-orange-500 font-bold text-black hover:bg-orange-400"
              data-testid="button-confirm-drill-variation"
            >
              Use variation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={cohortSaveDialogOpen} onOpenChange={setCohortSaveDialogOpen}>
        <DialogContent className="max-w-md border-white/10 bg-zinc-950 text-white" data-testid="dialog-save-cohort-workout">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">
              {cohortEditMode ? "Edit assigned workout" : `Save ${activeCohortDay} workout`}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {cohortEditMode
                ? "Update the workout details for this assignment. Completed sessions stay unchanged."
                : "Name the workout and add any notes the player should see."}
            </DialogDescription>
          </DialogHeader>
          {activeCohortDayDraft && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wide text-zinc-400">Estimated time</span>
                <span className="font-heading text-lg font-black text-orange-300">
                  {estimateCohortWorkoutMinutes(activeCohortDayDraft, allAvailableDrills)} min
                </span>
              </div>
              <label className="block space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Workout name</span>
                <Input
                  autoFocus
                  value={cohortSaveName}
                  maxLength={120}
                  onChange={(event) => {
                    setCohortSaveName(event.target.value);
                    updateActiveCohortDraft({ name: event.target.value, saved: false });
                  }}
                  className="h-11 border-white/10 bg-black/40 text-white"
                  data-testid="input-cohort-workout-name"
                />
              </label>
              {cohortEditMode && (
                <label className="block space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Workout description</span>
                  <Textarea
                    value={cohortSaveDescription}
                    maxLength={2000}
                    onChange={(event) => {
                      setCohortSaveDescription(event.target.value);
                      updateActiveCohortDraft({ saved: false });
                    }}
                    placeholder="Optional"
                    className="min-h-20 resize-y border-white/10 bg-black/40 text-white placeholder:text-zinc-600"
                    data-testid="input-cohort-workout-description"
                  />
                </label>
              )}
              <label className="block space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Player notes</span>
                <Textarea
                  value={cohortSaveNotes}
                  maxLength={2000}
                  onChange={(event) => {
                    setCohortSaveNotes(event.target.value);
                    updateActiveCohortDraft({ notes: event.target.value, saved: false });
                  }}
                  placeholder="Optional"
                  className="min-h-20 resize-y border-white/10 bg-black/40 text-white placeholder:text-zinc-600"
                  data-testid="input-cohort-workout-notes"
                />
              </label>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setCohortSaveDialogOpen(false)} className="border-white/15 text-zinc-300">
              Cancel
            </Button>
            {cohortSaveIntent !== "exit" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => saveActiveCohortDay("exit")}
                disabled={cohortDraftSaveMutation.isPending || cohortAssignmentMutation.isPending || cohortEditMutation.isPending}
                className="border-white/15 text-zinc-200"
                data-testid="button-save-exit-cohort-dialog"
              >
                Save & exit
              </Button>
            )}
            <Button
              type="button"
              onClick={() => saveActiveCohortDay()}
              disabled={cohortDraftSaveMutation.isPending || cohortAssignmentMutation.isPending || cohortEditMutation.isPending}
              className="bg-orange-500 font-bold text-black hover:bg-orange-400"
              data-testid="button-confirm-save-cohort-workout"
            >
              {cohortEditMutation.isPending
                ? "Saving changes..."
                : cohortDraftSaveMutation.isPending
                ? "Saving progress..."
                : cohortAssignmentMutation.isPending
                  ? "Sending to player..."
                  : cohortEditMode
                    ? "Save changes"
                    : cohortSaveIntent === "exit"
                    ? "Save & exit"
                    : cohortSaveIntent === "send"
                      ? "Send week to player"
                      : "Save & next day"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
