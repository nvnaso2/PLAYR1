import { useEffect, useState } from "react";
import { Film, MessageSquareText, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getShootingCohortYouTubeVideoId } from "@shared/shooting-cohort";
import {
  useAllAdminShootingCohortVideoSubmissionsQuery,
  useAdminShootingCohortVideoSubmissionsQuery,
  useUpdateShootingCohortVideoFeedback,
  type ShootingCohortVideoSubmission,
} from "@/lib/shooting-cohort-api";

function FilmReviewCard({
  submission,
  saving,
  onSave,
}: {
  submission: ShootingCohortVideoSubmission;
  saving: boolean;
  onSave: (feedback: string) => void;
}) {
  const [feedback, setFeedback] = useState(submission.founderFeedback ?? "");
  useEffect(() => setFeedback(submission.founderFeedback ?? ""), [submission.founderFeedback]);
  const playerName = submission.displayName?.trim() || "Cohort player";
  const youtubeId = getShootingCohortYouTubeVideoId(submission.mediaUrl);

  return (
    <article className="overflow-hidden border border-[#252525] bg-black" data-testid={`admin-cohort-film-card-${submission.id}`}>
      {youtubeId
        ? <iframe loading="lazy" src={`https://www.youtube-nocookie.com/embed/${youtubeId}`} title={submission.title} className="aspect-video w-full bg-black" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        : <video controls playsInline preload="metadata" src={submission.mediaUrl} className="aspect-video w-full bg-black" aria-label={submission.title} />}
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-400">{playerName}</p>
            <h3 className="mt-1 break-words font-heading text-lg font-semibold text-white">{submission.title}</h3>
            {submission.email && <p className="mt-1 break-all text-[10px] text-zinc-500">{submission.email}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!submission.adminViewedAt && <span className="border border-[#3a3a3a] bg-[#0a0a0a] px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-wide text-zinc-200">New</span>}
            <time className="font-mono text-[9px] text-zinc-500">
              Week {submission.cohortWeek ?? "—"} · {new Date(submission.createdAt).toLocaleDateString()}
            </time>
          </div>
        </div>
        {submission.description && <p className="whitespace-pre-wrap text-xs leading-5 text-zinc-300">{submission.description}</p>}
        <p className={`text-[10px] ${submission.publicUseConsent ? "text-emerald-300" : "text-zinc-500"}`}>
          {submission.publicUseConsent ? "Player opted in to Founder video use" : "Coaching use only"}
        </p>
        {submission.workoutRequestId && (
          <p className="border border-[#303030] bg-[#090909] px-3 py-2 text-[10px] text-zinc-400">
            Attached to a custom workout request
          </p>
        )}
        <div className="space-y-2 border-t border-white/[0.07] pt-3">
          <label htmlFor={`film-feedback-${submission.id}`} className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-400">
            <MessageSquareText className="h-3.5 w-3.5 text-zinc-300" />Feedback for player
          </label>
          <Textarea
            id={`film-feedback-${submission.id}`}
            value={feedback}
            maxLength={2000}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Add a shooting cue or next step…"
            className="min-h-24 resize-y border-[#303030] bg-black text-sm leading-5 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-white"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-[9px] text-zinc-500">
              {submission.feedbackUpdatedAt
                ? `Last updated ${new Date(submission.feedbackUpdatedAt).toLocaleDateString()}`
                : "Feedback is private to this player"}
            </p>
            <Button
              onClick={() => onSave(feedback)}
              disabled={saving || feedback.trim() === (submission.founderFeedback ?? "").trim()}
              className="h-9 bg-white px-3 text-xs font-bold text-black hover:bg-zinc-200"
            >
              {saving ? "Saving…" : "Save feedback"}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function AdminShootingCohortFilmReview({
  playerId,
  applicationId,
  enabled = true,
  compact = false,
}: {
  playerId?: string;
  applicationId?: string;
  enabled?: boolean;
  compact?: boolean;
} = {}) {
  const { toast } = useToast();
  const allQuery = useAllAdminShootingCohortVideoSubmissionsQuery(enabled && !applicationId);
  const playerQuery = useAdminShootingCohortVideoSubmissionsQuery(applicationId ?? "", enabled && Boolean(applicationId));
  const query = applicationId ? playerQuery : allQuery;
  const updateFeedback = useUpdateShootingCohortVideoFeedback();
  const submissions = (query.data ?? []).filter((submission) => !playerId || submission.userId === playerId);

  const saveFeedback = async (videoId: string, feedback: string) => {
    try {
      await updateFeedback.mutateAsync({ videoId, feedback: feedback.trim() });
      toast({ title: "Feedback saved", description: "The player can now see your notes in Film Room." });
    } catch (error) {
      toast({
        title: "Feedback not saved",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <section className="space-y-4" aria-label="Shooting Cohort film review">
      {!compact && <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400"><Film className="h-3.5 w-3.5" />Private cohort submissions</p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-white">Film Review</h2>
          <p className="mt-1 text-xs text-zinc-500">Review active members’ clips and leave feedback visible only to that player.</p>
        </div>
        <span className="border border-[#303030] px-3 py-1.5 font-mono text-[9px] text-zinc-400">
          {submissions.length} clips
        </span>
      </header>}
      {compact && <div className="flex items-center justify-between gap-3"><div><p className="flex items-center gap-2 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-400"><Film className="h-3.5 w-3.5" />Player submissions</p><h3 className="mt-1 font-heading text-xl font-bold text-white">Film Review</h3></div><span className="border border-[#303030] px-2.5 py-1 font-mono text-[9px] text-zinc-400">{submissions.length} clips</span></div>}
      {query.isLoading ? (
        <div className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`} aria-label="Loading cohort video submissions">
          {[0, 1, 2].map((item) => <div key={item} className="aspect-video animate-pulse border border-[#252525] bg-black" />)}
        </div>
      ) : query.isError ? (
        <div className="border border-[#492727] bg-black p-5 text-center">
          <p className="text-sm font-semibold text-rose-200">Film submissions could not load.</p>
          <Button variant="ghost" onClick={() => void query.refetch()} className="mt-1 text-zinc-200">Retry</Button>
        </div>
      ) : !submissions.length ? (
        <div className="border border-[#252525] bg-black px-5 py-12 text-center">
          <Video className="mx-auto h-6 w-6 text-zinc-400" />
          <p className="mt-3 font-heading text-lg font-semibold text-white">{playerId ? "No clips from this player yet" : "No active member clips yet"}</p>
          <p className="mt-1 text-xs text-zinc-500">New Film Room submissions will appear here.</p>
        </div>
      ) : (
        <div className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
          {submissions.map((submission) => (
            <FilmReviewCard
              key={submission.id}
              submission={submission}
              saving={updateFeedback.isPending && updateFeedback.variables?.videoId === submission.id}
              onSave={(feedback) => void saveFeedback(submission.id, feedback)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
