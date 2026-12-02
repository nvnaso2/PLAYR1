import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
  type AdminPlayerProgressRow,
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
  const rows = useMemo(
    () => buildAdminPlayerProgressRows(player?.assessments ?? [], player?.userId ?? ""),
    [player?.assessments, player?.userId],
  );
  const latest = rows.at(-1) ?? null;
  const refreshPlayerProgress = () =>
    void queryClient.invalidateQueries({ queryKey: ["/api/admin/shooting-cohort"] });
  const latestDate = latest
    ? new Date(latest.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "Not recorded";
  const summaryMetrics = [
    { key: "catchAndShoot", label: "Catch & shoot", value: latest?.catchAndShoot ?? null, unit: "%", color: "#ffd84d" },
    { key: "onTheMove", label: "On the move", value: latest?.onTheMove ?? null, unit: "%", color: "#ff5364" },
    { key: "freeThrows", label: "Free throws", value: latest?.freeThrows ?? null, unit: "%", color: "#70f06a" },
    { key: "confidence", label: "Confidence", value: latest?.confidenceScore ?? null, unit: "/10", color: "#63c9f2" },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto border border-[#303030] bg-[#080808] p-4 text-white sm:p-6">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="font-heading text-2xl uppercase tracking-wide">Player progress chart</DialogTitle>
              <DialogDescription className="mt-1 text-xs text-zinc-400">
                {player ? `Saved cohort results for ${player.displayName || player.email || "this player"}, by week.` : "Player progress history."}
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={refreshPlayerProgress}
              aria-label="Refresh player progress"
              title="Refresh player progress"
              className="h-9 w-9 shrink-0 border-[#303030] bg-black text-zinc-300 hover:bg-[#151515] hover:text-white"
              data-testid="button-refresh-cohort-player-progress"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <section className="border border-[#252525] bg-black p-3 sm:p-4" aria-label="Latest saved progress">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-zinc-300">Latest saved results</h3>
            {latest
              ? <span className="text-[10px] text-zinc-400">{latest.weekLabel} · {latestDate}</span>
              : <span className="text-[10px] text-zinc-500">No check-ins</span>}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {summaryMetrics.map(({ key, label, value, unit, color }) => {
              return (
                <div key={key} className="min-w-0 border border-[#252525] bg-[#080808] px-2.5 py-2">
                  <p className="truncate text-[8px] font-bold uppercase tracking-wide text-zinc-500">{label}</p>
                  <p className="mt-1 truncate font-heading text-xl leading-none" style={{ color: value == null ? "#71717a" : color }}>
                    {value == null ? "—" : `${value}${unit}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {rows.length === 0 ? (
          <div className="flex min-h-56 items-center justify-center border border-[#252525] bg-black px-5 text-center text-sm text-zinc-500">
            No cohort progress check-ins have been recorded yet.
          </div>
        ) : (
          <>
            <div className="h-[280px] w-full border border-[#252525] bg-black p-2 sm:h-[340px] sm:p-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 10, right: 10, bottom: 4, left: -12 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="weekLabel" tick={{ fill: "#a1a1aa", fontSize: 10 }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,.18)" }} />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "#a1a1aa", fontSize: 9 }} tickLine={false} axisLine={false} width={36} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as AdminPlayerProgressRow;
                      return (
                        <div className="rounded-xl border border-white/10 bg-[#11100e] px-3 py-2.5 shadow-xl">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-stone-300">{label}</p>
                          {payload.map((entry) => (
                            <p key={String(entry.dataKey)} className="text-[11px]" style={{ color: entry.color }}>
                              {entry.name}: {entry.dataKey === "confidence"
                                ? `${row.confidenceScore ?? "—"}/10`
                                : `${entry.value ?? "—"}%`}
                            </p>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 9, color: "#d4d4d8" }} />
                  <Line dataKey="catchAndShoot" name="Catch & Shoot" type="monotone" stroke="#ffd84d" strokeWidth={3} dot={{ r: 3, fill: "#ffd84d" }} activeDot={{ r: 6, fill: "#ffd84d", stroke: "#fff", strokeWidth: 1.5 }} connectNulls />
                  <Line dataKey="onTheMove" name="On the Move" type="monotone" stroke="#ff5364" strokeWidth={3} dot={{ r: 3, fill: "#ff5364" }} activeDot={{ r: 6, fill: "#ff5364", stroke: "#fff", strokeWidth: 1.5 }} connectNulls />
                  <Line dataKey="freeThrows" name="Free Throws" type="monotone" stroke="#70f06a" strokeWidth={3} dot={{ r: 3, fill: "#70f06a" }} activeDot={{ r: 6, fill: "#70f06a", stroke: "#fff", strokeWidth: 1.5 }} connectNulls />
                  <Line dataKey="confidence" name="Confidence" type="monotone" stroke="#63c9f2" strokeWidth={3} dot={{ r: 3, fill: "#63c9f2" }} activeDot={{ r: 6, fill: "#63c9f2", stroke: "#fff", strokeWidth: 1.5 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-zinc-500">Weekly shooting results match the player’s chart. Confidence is plotted on the 0–100 scale and shown as /10.</p>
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
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto border border-[#303030] bg-[#080808] text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-2xl uppercase tracking-wide"><Film className="h-5 w-5 text-zinc-300" />Send film review clip</DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">Send a private YouTube link directly to {playerName}.</DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-2.5 border border-[#303030] bg-black px-3 py-3">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <p className="text-[11px] leading-5 text-zinc-300">
            This clip is sent only to <strong className="text-white">{playerName}</strong>. YouTube still controls access to the video; keep its private or unlisted permissions set as intended.
          </p>
        </div>
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">YouTube private or unlisted link</span>
            <Input value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} type="url" maxLength={2048} placeholder="https://youtu.be/..." className="border-[#303030] bg-black text-sm text-white" />
            {videoUrl.trim() && !youtubeId && <span className="block text-[10px] text-rose-300">Paste a valid YouTube video link.</span>}
          </label>
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Clip title <span className="font-normal normal-case text-zinc-600">optional</span></span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Film review clip" className="border-[#303030] bg-black text-sm text-white" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Coach note <span className="font-normal normal-case text-zinc-600">optional</span></span>
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={4000} rows={3} placeholder="What should the player focus on?" className="resize-y border-[#303030] bg-black text-sm text-white" />
          </label>
        </div>
        <Button type="button" onClick={() => sendClip.mutate()} disabled={!youtubeId || sendClip.isPending} className="h-11 bg-white font-bold text-black hover:bg-zinc-200">
          {sendClip.isPending ? "Sending…" : `Send to ${playerName}`} <ArrowUpRight className="ml-2 h-4 w-4" />
        </Button>
      </DialogContent>
    </Dialog>
  );
}
