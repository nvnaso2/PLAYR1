import { useId, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Check,
  Medal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import type { TeamAward } from "@shared/schema";
import {
  DEFAULT_TROPHY_RECORD_KEYS,
  TROPHY_RECORD_CATALOG,
  type TrophyRecordFinish,
  type TrophyRecordScope,
} from "@shared/trophy-room-records";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

type AutomaticRecord = {
  key: string;
  title: string;
  scope: TrophyRecordScope;
  value: number | null;
  unit: string;
  detail: string;
  achievedAt: string | null;
  finish: TrophyFinish;
};

type AutomaticRecordGroups = {
  records: AutomaticRecord[];
};

type TrophyFinish = TrophyRecordFinish;

const TROPHY_FINISHES: Record<TrophyFinish, {
  label: string;
  dark: string;
  glow: string;
  stops: [string, string, string];
}> = {
  gold: { label: "Gold", dark: "#241b08", glow: "rgba(245, 190, 65, 0.19)", stops: ["#fff1a8", "#e6a72e", "#8d5112"] },
  silver: { label: "Silver", dark: "#1b2025", glow: "rgba(203, 213, 225, 0.16)", stops: ["#ffffff", "#aab7c5", "#586474"] },
  bronze: { label: "Bronze", dark: "#24150f", glow: "rgba(199, 112, 65, 0.18)", stops: ["#ffd0a3", "#b96537", "#67341f"] },
  orange: { label: "PLAYR1 Orange", dark: "#25130c", glow: "rgba(249, 115, 22, 0.2)", stops: ["#ffe2bd", "#f97316", "#8e2d0b"] },
  ice: { label: "Ice Blue", dark: "#101d27", glow: "rgba(125, 211, 252, 0.18)", stops: ["#e2f7ff", "#63bce9", "#275879"] },
};

const AWARD_TYPES = [
  { value: "team", label: "Team honor" },
  { value: "academic", label: "Academic" },
  { value: "championship", label: "Championship" },
  { value: "personal", label: "Personal" },
];

type AwardForm = {
  awardName: string;
  teamName: string;
  awardType: string;
  season: string;
  description: string;
  awardedAt: string;
  icon: string;
};

const emptyAwardForm = (): AwardForm => ({
  awardName: "",
  teamName: "",
  awardType: "team",
  season: "",
  description: "",
  awardedAt: new Date().toISOString().slice(0, 10),
  icon: "gold",
});

function formatValue(value: unknown): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : String(Number(number.toFixed(2)));
}

function formatDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function TrophyIllustration({ finish, className = "" }: { finish: string | null | undefined; className?: string }) {
  const generatedId = useId().replace(/:/g, "");
  const palette = TROPHY_FINISHES[(finish as TrophyFinish) in TROPHY_FINISHES ? finish as TrophyFinish : "gold"];
  const gradientId = `trophy-metal-${generatedId}`;
  const highlightId = `trophy-highlight-${generatedId}`;

  return (
    <svg viewBox="0 0 132 150" role="img" aria-label={`${palette.label} trophy`} className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.stops[0]} />
          <stop offset="0.48" stopColor={palette.stops[1]} />
          <stop offset="1" stopColor={palette.stops[2]} />
        </linearGradient>
        <linearGradient id={highlightId} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.74" />
          <stop offset="0.48" stopColor="white" stopOpacity="0.05" />
          <stop offset="1" stopColor="black" stopOpacity="0.34" />
        </linearGradient>
      </defs>
      <path d="M37 18h58v25c0 25-11 42-29 48-18-6-29-23-29-48V18Z" fill={`url(#${gradientId})`} stroke="white" strokeOpacity=".48" strokeWidth="1.5" />
      <path d="M37 27H17v13c0 18 11 29 29 31m49-44h20v13c0 18-11 29-29 31" fill="none" stroke={`url(#${gradientId})`} strokeWidth="9" strokeLinecap="round" />
      <path d="M37 18h58v25c0 25-11 42-29 48-18-6-29-23-29-48V18Z" fill={`url(#${highlightId})`} opacity=".62" />
      <path d="M66 31v42m-14-21h28" stroke="white" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="66" cy="52" r="4" fill="white" fillOpacity=".82" />
      <path d="M57 91v17H43v11h46v-11H75V91" fill={`url(#${gradientId})`} stroke="white" strokeOpacity=".34" strokeWidth="1.2" />
      <path d="M35 119h62v10H35z" fill={`url(#${gradientId})`} stroke="white" strokeOpacity=".45" strokeWidth="1.4" />
      <path d="m24 18 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm79 17 2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="white" fillOpacity=".8" />
    </svg>
  );
}

