import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Film, LockKeyhole, Play, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  useCreateShootingCohortVideoSubmission,
  useShootingCohortFounderVideosQuery,
  useShootingCohortVideoSubmissionsQuery,
  useUpdateShootingCohortVideoConsent,
  type ShootingCohortFounderVideo,
  type ShootingCohortVideoSubmission,
} from "@/lib/shooting-cohort-api";
import { getItemsForCohortWeek, getShootingCohortWeekNumber } from "@/lib/shooting-cohort-week";
import { getShootingCohortYouTubeVideoId } from "@shared/shooting-cohort";

type FilmClip = {
  title: string;
  mediaUrl: string;
  notes?: string;
  founderFeedback?: string | null;
  youtubeId?: string | null;
};

function ClipCard({
  title,
  mediaUrl,
  thumbnailUrl,
  onClick,
}: {
  title: string;
  mediaUrl: string;
  thumbnailUrl?: string | null;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="group w-[142px] shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label={`Watch ${title}`}>
      <span className="relative block aspect-[9/16] overflow-hidden bg-[#171717]">
        {thumbnailUrl
          ? <img src={thumbnailUrl} alt="" className="h-full w-full object-cover" />
          : <video muted playsInline preload="metadata" src={mediaUrl} className="pointer-events-none h-full w-full object-cover" aria-hidden="true" />}
        <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition group-hover:bg-black/35">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </span>
      </span>
      <span className="mt-2 block line-clamp-2 text-xs font-semibold leading-4 text-zinc-100">{title}</span>
    </button>
  );
}

function founderClip(video: ShootingCohortFounderVideo): FilmClip {
  return {
    title: video.title,
    mediaUrl: video.mediaUrl,
    notes: video.message,
    youtubeId: video.youtubeId ?? getShootingCohortYouTubeVideoId(video.mediaUrl),
  };
}

function submissionClip(video: ShootingCohortVideoSubmission): FilmClip {
  return {
    title: video.title,
    mediaUrl: video.mediaUrl,
    notes: video.description ?? undefined,
    founderFeedback: video.founderFeedback,
    youtubeId: getShootingCohortYouTubeVideoId(video.mediaUrl),
  };
}

function submissionThumbnail(video: ShootingCohortVideoSubmission) {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  const youtubeId = getShootingCohortYouTubeVideoId(video.mediaUrl);
  return youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null;
}

