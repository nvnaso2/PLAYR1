import { useMemo, useState } from "react";
import { Bookmark, Dumbbell, ListFilter, Play, Plus, Search, User, X } from "lucide-react";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  WORKOUT_BUILDER_FORMATS_BY_SKILL,
  WORKOUT_BUILDER_SKILL_OPTIONS,
  type WorkoutBuilderFormatTag,
  type WorkoutBuilderSkillTag,
} from "@shared/workout-builder-taxonomy";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { WorkoutCover, type WorkoutCoverDrill } from "@/components/workout-cover";
import type { WorkoutDrill } from "@shared/schema";
import { getWorkoutCoverSummary } from "@/lib/workout-cover-summary";
import { Playr1Logo } from "@/components/playr1-logo";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type WorkoutLibraryItem = {
  id: string;
  name: string;
  description?: string | null;
  estimatedDuration?: number | null;
  category?: string | null;
  number?: string;
  coverUrl?: string | null;
  summary?: string | null;
  status?: string | null;
  savedCopyId?: string | null;
  drills: WorkoutLibraryDrill[];
};

export type WorkoutLibrarySourceTab = {
  id: string;
  label: string;
  ariaLabel: string;
  kind: "playr1" | "user";
  items: WorkoutLibraryItem[];
  emptyMessage?: string;
};

export type WorkoutLibraryDrill = WorkoutCoverDrill & Pick<WorkoutDrill, "drillId" | "variationId" | "coachingNotes">;

export type WorkoutWeekGroup = {
  week: number | null;
  label: string;
  items: WorkoutLibraryItem[];
};

type SortOrder =
  | "workout-number"
  | "name-asc"
  | "name-desc"
  | "duration-asc"
  | "duration-desc"
  | "drills-asc"
  | "drills-desc"
  | "type-asc"
  | "type-desc"
  | "difficulty-asc"
  | "difficulty-desc";

const SORT_OPTIONS: Array<{ value: SortOrder; label: string }> = [
  { value: "workout-number", label: "Workout Number" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "name-desc", label: "Name: Z to A" },
  { value: "duration-asc", label: "Time: Shortest First" },
  { value: "duration-desc", label: "Time: Longest First" },
  { value: "drills-asc", label: "Drills: Fewest First" },
  { value: "drills-desc", label: "Drills: Most First" },
  { value: "type-asc", label: "Type: A to Z" },
  { value: "type-desc", label: "Type: Z to A" },
  { value: "difficulty-asc", label: "Difficulty: Easy to Hard" },
  { value: "difficulty-desc", label: "Difficulty: Hard to Easy" },
];

const DIFFICULTY_RANK: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const SKILL_LABELS = Object.fromEntries(WORKOUT_BUILDER_SKILL_OPTIONS.map((skill) => [skill.value, skill.label]));

function workoutLibraryRowKey(workout: WorkoutLibraryItem): WorkoutBuilderSkillTag | "general" {
  const category = workout.category?.toLowerCase();
  const explicitSkill = WORKOUT_BUILDER_SKILL_OPTIONS.find((skill) => skill.value === category);
  if (explicitSkill) return explicitSkill.value;
  if (category && category !== "workouts" && category !== "general") return "general";
  const tags = workoutSkillTags(workout);
  return tags.length === 1 ? tags[0] : "general";
}

function workoutSkillTags(workout: WorkoutLibraryItem): WorkoutBuilderSkillTag[] {
  return [...new Set(workout.drills.flatMap(({ drill }) => getWorkoutSkillTags(drill))
    .filter((tag): tag is WorkoutBuilderSkillTag => tag in SKILL_LABELS))];
}

function workoutFormatTags(workout: WorkoutLibraryItem): WorkoutBuilderFormatTag[] {
  const supported = new Set(Object.values(WORKOUT_BUILDER_FORMATS_BY_SKILL).flatMap((tags) => tags.map((tag) => tag.value)));
  return [...new Set(workout.drills.flatMap(({ drill }) => getWorkoutFormatTags(drill))
    .filter((tag): tag is WorkoutBuilderFormatTag => supported.has(tag as WorkoutBuilderFormatTag)))];
}

