import { useState, useMemo, useEffect } from "react";
import { useProUpgrade } from "@/components/pro-upgrade-dialog";
import { useQuery, useMutation } from "@tanstack/react-query";
import { QueryError } from "@/components/query-error";
import { Link, useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
} from "lucide-react";
import type { Drill, DrillCategory, DifficultyLevel } from "@shared/schema";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  WORKOUT_FORMAT_OPTIONS,
  WORKOUT_SKILL_OPTIONS,
  type WorkoutFormatTag,
  type WorkoutSkillTag,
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

const DRILL_CATEGORY_LABELS: Record<string, string> = {
  "ball-handling": "Ball Handling",
  finishing: "Finishing",
  passing: "Passing",
  shooting: "Shooting",
  defense: "Defense",
  "film-session": "Film Session",
  workouts: "Workouts",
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
  skillTags: WorkoutSkillTag[],
  formatTags: WorkoutFormatTag[],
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
  const formatTags = [...new Map(WORKOUT_FORMAT_OPTIONS
    .filter((tag) => !["mix", "shooting", "finishing", "post"].includes(tag.value))
    .map((tag) => [tag.value, tag])).values()];
  const rows = [
    ...WORKOUT_SKILL_OPTIONS.map((skill) => ({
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
      <h2 className="mb-3 font-heading text-lg font-black uppercase tracking-wide text-white">{row.title}</h2>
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
  const urlCategory = new URLSearchParams(searchParams).get('category') || 'all';
  const urlTab = new URLSearchParams(searchParams).get('tab') || 'handlz';
  const launchedFromTrain = new URLSearchParams(searchParams).get("build") === "1";
  const proBuildRequested = new URLSearchParams(searchParams).get("build") === "pro";
  
  const [activeTab, setActiveTab] = useState(urlTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortOrder, setSortOrder] = useState<DrillSortOrder>("title-asc");
  const [selectedSkillTags, setSelectedSkillTags] = useState<WorkoutSkillTag[]>([]);
  const [selectedFormatTags, setSelectedFormatTags] = useState<WorkoutFormatTag[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(launchedFromTrain);
  const [showProBuilder, setShowProBuilder] = useState(proBuildRequested);
  const [selectedDrillIds, setSelectedDrillIds] = useState<Set<string>>(new Set());
  const [, setLocation] = useLocation();
  const { openProOffer } = useProUpgrade();
  const { user } = useAuth();
  const { toast } = useToast();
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

  const toggleDrillSelection = (drillId: string) => {
    setSelectedDrillIds((current) => {
      const next = new Set(current);
      if (next.has(drillId)) next.delete(drillId);
      else next.add(drillId);
      return next;
    });
  };

  const closeSelectionMode = () => {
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
  const categoryCountDrills = useMemo(
    () => activeDrills.filter((drill) =>
      matchesLibraryFilters(drill, searchQuery, selectedSkillTags, selectedFormatTags)
    ),
    [activeDrills, searchQuery, selectedSkillTags, selectedFormatTags],
  );
  const categoryOptions = useMemo(() => {
    const categoryOrder = ["ball-handling", "finishing", "passing", "shooting", "defense", "film-session", "workouts"];
    const categories = [...new Set(activeDrills.map((drill) => drill.category))]
      .sort((a, b) => {
        const aIndex = categoryOrder.indexOf(a);
        const bIndex = categoryOrder.indexOf(b);
        return (aIndex < 0 ? categoryOrder.length : aIndex) - (bIndex < 0 ? categoryOrder.length : bIndex)
          || (DRILL_CATEGORY_LABELS[a] ?? a).localeCompare(DRILL_CATEGORY_LABELS[b] ?? b);
      });
    return [
      { value: "all", label: "All", count: categoryCountDrills.length },
      ...categories.map((category) => ({
        value: category,
        label: DRILL_CATEGORY_LABELS[category] ?? category,
        count: categoryCountDrills.filter((drill) => drill.category === category).length,
      })),
    ];
  }, [activeDrills, categoryCountDrills]);

  const activeFilterCount = selectedSkillTags.length + selectedFormatTags.length;
  const hasLibraryFilters = activeFilterCount > 0 || selectedCategory !== "all" || searchQuery.trim().length > 0;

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
          {selectionMode && <p className="mt-1 text-sm text-muted-foreground">Browse and tap drills to add them</p>}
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
            <Button onClick={closeSelectionMode} variant="outline" size="icon" aria-label={launchedFromTrain ? "Back to training" : "Cancel selection"} title={launchedFromTrain ? "Back to training" : "Cancel selection"} className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-orange-400/50">
              {launchedFromTrain ? <ArrowLeft className="h-4 w-4" /> : <X className="h-4 w-4" />}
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
                className="h-10 shrink-0 gap-2 border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-orange-400/60"
                data-testid="button-drill-sort-filter"
              >
                <ListFilter className="h-4 w-4" />
                Sort & Filter
                {activeFilterCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-black">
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
                  <legend className="mb-2 text-sm font-semibold text-white">Skills</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {WORKOUT_SKILL_OPTIONS.map((skill) => {
                      const checked = selectedSkillTags.includes(skill.value);
                      return (
                        <label key={skill.value} className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/70 px-2.5 py-2 text-sm hover:border-zinc-600">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) => setSelectedSkillTags((current) => value
                              ? [...current, skill.value]
                              : current.filter((tag) => tag !== skill.value))}
                          />
                          <span>{skill.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-3">
                  <legend className="mb-2 text-sm font-semibold text-white">Tags</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {WORKOUT_FORMAT_OPTIONS.map((tag) => {
                      const checked = selectedFormatTags.includes(tag.value);
                      return (
                        <label key={tag.value} className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/70 px-2.5 py-2 text-sm hover:border-zinc-600">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) => setSelectedFormatTags((current) => value
                              ? [...current, tag.value]
                              : current.filter((selected) => selected !== tag.value))}
                          />
                          <span>{tag.label}</span>
                        </label>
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
                    Show {categoryCountDrills.filter((drill) =>
                      selectedCategory === "all" || drill.category === selectedCategory
                    ).length} drills
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <nav aria-label="Filter drills by category" className="flex gap-2 overflow-x-auto pb-1">
          {categoryOptions.map((category) => {
            const selected = selectedCategory === category.value;
            return (
              <Button
                key={category.value}
                type="button"
                size="sm"
                variant={selected ? "default" : "outline"}
                onClick={() => setSelectedCategory(category.value)}
                aria-pressed={selected}
                className={selected
                  ? "h-9 shrink-0 gap-1.5 bg-orange-500 px-3 text-black hover:bg-orange-400"
                  : "h-9 shrink-0 gap-1.5 border-zinc-700 bg-zinc-900 px-3 text-zinc-300 hover:border-orange-400/50 hover:text-white"}
                data-testid={`filter-category-${category.value}`}
              >
                {category.label}
                <span className={selected ? "text-black/70" : "text-zinc-500"}>{category.count}</span>
              </Button>
            );
          })}
        </nav>

        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {activeTab === "community" ? filteredCommunityDrills.length : activeTab === "my-drills" ? filteredMyDrills.length : filteredHandlzDrills.length} of {activeDrills.length} drills
          {activeFilterCount > 0 ? ` · ${activeFilterCount} tag filters` : ""}
          {sortOrder !== "title-asc" ? ` · ${DRILL_SORT_OPTIONS.find((option) => option.value === sortOrder)?.label}` : ""}
        </p>

        <div className="mt-4 space-y-3">
          <TabsContent value="handlz" className="mt-0 space-y-4">
            {!selectionMode && !isLoading && !hasLibraryFilters && sortOrder === "title-asc"
              ? <DrillRows drills={filteredHandlzDrills} />
              : <DrillGrid
                drills={filteredHandlzDrills}
                viewMode={viewMode}
                searchQuery={searchQuery}
                isLoading={isLoading}
                selectionMode={selectionMode}
                selectedDrillIds={selectedDrillIds}
                onSelect={toggleDrillSelection}
              />}
          </TabsContent>

          <TabsContent value="community" className="mt-0 space-y-4">
            <DrillGrid 
              drills={filteredCommunityDrills} 
              viewMode={viewMode} 
              searchQuery={searchQuery}
              isLoading={communityLoading}
              selectionMode={selectionMode}
              selectedDrillIds={selectedDrillIds}
              onSelect={toggleDrillSelection}
            />
          </TabsContent>

          {user && (
            <TabsContent value="my-drills" className="mt-0 space-y-4">
              <DrillGrid 
                drills={filteredMyDrills} 
                viewMode={viewMode} 
                searchQuery={searchQuery}
                isLoading={isLoading}
                showShareToggle={true}
                onToggleShare={handleToggleShare}
                onDelete={(drillId) => deleteDrillMutation.mutate(drillId)}
                selectionMode={selectionMode}
                selectedDrillIds={selectedDrillIds}
                onSelect={toggleDrillSelection}
              />
            </TabsContent>
          )}
        </div>
      </Tabs>
      {selectionMode && (
        <div className="z-30 shrink-0 rounded-xl border border-zinc-700 bg-zinc-950/95 p-2.5 shadow-xl backdrop-blur" data-testid="drill-selection-tray">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-black">
                {selectedDrillIds.size}
              </span>
              <p className="font-heading text-xs uppercase tracking-wide text-white sm:text-sm">
                {selectedDrillIds.size} drill{selectedDrillIds.size === 1 ? "" : "s"} selected
              </p>
              <p className="hidden text-xs text-zinc-500 lg:block">Save it or start training now.</p>
            </div>
            <div className="grid w-full grid-cols-3 gap-1.5 sm:w-auto">
              <Button
                size="sm"
                variant="outline"
                disabled={selectedDrillIds.size < 2 || savedWorkoutLimitReached || savedWorkoutsLoading || subscriptionLoading}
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
                disabled={selectedDrillIds.size === 0}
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
                disabled={selectedDrillIds.size === 0}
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
      )}
    </div>
  );
}