export function ShootingCohortVideos({
  cohortStartDate = new Date().toISOString(),
  selectedWeek,
}: {
  cohortStartDate?: string;
  selectedWeek?: number;
} = {}) {
  const { toast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [activeClip, setActiveClip] = useState<FilmClip | null>(null);
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [publicUseConsent, setPublicUseConsent] = useState(false);
  const founderVideosQuery = useShootingCohortFounderVideosQuery();
  const submissionsQuery = useShootingCohortVideoSubmissionsQuery();
  const createSubmission = useCreateShootingCohortVideoSubmission();
  const updateVideoConsent = useUpdateShootingCohortVideoConsent();
  const displayWeek = selectedWeek ?? getShootingCohortWeekNumber(new Date(), cohortStartDate) ?? 1;
  const youtubeId = getShootingCohortYouTubeVideoId(videoUrl.trim());
  const weeklyFounderVideos = useMemo(
    () => getItemsForCohortWeek(founderVideosQuery.data ?? [], cohortStartDate, displayWeek)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [founderVideosQuery.data, cohortStartDate, displayWeek],
  );
  const weeklySubmissions = useMemo(
    () => getItemsForCohortWeek(submissionsQuery.data ?? [], cohortStartDate, displayWeek)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [submissionsQuery.data, cohortStartDate, displayWeek],
  );
  const clearUpload = () => {
    setTitle("");
    setVideoUrl("");
    setNotes("");
    setPublicUseConsent(false);
  };
  const submit = async () => {
    if (!title.trim() || !youtubeId || createSubmission.isPending) return;
    try {
      await createSubmission.mutateAsync({
        title: title.trim(),
        videoUrl: videoUrl.trim(),
        description: notes.trim(),
        publicUseConsent,
      });
      clearUpload();
      setUploadOpen(false);
      toast({ title: "Video sent to the Founder", description: "Your private cohort submission is saved." });
    } catch (error) {
      toast({
        title: "Could not submit video",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };
  const changeConsent = async (video: ShootingCohortVideoSubmission) => {
    try {
      await updateVideoConsent.mutateAsync({ videoId: video.id, publicUseConsent: !video.publicUseConsent });
      toast({
        title: video.publicUseConsent ? "Permission removed" : "Video use approved",
        description: video.publicUseConsent ? "This video is now coaching-only." : "This video may be used in PLAYR1 social content.",
      });
    } catch (error) {
      toast({
        title: "Permission not updated",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <section className="space-y-6 pb-4" aria-label="Shooting Cohort film">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setUploadOpen(true)} className="h-9 bg-white px-4 text-xs font-bold text-black hover:bg-zinc-200">
          <Upload className="mr-2 h-3.5 w-3.5" /> Upload
        </Button>
      </div>

      <section aria-label={`Week ${displayWeek} coach reviews`}>
        <div className="mb-3 flex items-center gap-2">
          <Film className="h-4 w-4 text-zinc-400" />
          <h2 className="font-heading text-lg uppercase text-white">Week {displayWeek} · Coach Reviews</h2>
        </div>
        {founderVideosQuery.isLoading ? (
          <p className="py-4 text-xs text-zinc-500">Loading videos…</p>
        ) : founderVideosQuery.isError ? (
          <div className="py-3 text-xs text-zinc-400">
            Videos could not load.
            <button type="button" className="ml-2 underline" onClick={() => void founderVideosQuery.refetch()}>Try again</button>
          </div>
        ) : weeklyFounderVideos.length ? (
          <div className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {weeklyFounderVideos.map((video) => {
              const clip = founderClip(video);
              return (
                <ClipCard
                  key={video.id}
                  title={video.title}
                  mediaUrl={video.mediaUrl}
                  thumbnailUrl={video.youtubeId ? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg` : null}
                  onClick={() => setActiveClip(clip)}
                />
              );
            })}
          </div>
        ) : (
          <p className="py-4 text-sm text-zinc-500">No coach reviews for Week {displayWeek} yet.</p>
        )}
      </section>

      <section className="border-t border-white/10 pt-4" aria-label={`Week ${displayWeek} player submissions`}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg uppercase text-white">Week {displayWeek} · Your Submissions</h2>
          <span className="font-mono text-[9px] text-zinc-500">{weeklySubmissions.length}</span>
        </div>
        {submissionsQuery.isLoading ? (
          <p className="py-3 text-xs text-zinc-500">Loading your submissions…</p>
        ) : submissionsQuery.isError ? (
          <div className="py-3 text-xs text-zinc-400">
            Your submissions could not load.
            <button type="button" className="ml-2 underline" onClick={() => void submissionsQuery.refetch()}>Try again</button>
          </div>
        ) : weeklySubmissions.length ? (
          <div className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]" data-testid="cohort-player-submission-previews">
            {weeklySubmissions.map((video) => (
              <article key={video.id} className="w-[142px] shrink-0 snap-start" data-testid={`cohort-player-submission-${video.id}`}>
                <ClipCard
                  title={video.title}
                  mediaUrl={video.mediaUrl}
                  thumbnailUrl={submissionThumbnail(video)}
                  onClick={() => setActiveClip(submissionClip(video))}
                />
                <p className="mt-1 line-clamp-2 min-h-7 text-[9px] leading-3 text-zinc-500">
                  {video.founderFeedback ? "Founder feedback available" : "Private coaching submission"}
                </p>
                <button
                  type="button"
                  disabled={updateVideoConsent.isPending && updateVideoConsent.variables?.videoId === video.id}
                  onClick={() => void changeConsent(video)}
                  className={`mt-2 w-full border border-[#303030] bg-black px-2 py-1.5 text-left text-[9px] font-semibold transition hover:border-zinc-500 disabled:opacity-50 ${video.publicUseConsent ? "text-emerald-300" : "text-zinc-400 hover:text-white"}`}
                  aria-label={video.publicUseConsent ? `Remove social media permission for ${video.title}` : `Allow social media use for ${video.title}`}
                >
                  {video.publicUseConsent ? "Social permission on" : "Coaching only"}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-3 text-sm text-zinc-500">No player clips submitted in Week {displayWeek}.</p>
        )}
      </section>

      <Dialog open={uploadOpen} onOpenChange={(open) => { setUploadOpen(open); if (!open) clearUpload(); }}>
        <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto border-zinc-800 bg-[#0b0b0b] text-white">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl uppercase">Upload a video</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">Paste an unlisted YouTube link for private coaching review.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Video title</span>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Name this clip" className="h-10 border-zinc-800 bg-black text-sm" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Unlisted YouTube link</span>
              <Input value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} type="url" maxLength={2048} placeholder="https://youtu.be/..." className="h-10 border-zinc-800 bg-black text-sm" />
              {videoUrl.trim() && !youtubeId && <span className="block text-[10px] text-red-300">Paste a valid YouTube video link.</span>}
            </label>
            <label className="block space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Notes <span className="font-normal normal-case tracking-normal text-zinc-600">optional</span></span>
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={2} placeholder="What should the Founder look for?" className="min-h-16 resize-y border-zinc-800 bg-black text-sm" />
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-zinc-400">
              <input type="checkbox" checked={publicUseConsent} onChange={(event) => setPublicUseConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-white" />
              <span>I give the PLAYR1 Founder permission to use this video in social media content. <span className="text-zinc-600">Optional; unchecked means coaching only.</span></span>
            </label>
            <div className="flex items-center gap-2 border-t border-white/[0.08] pt-3">
              <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <p className="text-[10px] text-zinc-500">Your link and notes are only shared with the cohort Founder.</p>
              <Button type="button" onClick={() => void submit()} disabled={!title.trim() || !youtubeId || createSubmission.isPending} className="ml-auto h-9 bg-white px-3 text-xs font-bold text-black hover:bg-zinc-200">
                {createSubmission.isPending ? "Sending…" : "Send"} <Upload className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(activeClip)} onOpenChange={(open) => { if (!open) setActiveClip(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto border-zinc-800 bg-[#0b0b0b] text-white">
          {activeClip && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl uppercase">{activeClip.title}</DialogTitle>
                <DialogDescription className="sr-only">Watch the video and read the Founder’s notes.</DialogDescription>
              </DialogHeader>
              <div className="mx-auto w-full max-w-[300px] overflow-hidden bg-black">
                {activeClip.youtubeId
                  ? <iframe src={`https://www.youtube-nocookie.com/embed/${activeClip.youtubeId}?autoplay=1`} title={activeClip.title} className="aspect-[9/16] w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                  : <video controls playsInline autoPlay src={activeClip.mediaUrl} className="aspect-[9/16] w-full object-contain" aria-label={activeClip.title} />}
              </div>
              {activeClip.notes && <p className="whitespace-pre-wrap text-sm leading-5 text-zinc-300">{activeClip.notes}</p>}
              {activeClip.founderFeedback && (
                <div className="border-t border-white/[0.08] pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-zinc-500">Founder notes</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-zinc-200">{activeClip.founderFeedback}</p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
