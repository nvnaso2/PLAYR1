import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, clearAuthToken } from "@/lib/queryClient";
import {
  markLeadMagnetDraftSaved,
  readLeadMagnetDraft,
  writeLeadMagnetDraft,
  type LeadMagnetDraft,
} from "@/lib/lead-magnet-drafts";
import type { LeadMagnetAnswers, LeadMagnetId } from "@shared/lead-magnet-submissions";

interface LeadMagnetResultGateProps {
  leadMagnetId: LeadMagnetId;
  resultId: string;
  answers: LeadMagnetAnswers;
  autoOpenAccount?: boolean;
  children: React.ReactNode;
}

export function LeadMagnetResultGate({
  leadMagnetId,
  resultId,
  answers,
  autoOpenAccount = true,
  children,
}: LeadMagnetResultGateProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const day4Preview = new URLSearchParams(window.location.search).get("day4Preview") === "1";
  const { data: playerSetup } = useQuery<{ answers?: { sevenDaySignupStage?: string } }>({
    queryKey: ["/api/player-setup"],
    enabled: Boolean(user) && !day4Preview,
  });
  const answersJson = useMemo(() => JSON.stringify(answers), [answers]);
  const [draft, setDraft] = useState<LeadMagnetDraft | null>(() => readLeadMagnetDraft(leadMagnetId));
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error" | "account-mismatch">("idle");
  const [retryNonce, setRetryNonce] = useState(0);
  const authRedirectStarted = useRef(false);

  useEffect(() => {
    if (day4Preview) {
      setStatus("idle");
      return;
    }
    const current = readLeadMagnetDraft(leadMagnetId);
    const matchesResult = current?.resultId === resultId && JSON.stringify(current.answers) === answersJson;
    const matchingDraft = matchesResult ? current : null;
    setDraft(matchingDraft);

    if (isLoading) {
      setStatus("idle");
      return;
    }

    if (!isAuthenticated || !user) {
      const submission = matchingDraft ?? writeLeadMagnetDraft(
        leadMagnetId,
        JSON.parse(answersJson) as LeadMagnetAnswers,
        resultId,
      );
      setDraft(submission);
      setStatus("idle");
      if (autoOpenAccount && !authRedirectStarted.current) {
        authRedirectStarted.current = true;
        const returnTo = `${window.location.pathname}${window.location.search}`;
        const mode = submission.userId ? "login" : "register";
        navigate(`/auth?mode=${mode}&flow=lead-magnet&returnTo=${encodeURIComponent(returnTo)}`);
      }
      return;
    }

    if (matchingDraft?.userId && matchingDraft.userId !== user.id) {
      setStatus("account-mismatch");
      return;
    }

    if (matchingDraft?.saved && matchingDraft.userId === user.id) {
      setStatus("saved");
      return;
    }

    const submission = matchingDraft ?? writeLeadMagnetDraft(
      leadMagnetId,
      JSON.parse(answersJson) as LeadMagnetAnswers,
      resultId,
    );
    setDraft(submission);
    setStatus("saving");
    let cancelled = false;

    apiRequest("POST", "/api/lead-magnets/submissions", {
      leadMagnetId,
      clientSubmissionId: submission.clientSubmissionId,
      answers: submission.answers,
    })
      .then(() => {
        if (cancelled) return;
        const savedDraft = markLeadMagnetDraftSaved(leadMagnetId, submission.clientSubmissionId, user.id);
        setDraft(savedDraft);
        setStatus("saved");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof Error && error.message.startsWith("401:")) {
          clearAuthToken();
          queryClient.setQueryData(["/api/auth/user"], null);
          setStatus("idle");
          return;
        }
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [answersJson, autoOpenAccount, day4Preview, isAuthenticated, isLoading, leadMagnetId, navigate, queryClient, resultId, retryNonce, user]);

  const retrySave = () => {
    const current = readLeadMagnetDraft(leadMagnetId);
    if (!current || !user || current.userId && current.userId !== user.id) return;
    setDraft({ ...current, saved: false });
    setRetryNonce((current) => current + 1);
  };

  const unlocked = day4Preview || (!!user && status === "saved" && draft?.userId === user.id);

  if (!day4Preview && !isLoading && !isAuthenticated) return null;

  return (
    <div className="mt-6">
      {unlocked ? (
        <>
          {children}
          {day4Preview ? (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-zinc-300">Your Day 4 insight is ready.</p>
              <Button type="button" onClick={() => navigate("/admin/onboarding-preview?page=day4-hub")} className="bg-orange-500 font-black text-black hover:bg-orange-400">
                Continue to Day 4 Hub <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          ) : playerSetup?.answers?.sevenDaySignupStage === "profile" ? (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-orange-500/25 bg-orange-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-zinc-200">Your insight is saved. Finish your player setup to start the 3 for 3 challenge.</p>
              <Button type="button" onClick={() => navigate("/onboarding-profile")} className="shrink-0 bg-orange-500 font-black text-black hover:bg-orange-400" data-testid="button-continue-seven-day-onboarding">
                Continue setup <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <section className="lm-result-gate rounded-xl border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-zinc-950 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-300">
              <LockKeyhole className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Your insight is ready</p>
              <h3 className="mt-1 text-lg font-black text-white">
                {isAuthenticated ? "Saving your result" : "Create an account to see your result"}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-300">
                {isAuthenticated
                  ? "Your answers are being saved to your account."
                  : "Save this result to your PLAYR1 profile. You’ll see your insight and recommended drills as soon as your account is ready."}
              </p>
              {status === "saving" && (
                <p className="mt-3 text-xs font-semibold text-zinc-400">Saving your result…</p>
              )}
              {status === "error" && (
                <p className="mt-3 text-xs font-semibold text-red-300">
                  We couldn’t save your result. Please try again.
                  <button type="button" onClick={retrySave} className="ml-2 underline underline-offset-2">
                    Retry
                  </button>
                </p>
              )}
              {status === "account-mismatch" && (
                <p className="mt-3 text-xs font-semibold text-amber-200">
                  This result is saved to a different PLAYR1 account. Sign in to that account, or retake the quiz.
                </p>
              )}
              {isAuthenticated && status === "error" && (
                <Button type="button" onClick={retrySave} className="mt-4 bg-orange-500 font-black text-black hover:bg-orange-400">
                  Retry saving your result
                </Button>
              )}
              {isAuthenticated && status === "saving" && (
                <span className="sr-only" role="status">Saving your result to your account.</span>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}