function RecordRow({
  title,
  value,
  unit,
  detail,
  achievedAt,
  kind,
  finish,
}: {
  title: string;
  value: number | null;
  unit: string;
  detail: string;
  achievedAt: string | null;
  kind: "game" | "season";
  finish: TrophyFinish;
}) {
  const date = formatDate(achievedAt);
  const palette = TROPHY_FINISHES[finish] || TROPHY_FINISHES.gold;
  const displayValue = value === null ? "—" : unit === "%" ? Number(value).toFixed(1) : formatValue(value);
  return (
    <article className="flex items-center gap-3 border-b border-white/[0.08] py-3 last:border-b-0" data-testid={`automatic-record-${kind}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-[inset_0_1px_0_rgba(255,255,255,.38)]"
        style={{
          borderColor: `${palette.stops[1]}99`,
          background: `radial-gradient(circle at 34% 25%, ${palette.stops[0]}, ${palette.stops[1]} 58%, ${palette.stops[2]})`,
          boxShadow: `0 0 14px ${palette.glow}, inset 0 1px 0 rgba(255,255,255,.38)`,
          color: palette.dark,
        }}
      >
        <Medal className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-zinc-100">{title}</p>
        <p className="mt-1 truncate text-[10px] text-zinc-500">{[detail, date].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-display text-lg font-black tabular-nums" style={{ color: palette.stops[1] }}>
          {displayValue}{value !== null && <span className="ml-0.5 text-[9px] font-bold" style={{ color: palette.stops[1] }}>{unit === "%" ? "%" : ` ${unit}`}</span>}
        </p>
      </div>
    </article>
  );
}

export default function TrophyRoomPage() {
  const { toast } = useToast();
  const [awardDialogOpen, setAwardDialogOpen] = useState(false);
  const [recordDialogOpen, setRecordDialogOpen] = useState(false);
  const [draftRecordKeys, setDraftRecordKeys] = useState<string[]>([]);
  const [recordSearch, setRecordSearch] = useState("");
  const [editingAward, setEditingAward] = useState<TeamAward | null>(null);
  const [awardForm, setAwardForm] = useState<AwardForm>(emptyAwardForm);

  const { data: awards = [], isLoading: awardsLoading, isError: awardsError } = useQuery<TeamAward[]>({
    queryKey: ["/api/team-awards"],
  });
  const { data: automaticRecords, isLoading: automaticRecordsLoading, isError: automaticRecordsError } = useQuery<AutomaticRecordGroups>({
    queryKey: ["/api/trophy-room/automatic-records"],
  });
  const { data: recordSelection, isLoading: recordSelectionLoading } = useQuery<{ selectedRecordKeys: string[] }>({
    queryKey: ["/api/trophy-room/record-selection"],
  });

  const selectedRecordKeys = recordSelection?.selectedRecordKeys ?? [...DEFAULT_TROPHY_RECORD_KEYS];
  const recordByKey = new Map((automaticRecords?.records ?? []).map((record) => [record.key, record]));
  const selectedRecords = selectedRecordKeys.flatMap((key) => {
    const record = recordByKey.get(key);
    return record ? [record] : [];
  });

  const saveAwardMutation = useMutation({
    mutationFn: async (form: AwardForm) => {
      const payload = {
        awardName: form.awardName.trim(),
        teamName: form.teamName.trim(),
        awardType: form.awardType,
        season: form.season.trim() || null,
        description: form.description.trim() || null,
        awardedAt: form.awardedAt ? new Date(`${form.awardedAt}T12:00:00.000Z`).toISOString() : null,
        icon: form.icon,
      };
      return editingAward
        ? apiRequest("PUT", `/api/team-awards/${editingAward.id}`, payload)
        : apiRequest("POST", "/api/team-awards", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team-awards"] });
      setAwardDialogOpen(false);
      setEditingAward(null);
      setAwardForm(emptyAwardForm());
      toast({ title: editingAward ? "Award updated" : "Award added", description: "Your trophy is saved in the Trophy Room." });
    },
    onError: () => toast({ title: "Couldn't save award", variant: "destructive" }),
  });

  const deleteAwardMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/team-awards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team-awards"] });
      toast({ title: "Award removed" });
    },
    onError: () => toast({ title: "Couldn't remove award", variant: "destructive" }),
  });

  const saveRecordSelectionMutation = useMutation({
    mutationFn: async (selectedKeys: string[]) => {
      const response = await apiRequest("PUT", "/api/trophy-room/record-selection", { selectedRecordKeys: selectedKeys });
      return response.json() as Promise<{ selectedRecordKeys: string[] }>;
    },
    onSuccess: (savedSelection) => {
      queryClient.setQueryData(["/api/trophy-room/record-selection"], savedSelection);
      setRecordDialogOpen(false);
      toast({ title: "Records updated", description: "Your selected records are saved." });
    },
    onError: () => toast({ title: "Couldn't save records", variant: "destructive" }),
  });

  const openRecordManager = () => {
    setDraftRecordKeys([...selectedRecordKeys]);
    setRecordSearch("");
    setRecordDialogOpen(true);
  };

  const toggleDraftRecord = (key: string) => {
    setDraftRecordKeys((current) => current.includes(key)
      ? current.filter((selectedKey) => selectedKey !== key)
      : [...current, key]);
  };

  const openNewAward = () => {
    setEditingAward(null);
    setAwardForm(emptyAwardForm());
    setAwardDialogOpen(true);
  };

  const openEditAward = (award: TeamAward) => {
    setEditingAward(award);
    setAwardForm({
      awardName: award.awardName,
      teamName: award.teamName || "",
      awardType: award.awardType || "team",
      season: award.season || "",
      description: award.description || "",
      awardedAt: award.awardedAt ? new Date(award.awardedAt).toISOString().slice(0, 10) : "",
      icon: award.icon || "gold",
    });
    setAwardDialogOpen(true);
  };

  const renderRecordOptions = (scope: TrophyRecordScope) => {
    const search = recordSearch.trim().toLowerCase();
    const options = TROPHY_RECORD_CATALOG.filter((record) =>
      record.scope === scope && (!search || record.title.toLowerCase().includes(search)),
    );

    if (options.length === 0) {
      return <p className="py-8 text-center text-sm text-zinc-500">No matching records.</p>;
    }

    return (
      <div className="max-h-[55dvh] divide-y divide-white/[0.08] overflow-y-auto overscroll-contain pr-1">
        {options.map((record) => {
          const selected = draftRecordKeys.includes(record.key);
          return (
            <button
              key={record.key}
              type="button"
              onClick={() => toggleDraftRecord(record.key)}
              className="flex w-full items-center justify-between gap-4 py-3 text-left transition hover:bg-white/[0.035]"
              aria-pressed={selected}
              data-testid={`toggle-trophy-record-${record.key.replace(/[^a-z0-9]+/gi, "-")}`}
            >
              <span className="min-w-0 text-sm font-medium text-zinc-200">{record.title}</span>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${selected ? "border-white/25 bg-white/[0.08] text-white" : "border-white/10 bg-transparent text-zinc-500"}`}>
                {selected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <main className="mx-auto min-h-full max-w-5xl space-y-4 px-4 pb-3 pt-4 text-zinc-100 sm:px-6 sm:pt-6" data-testid="page-trophy-room">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl" data-testid="text-trophy-room-title">Trophy Room</h1>
        <Button asChild type="button" size="icon" variant="ghost" className="h-9 w-9 rounded-full border border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/[0.1] hover:text-white" aria-label="Close Trophy Room" title="Close">
          <Link href="/profile-hub"><X className="h-4 w-4" /></Link>
        </Button>
      </header>

      <Tabs defaultValue="awards" className="space-y-3">
        <TabsList className="h-auto w-full justify-start gap-2 rounded-none border-b border-white/10 bg-transparent p-0 text-zinc-500">
          <TabsTrigger value="awards" className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 shadow-none data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none" data-testid="tab-trophy-awards">
            Awards
          </TabsTrigger>
          <TabsTrigger value="records" className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 shadow-none data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none" data-testid="tab-trophy-records">
            Records
          </TabsTrigger>
        </TabsList>

        <TabsContent value="awards" className="mt-0 focus-visible:outline-none">
          <section aria-labelledby="trophy-awards-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="trophy-awards-heading" className="text-lg font-black">Awards</h2>
                <p className="mt-0.5 text-[10px] text-zinc-500">{awards.length} {awards.length === 1 ? "award" : "awards"}</p>
              </div>
              <Button
                type="button"
                onClick={openNewAward}
                className="h-9 rounded-full border border-white/15 bg-white/[0.055] px-4 text-xs font-bold text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.1]"
                data-testid="button-create-trophy-award"
              >
                <Plus className="mr-1.5 h-4 w-4 text-orange-500" /> Add Award
              </Button>
            </div>
            {awardsLoading ? (
              <div className="max-h-[calc(100dvh-22rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain pr-1">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-20 rounded-none bg-white/[0.03]" />)}
              </div>
            ) : awardsError ? (
              <p className="py-4 text-sm text-red-200">Awards couldn’t load. Refresh to try again.</p>
            ) : awards.length > 0 ? (
              <div className="max-h-[calc(100dvh-22rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain pr-1">
                {awards.map((award) => {
                  const finish = (award.icon || "gold") as TrophyFinish;
                  const palette = TROPHY_FINISHES[finish] || TROPHY_FINISHES.gold;
                  const date = formatDate(award.awardedAt);
                  const awardType = AWARD_TYPES.find((item) => item.value === award.awardType)?.label || award.awardType || "Award";
                  const awardMeta = [award.teamName || "Personal honor", award.season, date].filter(Boolean).join(" · ");
                  return (
                    <article key={award.id} className="flex items-center gap-3 py-3 sm:gap-4 sm:py-4" data-testid={`trophy-award-${award.id}`}>
                      <div className="flex h-14 w-12 shrink-0 items-center justify-center">
                        <TrophyIllustration finish={finish} className="h-14 w-12 drop-shadow-[0_3px_8px_rgba(0,0,0,0.4)]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Badge variant="outline" className="border-white/15 bg-white/[0.04] text-[8px] uppercase tracking-wider text-zinc-300">{awardType}</Badge>
                          <span className="text-[8px] font-bold uppercase tracking-wider" style={{ color: palette.stops[0] }}>{palette.label}</span>
                        </div>
                        <h3 className="mt-1 truncate text-sm font-bold text-white">{award.awardName}</h3>
                        <p className="mt-0.5 truncate text-[10px] text-zinc-500">{awardMeta}</p>
                        {award.description && <p className="mt-1 line-clamp-1 text-[10px] text-zinc-600">{award.description}</p>}
                      </div>
                      <div className="flex shrink-0 items-center">
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-zinc-500 hover:text-white" onClick={() => openEditAward(award)} aria-label={`Edit ${award.awardName}`} data-testid={`button-edit-trophy-${award.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-zinc-500 hover:text-red-300"
                          onClick={() => {
                            if (window.confirm(`Remove “${award.awardName}” from your Trophy Room?`)) deleteAwardMutation.mutate(award.id);
                          }}
                          aria-label={`Delete ${award.awardName}`}
                          data-testid={`button-delete-trophy-${award.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/10 py-5">
                <div className="flex items-center gap-3">
                  <Trophy className="h-5 w-5 text-orange-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">Your awards will appear here.</p>
                    <p className="mt-0.5 text-xs text-zinc-500">Add honors like Team MVP, Academic Award, or a championship.</p>
                  </div>
                </div>
                <Button type="button" onClick={openNewAward} className="h-9 rounded-full border border-white/15 bg-white/[0.055] px-4 text-xs font-bold text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.1]" data-testid="button-add-first-award">
                  <Plus className="mr-1.5 h-4 w-4 text-orange-500" />Add an award
                </Button>
              </div>
            )}
          </section>
        </TabsContent>

        <TabsContent value="records" className="mt-0 focus-visible:outline-none">
          <section aria-labelledby="trophy-records-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="trophy-records-heading" className="text-lg font-black">Game &amp; Season Bests</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-semibold text-zinc-500">{selectedRecordKeys.length} selected</span>
                <Button
                  type="button"
                  disabled={recordSelectionLoading}
                  onClick={openRecordManager}
                  className="h-9 rounded-full border border-white/15 bg-white/[0.055] px-4 text-xs font-bold text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.1] disabled:opacity-50"
                  data-testid="button-add-trophy-records"
                >
                  <Plus className="mr-1.5 h-4 w-4 text-orange-500" /> Add Records
                </Button>
              </div>
            </div>
            {automaticRecordsLoading ? (
              <div className="max-h-[calc(100dvh-22rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain pr-1">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-16 rounded-none bg-white/[0.03]" />)}
              </div>
            ) : automaticRecordsError ? (
              <p className="py-4 text-sm text-red-200">Game and season records couldn’t load. Refresh to try again.</p>
            ) : selectedRecords.length > 0 ? (
              <div className="max-h-[calc(100dvh-22rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain pr-1">
                {selectedRecords.map((record) => (
                  <RecordRow
                    key={record.key}
                    title={record.title}
                    value={record.value}
                    unit={record.unit}
                    detail={record.detail}
                    achievedAt={record.achievedAt}
                    finish={record.finish}
                    kind={record.scope}
                  />
                ))}
              </div>
            ) : (
              <p className="border-y border-white/10 py-5 text-sm text-zinc-500">No records selected. Use Add Records to choose what appears here.</p>
            )}
          </section>
        </TabsContent>
      </Tabs>

      <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-black/75 p-4 text-zinc-100 shadow-[0_28px_100px_rgba(0,0,0,.72)] backdrop-blur-2xl sm:p-6">
          <DialogHeader>
            <DialogTitle>Choose Your Records</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Add or remove the records shown in your Trophy Room.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={recordSearch}
              onChange={(event) => setRecordSearch(event.target.value)}
              placeholder="Search every record"
              aria-label="Search records"
              className="border-white/10 bg-white/[0.04] pl-9 text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0"
              data-testid="input-search-trophy-records"
            />
          </div>
          <Tabs defaultValue="game" className="min-h-0">
            <TabsList className="h-auto w-full justify-start gap-2 rounded-none border-b border-white/10 bg-transparent p-0">
              <TabsTrigger value="game" className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-500 shadow-none data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none">
                Game
              </TabsTrigger>
              <TabsTrigger value="season" className="rounded-none border-b-2 border-transparent bg-transparent px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-500 shadow-none data-[state=active]:border-orange-500 data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none">
                Season
              </TabsTrigger>
            </TabsList>
            <TabsContent value="game" className="mt-0 focus-visible:outline-none">
              {renderRecordOptions("game")}
            </TabsContent>
            <TabsContent value="season" className="mt-0 focus-visible:outline-none">
              {renderRecordOptions("season")}
            </TabsContent>
          </Tabs>
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="text-xs text-zinc-500">{draftRecordKeys.length} selected</span>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="rounded-full text-zinc-400 hover:bg-white/[0.06] hover:text-white" onClick={() => setRecordDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={saveRecordSelectionMutation.isPending}
                onClick={() => saveRecordSelectionMutation.mutate(draftRecordKeys)}
                className="rounded-full border border-white/15 bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)] hover:bg-white/[0.14]"
                data-testid="button-save-trophy-record-selection"
              >
                {saveRecordSelectionMutation.isPending ? "Saving..." : "Save Records"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={awardDialogOpen} onOpenChange={(open) => {
        setAwardDialogOpen(open);
        if (!open) {
          setEditingAward(null);
          setAwardForm(emptyAwardForm());
        }
      }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-black/75 p-4 text-zinc-100 shadow-[0_28px_100px_rgba(0,0,0,.72)] backdrop-blur-2xl sm:p-6">
          <DialogHeader>
            <DialogTitle>{editingAward ? "Edit Award" : "Create an Award"}</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Add an honor and choose the finish for its Trophy Room display.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (awardForm.awardName.trim().length < 2) {
              toast({ title: "Add an award name", variant: "destructive" });
              return;
            }
            saveAwardMutation.mutate(awardForm);
          }}>
            <div className="space-y-1.5">
              <Label htmlFor="trophy-award-name">Award name</Label>
              <Input id="trophy-award-name" value={awardForm.awardName} onChange={(event) => setAwardForm((form) => ({ ...form, awardName: event.target.value }))} placeholder="Team MVP, Academic Award, Championship..." maxLength={120} required className="border-white/10 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0" data-testid="input-trophy-award-name" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="trophy-award-type">Award type</Label>
                <select id="trophy-award-type" value={awardForm.awardType} onChange={(event) => setAwardForm((form) => ({ ...form, awardType: event.target.value }))} className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-zinc-100 outline-none transition focus-visible:border-white/25 focus-visible:ring-2 focus-visible:ring-white/25" data-testid="select-trophy-award-type">
                  {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trophy-award-issuer">Awarded by (optional)</Label>
                <Input id="trophy-award-issuer" value={awardForm.teamName} onChange={(event) => setAwardForm((form) => ({ ...form, teamName: event.target.value }))} placeholder="Team, school, or organization" maxLength={100} className="border-white/10 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0" data-testid="input-trophy-award-issuer" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="trophy-award-season">Season (optional)</Label>
                <Input id="trophy-award-season" value={awardForm.season} onChange={(event) => setAwardForm((form) => ({ ...form, season: event.target.value }))} placeholder="2025–26" maxLength={40} className="border-white/10 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0" data-testid="input-trophy-award-season" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trophy-award-date">Date (optional)</Label>
                <Input id="trophy-award-date" type="date" value={awardForm.awardedAt} onChange={(event) => setAwardForm((form) => ({ ...form, awardedAt: event.target.value }))} className="border-white/10 bg-white/[0.04] text-zinc-100 [color-scheme:dark] focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0" data-testid="input-trophy-award-date" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Trophy finish</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.entries(TROPHY_FINISHES) as [TrophyFinish, typeof TROPHY_FINISHES[TrophyFinish]][]).map(([finish, palette]) => (
                  <button
                    type="button"
                    key={finish}
                    onClick={() => setAwardForm((form) => ({ ...form, icon: finish }))}
                    className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ${awardForm.icon === finish ? "bg-white/[0.08] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]" : "border-white/10 bg-white/[0.02] text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"}`}
                    style={awardForm.icon === finish ? { borderColor: `${palette.stops[1]}99`, boxShadow: `0 0 14px ${palette.glow}, inset 0 1px 0 rgba(255,255,255,.08)` } : undefined}
                    aria-pressed={awardForm.icon === finish}
                    data-testid={`button-trophy-finish-${finish}`}
                  >
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: palette.stops[1] }} />
                    {palette.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,.05)] backdrop-blur-xl">
                <TrophyIllustration finish={awardForm.icon} className="h-16 w-14" />
                <p className="text-[10px] leading-relaxed text-zinc-500">
                  {Object.prototype.hasOwnProperty.call(TROPHY_FINISHES, awardForm.icon)
                    ? "This metallic finish styles your award card. You can edit it any time."
                    : "Your existing award icon value will be kept unless you choose a new finish."}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trophy-award-description">What made it special? (optional)</Label>
              <Textarea id="trophy-award-description" value={awardForm.description} onChange={(event) => setAwardForm((form) => ({ ...form, description: event.target.value }))} placeholder="Add a short note about the moment." maxLength={500} rows={3} className="border-white/10 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-white/25 focus-visible:ring-offset-0" data-testid="input-trophy-award-description" />
            </div>
            <Button type="submit" disabled={saveAwardMutation.isPending} className="w-full rounded-full border border-white/15 bg-white/[0.07] font-bold text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.12]" data-testid="button-save-trophy-award">
              {saveAwardMutation.isPending ? "Saving..." : editingAward ? "Save Changes" : "Add to Trophy Room"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

    </main>
  );
}