function workoutTypeLabel(workout: WorkoutLibraryItem): string {
  return workoutSkillTags(workout).map((tag) => SKILL_LABELS[tag]).sort().join(", ");
}

function workoutDifficulty(workout: WorkoutLibraryItem): number | null {
  const values = workout.drills.map(({ drill }) => DIFFICULTY_RANK[drill.difficulty ?? ""]).filter(Number.isFinite);
  return values.length ? Math.max(...values) : null;
}

function matchesFilters(
  workout: WorkoutLibraryItem,
  search: string,
  skills: WorkoutBuilderSkillTag[],
  formats: WorkoutBuilderFormatTag[],
): boolean {
  const query = search.trim().toLowerCase();
  const searchMatch = !query
    || workout.name.toLowerCase().includes(query)
    || Boolean(workout.description?.toLowerCase().includes(query))
    || workout.drills.some(({ drill }) =>
      drill.title.toLowerCase().includes(query) || Boolean(drill.description?.toLowerCase().includes(query)),
    );
  const workoutSkills = workoutSkillTags(workout);
  const workoutFormats = workoutFormatTags(workout);
  const skillMatch = skills.length === 0 || skills.some((skill) => workoutSkills.includes(skill));
  const formatMatch = formats.length === 0 || formats.some((format) => workoutFormats.includes(format));
  return searchMatch && skillMatch && formatMatch;
}

function sortWorkouts(workouts: WorkoutLibraryItem[], order: SortOrder): WorkoutLibraryItem[] {
  return [...workouts].sort((a, b) => {
    const titleOrder = a.name.localeCompare(b.name);
    if (order === "workout-number") {
      const aNumber = Number(a.number);
      const bNumber = Number(b.number);
      const aHasNumber = Number.isFinite(aNumber);
      const bHasNumber = Number.isFinite(bNumber);
      if (aHasNumber && bHasNumber) return aNumber - bNumber || titleOrder;
      if (aHasNumber !== bHasNumber) return aHasNumber ? -1 : 1;
      return titleOrder;
    }
    if (order === "name-asc") return titleOrder;
    if (order === "name-desc") return -titleOrder;
    if (order === "type-asc" || order === "type-desc") {
      const typeOrder = workoutTypeLabel(a).localeCompare(workoutTypeLabel(b)) || titleOrder;
      return order === "type-asc" ? typeOrder : -typeOrder;
    }
    if (order === "drills-asc" || order === "drills-desc") {
      const countOrder = a.drills.length - b.drills.length;
      return (order === "drills-asc" ? countOrder : -countOrder) || titleOrder;
    }
    if (order === "difficulty-asc" || order === "difficulty-desc") {
      const aRank = workoutDifficulty(a);
      const bRank = workoutDifficulty(b);
      if (aRank == null || bRank == null) {
        if (aRank == null && bRank == null) return titleOrder;
        return aRank == null ? 1 : -1;
      }
      const rankOrder = aRank - bRank;
      return (order === "difficulty-asc" ? rankOrder : -rankOrder) || titleOrder;
    }
    const aDuration = a.estimatedDuration ?? null;
    const bDuration = b.estimatedDuration ?? null;
    if (aDuration == null || bDuration == null) {
      if (aDuration == null && bDuration == null) return titleOrder;
      return aDuration == null ? 1 : -1;
    }
    const durationOrder = aDuration - bDuration;
    return (order === "duration-asc" ? durationOrder : -durationOrder) || titleOrder;
  });
}

