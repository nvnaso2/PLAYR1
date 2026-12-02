import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Film, LockKeyhole, RefreshCw } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { ShootingCohortAdminApplication } from "@/lib/shooting-cohort-api";
import { getShootingCohortYouTubeVideoId } from "@shared/shooting-cohort";

type ConfidenceHistoryRecord = {
  id: string;
  kind: "full_test";
  typeCode: string;
  overallScore: number;
  pillarScores: [number, number, number, number, number];
  createdAt: string;
};

type PlayerProgressRow = {
  date: string;
  dateLabel: string;
  catchAndShoot: number | null;
  onTheMove: number | null;
  freeThrows: number | null;
  confidence: number | null;
};

function metricPercent(metric?: { made: number; attempts: number } | null) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function LatestShootingCheckIn({
  player,
  confidenceRecords,
  confidenceLoading,
  confidenceError,
}: {
  player: ShootingCohortAdminApplication;
  confidenceRecords: ConfidenceHistoryRecord[];
  confidenceLoading: boolean;
  confidenceError: boolean;
}) {
  const current = player.assessments
    .filter((assessment) => assessment.cohortMetrics)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .at(-1);
  const latestConfidence = [...confidenceRecords]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .at(-1);
  const entries = [
    { label: "Catch & shoot 3s", value: metricPercent(current?.cohortMetrics?.catchAndShoot), suffix: "%" },
    { label: "On-the-move 3s", value: metricPercent(current?.cohortMetrics?.onTheMove), suffix: "%" },
    { label: "Free throws", value: metricPercent(current?.cohortMetrics?.freeThrows), suffix: "%" },
  ];

  return (
    <section className="border border-[#303030] bg-[#0d0d0d] px-3 py-3" aria-label="Latest shooting check-in">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-mono text-[8px] font-bold uppercase tracking-[.15em] text-zinc-400">Latest shooting check-in</h3>
        <span className="text-[9px] text-zinc-500">
          {current ? new Date(current.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "No check-ins"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {entries.map((entry, index) => (
          <div key={entry.label} className="min-w-0 border-l-2 border-[#444] pl-2" style={{ borderLeftColor: ["#ffd84d", "#ff5364", "#70f06a"][index] }}>
            <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">{entry.label}</p>
            <p className="mt-1 font-heading text-xl leading-none text-white">{entry.value == null ? "—" : `${entry.value}${entry.suffix}`}</p>
          </div>
        ))}
        <div className="min-w-0 border-l-2 border-sky-400 pl-2">
          <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">Confidence test</p>
          <p className="mt-1 font-heading text-xl leading-none text-white">
            {latestConfidence ? `${latestConfidence.overallScore}/100` : confidenceLoading ? "…" : "—"}
          </p>
          <p className="mt-1 text-[8px] text-zinc-500">
            {latestConfidence
              ? new Date(latestConfidence.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
              : confidenceLoading ? "Loading" : confidenceError ? "History unavailable" : "Not taken"}
          </p>
        </div>
      </div>
    </section>
  );
}

function buildPlayerProgressRows(
  assessments: ShootingCohortAdminApplication["assessments"],
  confidenceRecords: ConfidenceHistoryRecord[],
): PlayerProgressRow[] {
  const rows = new Map<string, PlayerProgressRow>();
  const getRow = (createdAt: string) => {
    const date = new Date(createdAt);
    const key = date.toISOString().slice(0, 10);
    let row = rows.get(key);
    if (!row) {
      row = {
        date: key,
        dateLabel: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        catchAndShoot: null,
        onTheMove: null,
        freeThrows: null,
        confidence: null,
      };
      rows.set(key, row);
    }
    return row;
  };

  for (const assessment of assessments) {
    if (!assessment.cohortMetrics) continue;
    const row = getRow(assessment.createdAt);
    row.catchAndShoot = metricPercent(assessment.cohortMetrics.catchAndShoot);
    row.onTheMove = metricPercent(assessment.cohortMetrics.onTheMove);
    row.freeThrows = metricPercent(assessment.cohortMetrics.freeThrows);
  }
  for (const record of confidenceRecords) {
    getRow(record.createdAt).confidence = record.overallScore;
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function AdminShootingCohortProgressDialog({
  open,
  onOpenChange,
  player,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: ShootingCohortAdminApplication | null;
}) {
  const confidenceQuery = useQuery<ConfidenceHistoryRecord[]>({
    queryKey: ["/api/admin/shooting-confidence/history", player?.userId],
    queryFn: async () => {
      if (!player) return [];
      const response = await apiRequest("GET", `/api/admin/shooting-confidence/history/${encodeURIComponent(player.userId)}`);
      return response.json() as Promise<ConfidenceHistoryRecord[]>;
    },
    enabled: open && Boolean(player),
    staleTime: 0,
  });
  const rows = useMemo(
    () => player ? buildPlayerProgressRows(player.assessments, confidenceQuery.data ?? []) : [],
    [player, confidenceQuery.data],
  );
  const latest = rows[rows.length - 1];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto border-white/10 bg-[#10100f] p-4 text-white sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player progress chart</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">
            {player ? `Shooting and confidence history for ${player.displayName || player.email || "this player"}.` : "Player progress history."}
          </DialogDescription>
        </DialogHeader>
        {player && (
          <LatestShootingCheckIn
            player={player}
            confidenceRecords={confidenceQuery.data ?? []}
            confidenceLoading={confidenceQuery.isLoading}
            confidenceError={confidenceQuery.isError}
          />
        )}
        {confidenceQuery.isLoading ? (
          <div className="flex h-64 items-center justify-center text-xs text-zinc-500">Loading this player’s progress…</div>
        ) : confidenceQuery.isError ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-rose-200">This player’s confidence history could not load.</p>
            <Button type="button" variant="outline" onClick={() => void confidenceQuery.refetch()} className="border-white/10 text-zinc-200">
              <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/10 text-center text-sm text-zinc-500">
            No shooting or confidence progress has been recorded yet.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { key: "catchAndShoot", label: "Catch & shoot", color: "#ffd84d" },
                { key: "onTheMove", label: "On the move", color: "#ff5364" },
                { key: "freeThrows", label: "Free throws", color: "#70f06a" },
                { key: "confidence", label: "Confidence", color: "#63c9f2" },
              ].map((metric) => {
                const value = latest?.[metric.key as keyof PlayerProgressRow];
                return (
                  <div key={metric.key} className="min-w-0 border-l-2 bg-white/[0.025] px-3 py-2" style={{ borderColor: metric.color }}>
                    <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-zinc-500">{metric.label}</p>
                    <p className="mt-1 font-heading text-2xl leading-none text-white">{typeof value === "number" ? `${value}${metric.key === "confidence" ? "" : "%"}` : "—"}</p>
                  </div>
                );
              })}
            </div>
            <div className="h-[280px] w-full rounded-xl border border-white/[0.08] bg-black/20 p-2 sm:h-[340px] sm:p-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 10, bottom: 4, left: -12 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="dateLabel" tick={{ fill: "#9a9892", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,.14)" }} />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "#77756f", fontSize: 9 }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip
                    formatter={(value, name) => [`${value ?? "—"}%`, name]}
                    labelFormatter={(label) => `Recorded ${label}`}
                    contentStyle={{ backgroundColor: "#10100f", borderColor: "rgba(255,255,255,.12)", borderRadius: 10, fontSize: 11 }}
                    labelStyle={{ color: "#d4d0c9" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 9, color: "#a5a29a" }} />
                  <Line dataKey="catchAndShoot" name="Catch & shoot" type="monotone" stroke="#ffd84d" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                  <Line dataKey="onTheMove" name="On the move" type="monotone" stroke="#ff5364" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                  <Line dataKey="freeThrows" name="Free throws" type="monotone" stroke="#70f06a" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                  <Line dataKey="confidence" name="Confidence test" type="monotone" stroke="#63c9f2" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-2 border-t border-white/[0.08] pt-3 text-[10px] text-zinc-500">
              Confidence points use this player’s saved full-test scores and completion dates.
              <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-orange-300" />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminShootingCohortSendClipDialog({
  open,
  onOpenChange,
  player,
  playerName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: ShootingCohortAdminApplication | null;
  playerName: string;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [note, setNote] = useState("");
  const youtubeId = getShootingCohortYouTubeVideoId(videoUrl.trim());
  const sendClip = useMutation({
    mutationFn: async () => {
      if (!player || !youtubeId) throw new Error("Paste a valid YouTube video link.");
      const response = await apiRequest("POST", `/api/admin/shooting-cohort/applications/${encodeURIComponent(player.id)}/coach-clips`, {
        title: title.trim() || "Film review clip",
        videoUrl: videoUrl.trim(),
        coachNote: note.trim(),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Film review clip sent", description: `Only ${playerName} will see this clip in their cohort videos.` });
      setTitle("");
      setVideoUrl("");
      setNote("");
      onOpenChange(false);
    },
    onError: (error: Error) => toast({ title: "Could not send clip", description: error.message, variant: "destructive" }),
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !sendClip.isPending) {
      setTitle("");
      setVideoUrl("");
      setNote("");
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto border-white/10 bg-[#10100f] text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-2xl uppercase tracking-wide"><Film className="h-5 w-5 text-orange-300" />Send film review clip</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">Send a private YouTube link directly to {playerName}.</DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-2.5 border-l-2 border-orange-400 bg-orange-400/[0.05] px-3 py-3">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" />
          <p className="text-[11px] leading-5 text-zinc-300">
            This clip is sent only to <strong className="text-white">{playerName}</strong>. YouTube still controls access to the video; keep its private or unlisted permissions set as intended.
          </p>
        </div>
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">YouTube private or unlisted link</span>
            <Input value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} type="url" maxLength={2048} placeholder="https://youtu.be/..." className="border-white/10 bg-black/40 text-sm text-white" />
            {videoUrl.trim() && !youtubeId && <span className="block text-[10px] text-rose-300">Paste a valid YouTube video link.</span>}
          </label>
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Clip title <span className="font-normal normal-case text-zinc-600">optional</span></span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Film review clip" className="border-white/10 bg-black/40 text-sm text-white" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Coach note <span className="font-normal normal-case text-zinc-600">optional</span></span>
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={4000} rows={3} placeholder="What should the player focus on?" className="resize-y border-white/10 bg-black/40 text-sm text-white" />
          </label>
        </div>
        <Button type="button" onClick={() => sendClip.mutate()} disabled={!youtubeId || sendClip.isPending} className="h-11 bg-orange-500 font-bold text-black hover:bg-orange-400">
          {sendClip.isPending ? "Sending…" : `Send to ${playerName}`} <ArrowUpRight className="ml-2 h-4 w-4" />
        </Button>
      </DialogContent>
    </Dialog>
  );
}
