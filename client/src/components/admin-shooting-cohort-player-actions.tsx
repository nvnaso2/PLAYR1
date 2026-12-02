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
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ShootingCohortAdminApplication } from "@/lib/shooting-cohort-api";
import {
  buildAdminPlayerProgressRows,
  getLatestPlayerProgress,
  type AdminConfidenceHistoryRecord,
} from "@/lib/admin-cohort-progress-chart";
import { getShootingCohortYouTubeVideoId } from "@shared/shooting-cohort";

export function AdminShootingCohortProgressDialog({
  open,
  onOpenChange,
  player,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: ShootingCohortAdminApplication | null;
}) {
  const confidenceQuery = useQuery<AdminConfidenceHistoryRecord[]>({
    queryKey: ["/api/admin/shooting-confidence/history", player?.userId],
    queryFn: async () => {
      if (!player) return [];
      const response = await apiRequest("GET", `/api/admin/shooting-confidence/history/${encodeURIComponent(player.userId)}`);
      return response.json() as Promise<AdminConfidenceHistoryRecord[]>;
    },
    enabled: open && Boolean(player),
    staleTime: 0,
    refetchInterval: open ? 15000 : false,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
  });
  const confidenceRecords = confidenceQuery.data ?? [];
  const rows = useMemo(
    () => buildAdminPlayerProgressRows(player?.assessments ?? [], confidenceRecords),
    [player?.assessments, confidenceRecords],
  );
  const latest = useMemo(
    () => getLatestPlayerProgress(player?.assessments ?? [], confidenceRecords),
    [player?.assessments, confidenceRecords],
  );
  const refreshPlayerProgress = () => {
    void Promise.all([
      confidenceQuery.refetch(),
      queryClient.invalidateQueries({ queryKey: ["/api/admin/shooting-cohort"] }),
    ]);
  };
  const summaryMetrics = [
    { key: "catchAndShoot", label: "Catch & shoot", metric: latest.catchAndShoot, unit: "%" },
    { key: "onTheMove", label: "On the move", metric: latest.onTheMove, unit: "%" },
    { key: "freeThrows", label: "Free throws", metric: latest.freeThrows, unit: "%" },
    { key: "confidence", label: "Confidence test", metric: latest.confidence, unit: "/100" },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white sm:p-6">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player progress chart</DialogTitle>
              <DialogDescription className="mt-1 text-xs text-zinc-400">
                {player ? `Saved results for ${player.displayName || player.email || "this player"}.` : "Player progress history."}
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={refreshPlayerProgress}
              disabled={confidenceQuery.isFetching}
              aria-label="Refresh player progress"
              title="Refresh player progress"
              className="h-9 w-9 shrink-0 border-[#303030] bg-black text-zinc-300 hover:bg-[#151515] hover:text-white"
              data-testid="button-refresh-cohort-player-progress"
            >
              <RefreshCw className={`h-4 w-4 ${confidenceQuery.isFetching ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </DialogHeader>

        <section className="border border-[#252525] bg-black p-3 sm:p-4" aria-label="Latest saved progress">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-zinc-300">Latest saved results</h3>
            {!latest.shootingAssessment && <span className="text-[10px] text-zinc-500">No shooting check-ins</span>}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {summaryMetrics.map(({ key, label, metric, unit }) => {
              const confidenceUnavailable = key === "confidence" && confidenceQuery.isError;
              const confidenceLoading = key === "confidence" && confidenceQuery.isLoading;
              const value = metric.value == null
                ? confidenceUnavailable ? "Unavailable" : confidenceLoading ? "Loading…" : "—"
                : `${metric.value}${unit}`;
              const date = metric.createdAt
                ? new Date(metric.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                : key === "confidence"
                  ? confidenceUnavailable ? "History unavailable" : confidenceLoading ? "Loading history" : "Not taken"
                  : "Not recorded";
              return (
                <div key={key} className="min-w-0 border border-[#252525] bg-[#080808] px-2.5 py-2">
                  <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">{label}</p>
                  <p className={`mt-1 truncate font-heading text-xl leading-none ${metric.value == null ? "text-zinc-500" : "text-white"}`}>{value}</p>
                  <p className="mt-1 truncate text-[8px] text-zinc-500">{date}</p>
                </div>
              );
            })}
          </div>
        </section>

        {confidenceQuery.isError && (
          <div className="border border-[#303030] bg-[#0b0b0b] px-3 py-2 text-[10px] text-zinc-400" role="status">
            Confidence history is unavailable. Saved shooting results are still shown.
          </div>
        )}

        {rows.length === 0 ? (
          <div className="flex min-h-56 items-center justify-center border border-[#252525] bg-black px-5 text-center text-sm text-zinc-500">
            {confidenceQuery.isLoading
              ? "Loading this player’s confidence history…"
              : confidenceQuery.isError
                ? "No shooting check-ins are saved, and confidence history could not be loaded."
                : "No shooting or confidence progress has been recorded yet."}
          </div>
        ) : (
          <>
            <div className="h-[280px] w-full border border-[#252525] bg-black p-2 sm:h-[340px] sm:p-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 10, bottom: 4, left: -12 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 6" vertical={false} />
                  <XAxis
                    dataKey="fullDateLabel"
                    tickFormatter={(value) => String(value).split(",")[0]}
                    tick={{ fill: "#a1a1aa", fontSize: 10 }}
                    tickLine={false}
                    axisLine={{ stroke: "rgba(255,255,255,.18)" }}
                  />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => String(value)} tick={{ fill: "#a1a1aa", fontSize: 9 }} tickLine={false} axisLine={false} width={30} />
                  <Tooltip
                    formatter={(value, name) => [
                      value == null ? "—" : `${value}${String(name).toLowerCase().includes("confidence") ? "/100" : "%"}`,
                      name,
                    ]}
                    labelFormatter={(label) => `Recorded ${label}`}
                    contentStyle={{ backgroundColor: "#080808", borderColor: "#303030", borderRadius: 4, fontSize: 11 }}
                    labelStyle={{ color: "#f4f4f5" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 9, color: "#d4d4d8" }} />
                  <Line dataKey="catchAndShoot" name="Catch & shoot" type="monotone" stroke="#ffd84d" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  <Line dataKey="onTheMove" name="On the move" type="monotone" stroke="#ff5364" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  <Line dataKey="freeThrows" name="Free throws" type="monotone" stroke="#70f06a" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  <Line dataKey="confidence" name="Confidence test" type="monotone" stroke="#63c9f2" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-zinc-500">Shooting lines are percentages; confidence is scored out of 100.</p>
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