function WorkoutCard({
  workout,
  position,
  onStart,
  onSave,
  isSaving = false,
}: {
  workout: WorkoutLibraryItem;
  position: number;
  onStart: (id: string) => void;
  onSave?: (workout: WorkoutLibraryItem) => void;
  isSaving?: boolean;
}) {
  const summary = workout.summary
    || getWorkoutCoverSummary(workout.drills, workout.estimatedDuration);
  const number = workout.number ?? String(position);
  const image = workout.coverUrl;
  const skillLabel = workoutTypeLabel(workout);

  return (
    <div className="relative">
    <button
      type="button"
      onClick={() => onStart(workout.id)}
      aria-label={`Start ${workout.name}${summary ? `, ${summary}` : ""}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-white/20 border-b-2 border-b-orange-500/70 bg-black text-left text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all duration-200 hover:border-white/50 hover:border-b-orange-400 hover:shadow-[0_12px_30px_rgba(255,255,255,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      data-testid={`card-workout-${workout.id}`}
    >
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-zinc-950">
        {image ? (
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : workout.drills.length > 0 ? (
          <WorkoutCover
            name={workout.name}
            description={workout.description}
            number={number}
            status={workout.status}
            estimatedDuration={workout.estimatedDuration}
            drills={workout.drills}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_35%,rgba(249,115,22,0.2),transparent_42%),linear-gradient(145deg,#272019,#090909_68%)] px-4 text-center">
            <Dumbbell className="h-8 w-8 text-orange-300/90" />
            <span className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-orange-100/70">
              {skillLabel || "PLAYR1 training"}
            </span>
          </div>
        )}
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-transparent transition-colors group-hover:bg-black/20">
          <span className="flex h-11 w-11 scale-90 items-center justify-center rounded-full border border-white/25 bg-zinc-950/70 text-orange-300 opacity-0 shadow-lg backdrop-blur-md transition-all duration-200 group-hover:scale-100 group-hover:border-white/60 group-hover:bg-zinc-950/90 group-hover:text-orange-400 group-hover:opacity-100">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </span>
        {workout.status && (image || workout.drills.length === 0) && (
          <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-black px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-white">
            {workout.status}
          </span>
        )}
      </div>
      <div className="flex min-h-[56px] flex-1 flex-col justify-center gap-1 bg-black px-2 py-2">
        <h3 className="line-clamp-1 font-heading text-[11px] font-black uppercase leading-tight text-white">{workout.name}</h3>
        <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-zinc-400">
          <span className="truncate">{summary}</span>
          <span className="shrink-0 text-orange-400">#{number}</span>
        </div>
      </div>
    </button>
      {onSave && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={Boolean(workout.savedCopyId) || isSaving}
          onClick={() => onSave(workout)}
          aria-label={workout.savedCopyId ? `${workout.name} is saved to My Workouts` : `Save ${workout.name} to My Workouts`}
          title={workout.savedCopyId ? "Saved to My Workouts" : "Save to My Workouts"}
          className={`absolute right-2 top-2 z-10 h-9 w-9 rounded-full border-white/30 bg-black/85 p-0 text-white shadow-lg backdrop-blur-sm transition hover:border-white hover:bg-white hover:text-black focus-visible:ring-white/70 ${workout.savedCopyId ? "border-white/50 text-white" : ""}`}
          data-testid={`button-save-workout-${workout.id}`}
        >
          <Bookmark className="h-4 w-4" fill={workout.savedCopyId ? "currentColor" : "none"} />
        </Button>
      )}
    </div>
  );
}

export function WorkoutLibraryBrowser({
  items,
  onStartWorkout,
  groups,
  title = "Workout Library",
  showTitle = true,
  hideSearchAndFilters = false,
  isLoading = false,
  preserveItemOrder = false,
  sourceTabs,
  onCreateWorkout,
  onSaveWorkout,
  savingWorkoutId,
  emptyCollectionMessage,
}: {
  items: WorkoutLibraryItem[];
  onStartWorkout: (workoutId: string) => void;
  groups?: WorkoutWeekGroup[];
  title?: string;
  showTitle?: boolean;
  hideSearchAndFilters?: boolean;
  isLoading?: boolean;
  preserveItemOrder?: boolean;
  sourceTabs?: WorkoutLibrarySourceTab[];
  onCreateWorkout?: () => void;
  onSaveWorkout?: (workout: WorkoutLibraryItem) => void;
  savingWorkoutId?: string | null;
  emptyCollectionMessage?: string;
}) {
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSourceId, setActiveSourceId] = useState(sourceTabs?.[0]?.id ?? "");
  const [sortOrder, setSortOrder] = useState<SortOrder>("workout-number");
  const [selectedSkills, setSelectedSkills] = useState<WorkoutBuilderSkillTag[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<WorkoutBuilderFormatTag[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(groups?.find((group) => group.items.length > 0)?.label ?? groups?.[0]?.label ?? null);
  const libraryMode = Boolean(sourceTabs);
  const activeSource = sourceTabs?.find((tab) => tab.id === activeSourceId) ?? sourceTabs?.[0];
  const activeItems = activeSource?.items ?? items;
  const activeFilterCount = selectedSkills.length + selectedFormats.length;
  const filtered = useMemo(
    () => {
      const matches = activeItems.filter((item) => matchesFilters(item, search, selectedSkills, selectedFormats));
      return preserveItemOrder ? matches : sortWorkouts(matches, sortOrder);
    },
    [activeItems, search, selectedSkills, selectedFormats, sortOrder, preserveItemOrder],
  );
  const filteredIds = useMemo(() => new Set(filtered.map((item) => item.id)), [filtered]);
  const groupsWithFilteredItems = groups?.map((group) => ({
    ...group,
    items: preserveItemOrder
      ? group.items.filter((item) => filteredIds.has(item.id))
      : sortWorkouts(group.items.filter((item) => filteredIds.has(item.id)), sortOrder),
  }));
  const workoutRows = useMemo(() => {
    const rows: Array<{ key: string; title: string; items: WorkoutLibraryItem[] }> = [];
    if (filtered.length) rows.push({ key: "all", title: "All Workouts", items: filtered });
    rows.push(...WORKOUT_BUILDER_SKILL_OPTIONS.map((skill) => ({
      key: skill.value,
      title: skill.label,
      items: filtered.filter((workout) => workoutLibraryRowKey(workout) === skill.value),
    })).filter((row) => row.items.length > 0));
    return rows;
  }, [filtered]);

  const filterDialog = (
    <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`Sort and filter workouts${activeFilterCount ? `, ${activeFilterCount} active filters` : ""}`}
          title="Sort and filter workouts"
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-zinc-700 bg-zinc-900 p-0 text-zinc-100 ${libraryMode ? "hover:border-white/45 hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,.10)]" : "hover:border-orange-400/60"}`}
          data-testid="button-workout-sort-filter"
        >
          <ListFilter className="h-4 w-4" />
          {activeFilterCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold leading-none text-black">{activeFilterCount}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-y-auto border-zinc-700 bg-zinc-950 text-zinc-100 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-black uppercase">Sort &amp; Filter Workouts</DialogTitle>
          <DialogDescription className="text-zinc-400">Choose an order and narrow the list by the skills and drill types inside each workout.</DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-white">Sort by</span>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)} className="h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-orange-400" data-testid="select-workout-sort-order">
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-white">Filter by skill and drill type</legend>
            <div className="space-y-3">
              {WORKOUT_BUILDER_SKILL_OPTIONS.map((skill) => (
                <section key={skill.value} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-white">
                    <Checkbox
                      checked={selectedSkills.includes(skill.value)}
                      onCheckedChange={(checked) => setSelectedSkills((current) => checked
                        ? [...current, skill.value]
                        : current.filter((value) => value !== skill.value))}
                    />
                    <span>{skill.label}</span>
                  </label>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {WORKOUT_BUILDER_FORMATS_BY_SKILL[skill.value].map((tag) => (
                      <label key={tag.value} className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs hover:border-zinc-600 sm:text-sm">
                        <Checkbox
                          checked={selectedFormats.includes(tag.value)}
                          onCheckedChange={(checked) => setSelectedFormats((current) => checked
                            ? [...current, tag.value]
                            : current.filter((value) => value !== tag.value))}
                        />
                        <span>{tag.label}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-between gap-3 border-t border-zinc-800 pt-4">
            <Button type="button" variant="ghost" className="text-zinc-300 hover:text-white" onClick={() => {
              setSortOrder("workout-number");
              setSelectedSkills([]);
              setSelectedFormats([]);
              setSearch("");
            }}>Clear filters</Button>
            <Button type="button" onClick={() => setFiltersOpen(false)} className="bg-[#f26a1b] text-black hover:bg-[#ff7a2f]">Show {filtered.length} workouts</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3" data-testid="workout-library-browser">
      {(showTitle || !hideSearchAndFilters) && <header className="flex shrink-0 items-center justify-between gap-3">
        {showTitle ? <h1 className="min-w-0 truncate text-xl font-bold sm:text-2xl" data-testid="text-page-title">{title}</h1> : <div />}
        {!hideSearchAndFilters && (libraryMode ? (
          <div className="flex shrink-0 items-center gap-2">
            {searchOpen && (
              <Input
                autoFocus
                placeholder="Search workouts"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && !search) setSearchOpen(false);
                }}
                className="h-10 w-28 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500 sm:w-52"
                data-testid="input-workout-library-search"
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => {
                if (searchOpen && search) setSearch("");
                else setSearchOpen((open) => !open);
              }}
              aria-label={searchOpen ? (search ? "Clear workout search" : "Close workout search") : "Search workouts"}
              className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-300 transition hover:border-white/40 hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,.10)]"
              data-testid="button-search-workouts"
            >
              {searchOpen && !search ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </Button>
            {onCreateWorkout && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onCreateWorkout}
                aria-label="Create a workout"
                title="Create a workout"
                className="h-10 w-10 shrink-0 rounded-full border-zinc-700 bg-zinc-900 text-zinc-100 transition hover:border-white/40 hover:text-white hover:shadow-[0_0_10px_rgba(255,255,255,.10)]"
                data-testid="button-create-workout-nav"
              >
                <Plus className="h-5 w-5" />
              </Button>
            )}
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search workouts or drills"
                aria-label="Search workouts or drills"
                className="h-9 border-zinc-700 bg-zinc-900 pl-9 text-xs text-white placeholder:text-zinc-500"
                data-testid="input-workout-library-search"
              />
            </label>
            {filterDialog}
          </div>
        ))}
      </header>}

      {sourceTabs && (
        <Tabs value={activeSource?.id ?? ""} onValueChange={setActiveSourceId} className="shrink-0">
          <TabsList className="grid h-auto w-full max-w-[560px] grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/30 p-1" data-testid="tabs-workout-library">
            {sourceTabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                aria-label={tab.ariaLabel}
                className="group h-9 gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-white/[0.03] hover:text-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none sm:gap-2 sm:px-4 sm:text-sm"
                data-testid={`tab-workout-source-${tab.id}`}
              >
                {tab.kind === "playr1"
                  ? <Playr1Logo className="h-4 w-[58px] object-contain" />
                  : <>
                      <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-data-[state=active]:text-white/80 sm:h-4 sm:w-4" />
                      <span className="transition-all group-data-[state=active]:drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">{tab.label}</span>
                    </>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {libraryMode ? (
        <div className="flex shrink-0 items-center justify-between gap-3">
          <p className="min-w-0 flex-1 text-xs text-muted-foreground" aria-live="polite">
            {isLoading ? "Loading workouts…" : `Showing ${filtered.length} of ${activeItems.length} ${activeItems.length === 1 ? "workout" : "workouts"}`}
            {activeFilterCount ? ` · ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}
            {sortOrder !== "workout-number" ? ` · ${SORT_OPTIONS.find((option) => option.value === sortOrder)?.label}` : ""}
          </p>
          {filterDialog}
        </div>
      ) : (
        <p className="shrink-0 text-xs text-muted-foreground" aria-live="polite">
          {isLoading ? "Loading workouts…" : `${filtered.length} ${filtered.length === 1 ? "workout" : "workouts"}`}
          {activeFilterCount ? ` · ${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}` : ""}
        </p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {isLoading ? (
          <div className={libraryMode ? "space-y-7" : "space-y-2"} aria-label="Loading workouts">
            {Array.from({ length: libraryMode ? 2 : groups?.length || 4 }, (_, index) => (
              <div key={index} className={libraryMode ? "space-y-3" : ""}>
                {libraryMode && <div className="h-6 w-36 animate-pulse rounded bg-white/[0.05]" />}
                <div className="flex snap-x gap-3 overflow-hidden">
                  {Array.from({ length: libraryMode ? 3 : 1 }, (_, cardIndex) => (
                    <div key={cardIndex} className={libraryMode ? "h-64 w-[190px] shrink-0 animate-pulse rounded-lg border border-white/10 bg-white/[0.04] sm:w-[220px]" : "h-12 w-full animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : groupsWithFilteredItems ? (
          <div className="space-y-2 pb-2">
            {groupsWithFilteredItems.map((group) => {
              const expanded = openGroup === group.label;
              const count = group.items.length;
              return (
                <section key={group.label} className="overflow-hidden rounded-xl border border-white/15 bg-black">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenGroup(expanded ? null : group.label)}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition ${expanded ? "bg-white/[0.05]" : "hover:bg-white/[0.03]"}`}
                    data-testid={`button-workout-week-${group.week ?? "unassigned"}`}
                  >
                    <span className="font-heading text-sm font-black uppercase tracking-wide text-white">{group.label}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[10px] tabular-nums text-white">{count} {count === 1 ? "workout" : "workouts"}</span>
                      <span aria-hidden="true" className={`text-orange-400 transition-transform ${expanded ? "rotate-90" : ""}`}>›</span>
                    </span>
                  </button>
                  {expanded && (
                    <div className="border-t border-white/10 px-3 pb-2 pt-3">
                      {group.items.length ? (
                        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
                          {group.items.map((workout, index) => (
                            <div key={`${group.label}-${workout.id}`} className="w-[190px] shrink-0 snap-start sm:w-[220px]">
                              <WorkoutCard workout={workout} position={index + 1} onStart={onStartWorkout} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-4 text-xs text-zinc-500">
                          {count ? "No workouts match the current filters." : "No workouts have been assigned to this week yet."}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        ) : libraryMode && workoutRows.length ? (
          <div className="space-y-7 pb-2">
            {workoutRows.map((row) => (
              <section key={row.key} aria-label={`${row.title} workouts`}>
                <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-black uppercase tracking-wide text-white">
                  {row.title}
                  <span className="font-mono text-[10px] font-bold tabular-nums text-white" aria-label={`${row.items.length} workouts`}>
                    {row.items.length}
                  </span>
                </h2>
                <div className="flex snap-x gap-3 overflow-x-auto pb-3">
                  {row.items.map((workout, index) => (
                    <div key={`${row.key}-${workout.id}`} className="w-[190px] shrink-0 snap-start sm:w-[220px]">
                              <WorkoutCard
                                workout={workout}
                                position={index + 1}
                                onStart={onStartWorkout}
                                onSave={activeSource?.kind === "playr1" ? onSaveWorkout : undefined}
                                isSaving={savingWorkoutId === workout.id}
                              />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : filtered.length ? (
          <div className="grid grid-cols-2 gap-2 pb-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {filtered.map((workout, index) => <WorkoutCard key={workout.id} workout={workout} position={index + 1} onStart={onStartWorkout} />)}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            {activeItems.length === 0 && activeSource?.emptyMessage
              ? activeSource.emptyMessage
              : activeItems.length === 0 && emptyCollectionMessage
                ? emptyCollectionMessage
                : "No workouts match your search or filters."}
          </div>
        )}
      </div>
    </section>
  );
}
