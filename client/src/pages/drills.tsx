import { useState, useMemo, useEffect } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Playr1Logo } from "@/components/playr1-logo";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { track } from "@/lib/track";
import { countSavedWorkouts, getSavedWorkoutLimit, isAtSavedWorkoutLimit } from "@shared/workout-limits";
import { useShootingCohortAdminQuery } from "@/lib/shooting-cohort-api";
import { 
  Search, 
  Play,
  Users,
  User,
  ArrowLeft,
  Share2,
  Target,
  Dumbbell,
  Plus,
  Trash2,
  Check,
  X,
  ListFilter,
  ArrowDown,
  ArrowUp,
  GripVertical,
} from "lucide-react";
import type { Drill, DrillCategory, DifficultyLevel } from "@shared/schema";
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

type CohortWorkoutDrillDraft = {
  drillId: string;
  defaultDuration: string;
  defaultSets: string;
  defaultReps: string;
  coachingNotes: string;
};

type CohortWorkoutDayDraft = {
  name: string;
  description: string;
  duration: string;
  notes: string;
  drills: CohortWorkoutDrillDraft[];
};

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

    if (a.duration == null || b.duration == null) {
      if (a.duration == null && b.duration == null) return a.title.localeCompare(b.title);
      return a.duration == null ? 1 : -1;
    }
    const aDuration = a.duration;
    const bDuration = b.duration;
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
      <Card>
        <CardContent className="p-12 text-center">
          <Play className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">No Drills Found</h3>
          <p className="text-muted-foreground mb-4 max-w-md mx-auto">
            {searchQuery 
              ? `No drills match "${searchQuery}". Try a different search term.`
              : "No drills available in this category yet. Check back soon!"}
          </p>
        </CardContent>
      </Card>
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
              selectable={selectionMode}
              selected={selectedDrillIds?.has(drill.id)}
              onSelect={onSelect}
            />
            {(showShareToggle || onDelete) && (
              <div 
                className="mt-2 flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-muted/50"
                onClick={(e) => e.stopPropagation()}
              >
                {showShareToggle && onToggleShare ? (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </div>
                ) : <div />}
                <div className="flex items-center gap-2">
                  {showShareToggle && onToggleShare && (
                    <Switch
                      checked={drill.isShared || false}
                      onCheckedChange={(checked) => onToggleShare(drill.id, checked)}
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
  const proBuildRequested = params.get("build") === "pro";
  const cohortAssignmentMode = params.get("cohortAssign") === "1";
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
  const [selectionMode, setSelectionMode] = useState(launchedFromTrain || cohortAssignmentMode);
  const [showProBuilder, setShowProBuilder] = useState(proBuildRequested);
  const [selectedDrillIds, setSelectedDrillIds] = useState<Set<string>>(new Set());
  const [cohortDayIndex, setCohortDayIndex] = useState(0);
  const [cohortDayDrafts, setCohortDayDrafts] = useState<Record<string, CohortWorkoutDayDraft>>({});
  const [, setLocation] = useLocation();
  const { openProOffer } = useProUpgrade();
  const { user } = useAuth();
  const { toast } = useToast();
  const adminCheckQuery = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
    enabled: cohortAssignmentMode && Boolean(user),
    retry: false,
  });
  const cohortAdminQuery = useShootingCohortAdminQuery(cohortAssignmentMode && adminCheckQuery.data?.isAdmin === true);
  const cohortMember = cohortAdminQuery.data?.applications.find(
    (application) => application.userId === cohortPlayerId && application.status === "active",
  ) ?? null;
  const cohortPlayerName = cohortMember?.displayName?.trim() || cohortMember?.email?.trim() || "Player";
  const cohortPracticeDays = cohortMember?.answers.practiceDays ?? [];
  const activeCohortDay = cohortPracticeDays[cohortDayIndex] ?? "";

  const createDefaultCohortDayDraft = (day: string): CohortWorkoutDayDraft => ({
    name: `${cohortPlayerName} · ${day}`,
    description: "",
    duration: String(cohortMember?.answers.sessionMinutes || 45),
    notes: "",
    drills: [],
  });
  const getCohortDayDraft = (day: string) => cohortDayDrafts[day] ?? createDefaultCohortDayDraft(day);
  const activeCohortDayDraft = activeCohortDay ? getCohortDayDraft(activeCohortDay) : null;
  const activeSelectedDrillIds = cohortAssignmentMode
    ? new Set(activeCohortDayDraft?.drills.map((entry) => entry.drillId) ?? [])
    : selectedDrillIds;

  const { data: savedWorkouts, isLoading: savedWorkoutsLoading } = useQuery<Array<{ id: string; isAssigned?: boolean }>>({
    queryKey: ["/api/workouts/personal"],
  });
  const { data: subscription, isLoading: subscriptionLoading } = useQuery<{ plan?: string }>({
    queryKey: ["/api/billing/subscription"],
  });
  const savedWorkoutLimit = getSavedWorkoutLimit(subscription?.plan);
  const savedWorkoutLimitReached = !savedWorkoutsLoading
    && !subscriptionLoading
    && isAtSavedWorkoutLimit(countSavedWorkouts(savedWorkouts ?? []), savedWorkoutLimit);

  const cohortPracticeDaysReady = cohortPracticeDays.length > 0
    && cohortPracticeDays.every((day) => {
      const draft = getCohortDayDraft(day);
      return Boolean(draft.name.trim()) && draft.drills.length > 0;
    });
  const cohortAssignmentsComplete = cohortPracticeDaysReady
    && cohortPracticeDays.every((day) => {
      const draft = getCohortDayDraft(day);
      return (!draft.duration.trim() || (/^\d+$/.test(draft.duration) && Number(draft.duration) >= 1 && Number(draft.duration) <= 240))
        && draft.drills.every((entry) => (
          (!entry.defaultDuration.trim() || (/^\d+$/.test(entry.defaultDuration) && Number(entry.defaultDuration) >= 1 && Number(entry.defaultDuration) <= 240))
          && (!entry.defaultSets.trim() || (/^\d+$/.test(entry.defaultSets) && Number(entry.defaultSets) >= 1 && Number(entry.defaultSets) <= 20))
          && (!entry.defaultReps.trim() || (/^\d+$/.test(entry.defaultReps) && Number(entry.defaultReps) >= 1 && Number(entry.defaultReps) <= 500))
          && entry.coachingNotes.length <= 500
        ));
    });

  const cohortAssignmentMutation = useMutation({
    mutationFn: () => {
      if (!cohortPlayerId || !Number.isInteger(cohortWeek) || cohortWeek < 1 || cohortWeek > 8) {
        throw new Error("The selected player or cohort week is invalid. Return to the cohort profile and try again.");
      }
      return apiRequest("POST", "/api/admin/custom-workout-assignments/batch", {
        playerId: cohortPlayerId,
        cohortWeek,
        assignments: cohortPracticeDays.map((day) => {
          const draft = getCohortDayDraft(day);
          return {
            cohortDay: day,
            name: draft.name.trim(),
            description: draft.description.trim() || null,
            estimatedDuration: draft.duration ? Number(draft.duration) : null,
            notes: draft.notes.trim() || null,
            drills: draft.drills.map((entry, index) => ({
              drillId: entry.drillId,
              sortOrder: index,
              defaultDuration: entry.defaultDuration ? Number(entry.defaultDuration) : null,
              defaultSets: entry.defaultSets ? Number(entry.defaultSets) : null,
              defaultReps: entry.defaultReps ? Number(entry.defaultReps) : null,
              coachingNotes: entry.coachingNotes.trim() || null,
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
      setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
    },
    onError: (error: Error) => toast({
      title: "Could not assign practice-day workouts",
      description: error.message,
      variant: "destructive",
    }),
  });

  const updateActiveCohortDraft = (updates: Partial<CohortWorkoutDayDraft>) => {
    if (!activeCohortDay) return;
    setCohortDayDrafts((current) => ({
      ...current,
      [activeCohortDay]: {
        ...(current[activeCohortDay] ?? createDefaultCohortDayDraft(activeCohortDay)),
        ...updates,
      },
    }));
  };

  const toggleDrillSelection = (drillId: string) => {
    if (cohortAssignmentMode && activeCohortDayDraft) {
      const existingIndex = activeCohortDayDraft.drills.findIndex((entry) => entry.drillId === drillId);
      const drills = existingIndex >= 0
        ? activeCohortDayDraft.drills.filter((entry) => entry.drillId !== drillId)
        : [...activeCohortDayDraft.drills, {
          drillId,
          defaultDuration: "",
          defaultSets: "",
          defaultReps: "",
          coachingNotes: "",
        }];
      updateActiveCohortDraft({ drills });
      return;
    }
    setSelectedDrillIds((current) => {
      const next = new Set(current);
      if (next.has(drillId)) next.delete(drillId);
      else next.add(drillId);
      return next;
    });
  };

  const updateCohortDrillEntry = (index: number, key: keyof CohortWorkoutDrillDraft, value: string) => {
    if (!activeCohortDayDraft) return;
    updateActiveCohortDraft({
      drills: activeCohortDayDraft.drills.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, [key]: value } : entry,
      ),
    });
  };

  const moveCohortDrillEntry = (index: number, direction: -1 | 1) => {
    if (!activeCohortDayDraft) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= activeCohortDayDraft.drills.length) return;
    const drills = [...activeCohortDayDraft.drills];
    [drills[index], drills[nextIndex]] = [drills[nextIndex], drills[index]];
    updateActiveCohortDraft({ drills });
  };

  const submitCohortWorkouts = () => {
    const incompleteIndex = cohortPracticeDays.findIndex((day) => {
      const draft = getCohortDayDraft(day);
      return !draft.name.trim() || draft.drills.length === 0;
    });
    if (incompleteIndex >= 0) {
      setCohortDayIndex(incompleteIndex);
      toast({
        title: "Finish each practice-day workout",
        description: "Choose at least one drill and a workout name for every saved practice day.",
        variant: "destructive",
      });
      return;
    }
    if (!cohortAssignmentsComplete) {
      toast({
        title: "Check the workout details",
        description: "Use whole numbers within the displayed limits for minutes, sets, and reps.",
        variant: "destructive",
      });
      return;
    }
    cohortAssignmentMutation.mutate();
  };

  const closeSelectionMode = () => {
    if (cohortAssignmentMode) {
      setLocation("/admin/shooting-cohort?view=profiles", { replace: true });
      return;
    }
    if (launchedFromTrain) {
      setLocation("/log", { replace: true });
      return;
    }
    setSelectionMode(false);
    setSelectedDrillIds(new Set());
  };

  const startSelectedWorkout = (mode: "complete" | "track") => {
    if (selectedDrillIds.size === 0) return;
    const ids = Array.from(selectedDrillIds).join(",");
    track("drill_library_workout_started", { mode, drillCount: selectedDrillIds.size });
    setLocation(`/log?startDrills=${encodeURIComponent(ids)}&mode=${mode}`);
  };

  const saveSelectedWorkout = () => {
    if (selectedDrillIds.size < 2 || savedWorkoutLimitReached) return;
    const ids = Array.from(selectedDrillIds).join(",");
    track("drill_library_workout_save_started", { drillCount: selectedDrillIds.size });
    setLocation(`/log?startDrills=${encodeURIComponent(ids)}&mode=track&saveTemplate=1`);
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

  if (cohortAssignmentMode && adminCheckQuery.isLoading) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Checking admin access…</div>;
  }

  if (cohortAssignmentMode && adminCheckQuery.data?.isAdmin !== true) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-300">Only a cohort administrator can assign these workouts.</div>;
  }

  if (cohortAssignmentMode && cohortAdminQuery.isLoading) {
    return <div className="mx-auto max-w-xl p-6 text-center text-sm text-zinc-400">Loading the selected player’s schedule…</div>;
  }

  if (cohortAssignmentMode && (
    cohortAdminQuery.isError
    || !cohortMember
    || !Number.isInteger(cohortWeek)
    || cohortWeek < 1
    || cohortWeek > 8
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

  if (drillsError) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <QueryError message="Unable to load the drill library. Check your connection and try again." onRetry={refetchDrills} />
      </div>
    );
  }

  if (showProBuilder) {
    return <ProWorkoutBuilder
      drills={adminDrills}
      onUseWorkout={(ids) => {
        track("drill_library_workout_started", { mode: "track", drillCount: ids.length, source: "workout_builder" });
        setLocation(`/log?startDrills=${encodeURIComponent(ids.join(","))}&mode=track`);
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
            {selectionMode ? "Build Your Workout" : "Drill Library"}
          </h1>
          {selectionMode && (
            <p className="mt-1 text-sm text-muted-foreground">
              {cohortAssignmentMode
                ? `Build separate workouts for ${cohortPlayerName}`
                : "Browse and tap drills to add them"}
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
            className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-orange-400/50 hover:text-orange-300">
            {searchOpen && !searchQuery ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </Button>
          {user && !selectionMode && (
            <Button onClick={() => setLocation("/log?create=1")} variant="outline" size="icon" aria-label="Create a drill" title="Create a drill" className="h-10 w-10 shrink-0 rounded-full border-orange-900 bg-black text-orange-300 ring-1 ring-orange-900/80 shadow-[0_0_14px_rgba(124,45,18,0.18)] hover:bg-zinc-950 hover:text-orange-200" data-testid="button-create-drill-nav">
              <Plus className="h-5 w-5" />
            </Button>
          )}
          {user && selectionMode && (
            <Button
              onClick={closeSelectionMode}
              variant="outline"
              size="icon"
              aria-label={cohortAssignmentMode ? "Return to cohort profiles" : launchedFromTrain ? "Back to training" : "Cancel selection"}
              title={cohortAssignmentMode ? "Return to cohort profiles" : launchedFromTrain ? "Back to training" : "Cancel selection"}
              className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-orange-400/50"
            >
              {cohortAssignmentMode || launchedFromTrain ? <ArrowLeft className="h-4 w-4" /> : <X className="h-4 w-4" />}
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <TabsList
            className={`grid h-auto w-full max-w-[560px] ${user ? "grid-cols-3" : "grid-cols-2"} gap-1 rounded-xl border border-border/60 bg-muted/30 p-1`}
            data-testid="tabs-drill-library"
          >
            <TabsTrigger
              value="handlz"
              data-testid="tab-handlz-drills"
              aria-label="PLAYR1 drills"
              className="h-9 gap-1.5 rounded-lg px-2 text-xs data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Playr1Logo className="h-4 w-[58px] object-contain" />
            </TabsTrigger>
            <TabsTrigger
              value="community"
              data-testid="tab-community-drills"
              className="h-9 gap-1.5 rounded-lg px-2 text-xs data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Users className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              Community
            </TabsTrigger>
            {user && (
              <TabsTrigger
                value="my-drills"
                data-testid="tab-my-drills"
                className="h-9 gap-1.5 rounded-lg px-2 text-xs data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm sm:gap-2 sm:px-4 sm:text-sm"
              >
                <User className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                My Drills
              </TabsTrigger>
            )}
          </TabsList>
          <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                aria-label={`Sort and filter drills${activeFilterCount ? `, ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}`}
                title="Sort and filter drills"
                className="relative flex h-10 w-10 shrink-0 self-end items-center justify-center rounded-full border-zinc-700 bg-zinc-900 p-0 text-zinc-100 hover:border-orange-400/60 sm:self-auto"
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
                  <Button type="button" onClick={() => setFiltersOpen(false)} className="bg-orange-500 text-black hover:bg-orange-400">
                    Show {matchingActiveDrillCount} drills
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {cohortAssignmentMode && activeCohortDayDraft && (
          <section className="mt-4 space-y-3 rounded-xl border border-orange-400/20 bg-orange-400/[0.04] p-3 sm:p-4" data-testid="cohort-assignment-day-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-heading text-sm font-black uppercase tracking-wide text-white">{cohortPlayerName} · Week {cohortWeek}</p>
                <p className="text-xs text-zinc-400">Create a different workout for every saved practice day.</p>
              </div>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-zinc-300">
                {cohortPracticeDays.filter((day) => getCohortDayDraft(day).drills.length > 0).length}/{cohortPracticeDays.length} ready
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Practice day workouts">
              {cohortPracticeDays.map((day, index) => {
                const ready = getCohortDayDraft(day).drills.length > 0;
                return (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={cohortDayIndex === index}
                    onClick={() => setCohortDayIndex(index)}
                    className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      cohortDayIndex === index
                        ? "border-orange-300/50 bg-orange-300/15 text-orange-100"
                        : "border-white/10 bg-black/30 text-zinc-400 hover:text-white"
                    }`}
                    data-testid={`tab-cohort-practice-day-${day.toLowerCase()}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-emerald-400" : "bg-zinc-700"}`} />
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Workout name</span>
                <Input
                  value={activeCohortDayDraft.name}
                  maxLength={120}
                  onChange={(event) => updateActiveCohortDraft({ name: event.target.value })}
                  className="h-10 border-white/10 bg-black/40 text-white"
                  data-testid="input-cohort-workout-name"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Estimated minutes</span>
                <Input
                  type="number"
                  min={1}
                  max={240}
                  value={activeCohortDayDraft.duration}
                  onChange={(event) => updateActiveCohortDraft({ duration: event.target.value })}
                  className="h-10 border-white/10 bg-black/40 text-white"
                  data-testid="input-cohort-workout-duration"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Player notes</span>
                <Input
                  value={activeCohortDayDraft.notes}
                  maxLength={2000}
                  onChange={(event) => updateActiveCohortDraft({ notes: event.target.value })}
                  placeholder="Optional"
                  className="h-10 border-white/10 bg-black/40 text-white placeholder:text-zinc-600"
                  data-testid="input-cohort-workout-notes"
                />
              </label>
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">Coach guidance</span>
                <Textarea
                  value={activeCohortDayDraft.description}
                  maxLength={2000}
                  onChange={(event) => updateActiveCohortDraft({ description: event.target.value })}
                  placeholder="What should the player focus on during this workout?"
                  className="min-h-16 resize-y border-white/10 bg-black/40 text-white placeholder:text-zinc-600"
                  data-testid="input-cohort-workout-guidance"
                />
              </label>
            </div>
          </section>
        )}

        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {activeTab === "community" ? filteredCommunityDrills.length : activeTab === "my-drills" ? filteredMyDrills.length : filteredHandlzDrills.length} of {activeDrills.length} drills
          {activeFilterCount > 0 ? ` · ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}
          {sortOrder !== "title-asc" ? ` · ${DRILL_SORT_OPTIONS.find((option) => option.value === sortOrder)?.label}` : ""}
        </p>

        <div className="mt-4 space-y-3">
          <TabsContent value="handlz" className="mt-0 space-y-4">
            {selectionMode && isLoading
              ? <DrillGrid drills={filteredHandlzDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
              : selectionMode || (!isLoading && !hasLibraryFilters && sortOrder === "title-asc")
                ? <DrillRows drills={filteredHandlzDrills} selectionMode={selectionMode} selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
                : <DrillGrid
                  drills={filteredHandlzDrills}
                  viewMode={viewMode}
                  searchQuery={searchQuery}
                  isLoading={isLoading}
                  selectionMode={selectionMode}
                  selectedDrillIds={activeSelectedDrillIds}
                  onSelect={toggleDrillSelection}
                />}
          </TabsContent>

          <TabsContent value="community" className="mt-0 space-y-4">
            {selectionMode && communityLoading
              ? <DrillGrid drills={filteredCommunityDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
              : selectionMode
                ? <DrillRows drills={filteredCommunityDrills} selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
                : <DrillGrid
                  drills={filteredCommunityDrills}
                  viewMode={viewMode}
                  searchQuery={searchQuery}
                  isLoading={communityLoading}
                  selectionMode={selectionMode}
                  selectedDrillIds={activeSelectedDrillIds}
                  onSelect={toggleDrillSelection}
                />}
          </TabsContent>

          {user && (
            <TabsContent value="my-drills" className="mt-0 space-y-4">
              {selectionMode && isLoading
                ? <DrillGrid drills={filteredMyDrills} viewMode={viewMode} searchQuery={searchQuery} isLoading selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
                : selectionMode
                  ? <DrillRows drills={filteredMyDrills} selectionMode selectedDrillIds={activeSelectedDrillIds} onSelect={toggleDrillSelection} />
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
                    onSelect={toggleDrillSelection}
                  />}
            </TabsContent>
          )}
        </div>
        {cohortAssignmentMode && activeCohortDayDraft && (
          <details className="mt-4 rounded-xl border border-white/10 bg-black/25 p-3" data-testid="cohort-selected-drills">
            <summary className="cursor-pointer list-none font-heading text-sm font-black uppercase tracking-wide text-white">
              Selected {activeCohortDay} drills
              <span className="ml-2 rounded-full bg-orange-500 px-2 py-0.5 font-mono text-[10px] text-black">
                {activeCohortDayDraft.drills.length}
              </span>
              <span className="ml-2 text-[10px] font-medium normal-case tracking-normal text-zinc-500">
                Edit order, targets, and coaching notes
              </span>
            </summary>
            {activeCohortDayDraft.drills.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500">Choose drills from any of the three library tabs to start this workout.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {activeCohortDayDraft.drills.map((entry, index) => {
                  const drill = allAvailableDrills.find((item) => item.id === entry.drillId);
                  return (
                    <div key={entry.drillId} className="rounded-lg border border-white/10 bg-zinc-950/80 p-3">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                          <span className="mr-2 text-orange-300">{String(index + 1).padStart(2, "0")}</span>
                          {drill?.title || entry.drillId}
                        </span>
                        <Button type="button" size="icon" variant="ghost" disabled={index === 0} onClick={() => moveCohortDrillEntry(index, -1)} className="h-7 w-7 text-zinc-400" aria-label={`Move ${drill?.title || "drill"} up`}>
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" disabled={index === activeCohortDayDraft.drills.length - 1} onClick={() => moveCohortDrillEntry(index, 1)} className="h-7 w-7 text-zinc-400" aria-label={`Move ${drill?.title || "drill"} down`}>
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" onClick={() => toggleDrillSelection(entry.drillId)} className="h-7 w-7 text-zinc-500 hover:text-rose-300" aria-label={`Remove ${drill?.title || "drill"}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <Input type="number" min={1} max={240} placeholder="Minutes" aria-label={`${drill?.title || "Drill"} minutes`} value={entry.defaultDuration} onChange={(event) => updateCohortDrillEntry(index, "defaultDuration", event.target.value)} className="h-9 border-white/10 bg-black/40 text-white placeholder:text-zinc-600" />
                        <Input type="number" min={1} max={20} placeholder="Sets" aria-label={`${drill?.title || "Drill"} sets`} value={entry.defaultSets} onChange={(event) => updateCohortDrillEntry(index, "defaultSets", event.target.value)} className="h-9 border-white/10 bg-black/40 text-white placeholder:text-zinc-600" />
                        <Input type="number" min={1} max={500} placeholder="Reps" aria-label={`${drill?.title || "Drill"} reps`} value={entry.defaultReps} onChange={(event) => updateCohortDrillEntry(index, "defaultReps", event.target.value)} className="h-9 border-white/10 bg-black/40 text-white placeholder:text-zinc-600" />
                      </div>
                      <Input
                        value={entry.coachingNotes}
                        maxLength={500}
                        onChange={(event) => updateCohortDrillEntry(index, "coachingNotes", event.target.value)}
                        placeholder="Coaching note for this drill"
                        className="mt-2 h-9 border-white/10 bg-black/40 text-white placeholder:text-zinc-600"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </details>
        )}
      </Tabs>
      {selectionMode && (
        cohortAssignmentMode ? (
          <div className="z-30 shrink-0 rounded-xl border border-orange-400/30 bg-zinc-950/95 p-3 shadow-xl backdrop-blur sm:flex sm:items-center sm:justify-between sm:gap-4" data-testid="cohort-assignment-tray">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-black">
                {activeCohortDayDraft?.drills.length ?? 0}
              </span>
              <div className="min-w-0">
                <p className="font-heading text-xs uppercase tracking-wide text-white sm:text-sm">
                  {activeCohortDay || "Practice day"} workout
                </p>
                <p className="truncate text-[10px] text-zinc-500 sm:text-xs">
                  {!cohortPracticeDaysReady
                    ? `Select drills for each of ${cohortPracticeDays.length} practice days.`
                    : cohortAssignmentsComplete
                      ? `All ${cohortPracticeDays.length} different workouts are ready.`
                      : "Check the workout minutes, sets, or reps."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={submitCohortWorkouts}
              disabled={!cohortPracticeDaysReady || cohortAssignmentMutation.isPending}
              className="mt-2 h-10 w-full gap-2 bg-orange-500 font-bold text-black hover:bg-orange-400 disabled:opacity-40 sm:mt-0 sm:w-auto"
              data-testid="button-assign-cohort-workouts"
            >
              <Dumbbell className="h-4 w-4" />
              {cohortAssignmentMutation.isPending
                ? "Assigning workouts..."
                : `Assign ${cohortPracticeDays.length} workouts`}
            </Button>
          </div>
        ) : (
          <div className="z-30 shrink-0 rounded-xl border border-zinc-700 bg-zinc-950/95 p-2.5 shadow-xl backdrop-blur" data-testid="drill-selection-tray">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-black">
                  {activeSelectedDrillIds.size}
                </span>
                <p className="font-heading text-xs uppercase tracking-wide text-white sm:text-sm">
                  {activeSelectedDrillIds.size} drill{activeSelectedDrillIds.size === 1 ? "" : "s"} selected
                </p>
                <p className="hidden text-xs text-zinc-500 lg:block">Save it or start training now.</p>
              </div>
              <div className="grid w-full grid-cols-3 gap-1.5 sm:w-auto">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={activeSelectedDrillIds.size < 2 || savedWorkoutLimitReached || savedWorkoutsLoading || subscriptionLoading}
                  onClick={saveSelectedWorkout}
                  className="h-9 min-w-0 gap-1 border-zinc-600 px-2 text-xs sm:px-3"
                  data-testid="button-save-selected-workout"
                >
                  <Dumbbell className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">{savedWorkoutLimitReached ? "Limit" : "Save"}</span>
                  <span className="hidden sm:inline">{savedWorkoutLimitReached ? "Limit Reached" : "Save Workout"}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={activeSelectedDrillIds.size === 0}
                  onClick={() => startSelectedWorkout("complete")}
                  className="h-9 min-w-0 gap-1 border-zinc-600 px-2 text-xs sm:px-3"
                  data-testid="button-start-quick-complete"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">Quick</span>
                  <span className="hidden sm:inline">Quick Complete</span>
                </Button>
                <Button
                  size="sm"
                  disabled={activeSelectedDrillIds.size === 0}
                  onClick={() => startSelectedWorkout("track")}
                  className="h-9 min-w-0 gap-1 px-2 text-xs sm:px-3"
                  data-testid="button-start-track-stats"
                >
                  <Target className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">Track</span>
                  <span className="hidden sm:inline">Track Stats</span>
                </Button>
              </div>
            </div>
            {savedWorkoutLimitReached && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs text-zinc-400">Free includes 3 saved workouts. Remove one or upgrade to save another.</p>
                <Button type="button" size="sm" variant="ghost" className="h-7 px-1 text-orange-300 hover:text-orange-200" onClick={() => openProOffer("unlimited saved workouts")}>
                  Upgrade to Pro
                </Button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
