import { Switch, Route, Redirect, useLocation, useSearch } from "wouter";
import { apiRequest, clearQueryCache, queryClient, storeAuthToken } from "./lib/queryClient";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { flushSync } from "react-dom";
import { QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ProUpgradeProvider } from "@/components/pro-upgrade-dialog";
import { useAuth } from "@/hooks/use-auth";
import { BottomTabBar } from "@/components/bottom-tab-bar";
import { AdminAppModeProvider, useAdminAppMode } from "@/components/admin-app-mode";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Playr1Logo } from "@/components/playr1-logo";
import logoLandscape from "@assets/PNG_image_auth_trimmed.png";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRole, RoleProvider } from "@/hooks/use-role";
import { pageLoaders, preloadCommonPages } from "@/lib/pageLoaders";
import { usePageViewTracking } from "@/lib/track";
import { ArrowRight, ClipboardPenLine, Crosshair, LayoutDashboard, UserRound } from "lucide-react";
import { PausedWorkoutDock } from "@/components/paused-workout-dock";
import { normalizeWorkoutReturnTo, WORKOUT_RETURN_TO_KEY } from "@/lib/workout-draft";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
import type { ShootingCohortPlayerData } from "@/lib/shooting-cohort-api";

// Critical path — load immediately
import Landing from "@/pages/landing";
import AuthPage from "@/pages/auth-page";
import WelcomePage from "@/pages/welcome";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import Privacy from "@/pages/privacy";
import Terms from "@/pages/terms";
import Support from "@/pages/support";
import ParentInvite from "@/pages/parent-invite";
import OnboardingProfileSetupPage from "@/pages/onboarding-profile-setup";
import NotFound from "@/pages/not-found";
import MicroQuizPage from "@/pages/micro-quiz";

// Heavy pages — lazy load on first visit so the initial bundle is smaller.
// Sidebar preloads chunks on hover/touch (see pageLoaders.ts) to avoid
// the blank skeleton on first tab visit.
const Drills = lazy(pageLoaders.drills);
const DrillPage = lazy(pageLoaders.drill);
const WelcomeTrailerPage = lazy(() => import("@/pages/welcome-trailer"));
const TrainingLog = lazy(pageLoaders.trainingLog);
const ShootingTracker = lazy(pageLoaders.shootingTracker);
const Dashboard = lazy(pageLoaders.dashboard);
const Videos = lazy(pageLoaders.videos);
const TrophyRoom = lazy(() => import("@/pages/trophy-room"));
const MySeason = lazy(pageLoaders.mySeason);
const Development = lazy(pageLoaders.development);
const PlayerCardPublic = lazy(pageLoaders.playerCardPublic);
const PlayerProfile = lazy(() => import("@/pages/player-profile"));
const TrainerPublic = lazy(pageLoaders.trainerPublic);
const Admin = lazy(pageLoaders.admin);
const AdminDrillTags = lazy(() => import("@/pages/admin-finishing-drill-tags"));
const AdminBallHandlingBasics = lazy(() => import("@/pages/admin-ball-handling-basics"));
const AdminBrandPrinciples = lazy(pageLoaders.adminBrandPrinciples);
const TrainerDashboard = lazy(pageLoaders.trainerDashboard);
const TrainerRoster = lazy(pageLoaders.trainerRoster);
const TrainerDrills = lazy(pageLoaders.trainerDrills);
const TrainerLogs = lazy(pageLoaders.trainerLogs);
const TrainerChat = lazy(pageLoaders.trainerChat);
const TrainerProgress = lazy(pageLoaders.trainerProgress);
const ChallengeHistory = lazy(pageLoaders.challengeHistory);
const Finder = lazy(pageLoaders.finder);
const TeamProfile = lazy(pageLoaders.teamProfile);
const LeagueProfile = lazy(pageLoaders.leagueProfile);
const TrainerProfile = lazy(pageLoaders.trainerProfile);
const TrainerSchedule = lazy(pageLoaders.trainerSchedule);
const TrainerEvaluations = lazy(pageLoaders.trainerEvaluations);
const TrainerPlayerDetail = lazy(pageLoaders.trainerPlayerDetail);
const MyTrainer = lazy(pageLoaders.myTrainer);
const ParentDashboard = lazy(pageLoaders.parentDashboard);
const FeedbackPage = lazy(pageLoaders.feedback);
const Programs = lazy(pageLoaders.programs);
const Courses = lazy(pageLoaders.courses);
const ProgramDetail = lazy(pageLoaders.programDetail);
const ProgramToday = lazy(pageLoaders.programToday);
const CourseLeadMagnet = lazy(pageLoaders.courseLeadMagnet);
const LeadMagnets = lazy(pageLoaders.leadMagnets);
const ProgramEditor = lazy(pageLoaders.programEditor);
const Events = lazy(pageLoaders.events);
const EventDetail = lazy(pageLoaders.eventDetail);
const EventEditor = lazy(pageLoaders.eventEditor);
const TrainerPrograms = lazy(pageLoaders.trainerPrograms);
const Journal = lazy(pageLoaders.journal);
const CoachP = lazy(pageLoaders.coachP);
const WelcomeWorkout = lazy(() => import("@/pages/welcome-workout"));
const WorkoutLibraryPage = lazy(() => import("@/pages/workout-library"));
const CustomWorkouts = lazy(pageLoaders.customWorkouts);
const GameDay = lazy(pageLoaders.gameDay);
const Archetypes = lazy(pageLoaders.archetypes);
const MyArchetype = lazy(pageLoaders.myArchetype);
const MyGoal = lazy(pageLoaders.myGoal);
const Hub = lazy(pageLoaders.hub);
const HubStatCustomize = lazy(() => import("@/pages/hub-stat-customize"));
const Journey = lazy(pageLoaders.journey);
const OnboardingPreview = lazy(() => import("@/pages/onboarding-preview"));
const CommunityPage = lazy(() => import("@/pages/community"));
const ProfileHubPage = lazy(() => import("@/pages/profile-hub"));
const CareerStatsPage = lazy(() => import("@/pages/profile-hub").then((module) => ({ default: module.CareerStatsPage })));

const SubscriptionPage = lazy(() => import("@/pages/subscription"));
const StreaksPage = lazy(() => import("@/pages/streaks"));
const StatChallengePage = lazy(() => import("@/pages/stat-challenge"));
const StreakChallengePage = lazy(pageLoaders.streakChallenge);
const SettingsPage = lazy(pageLoaders.settings);
const ChallengesPage = lazy(pageLoaders.challenges);
const SupportMessages = lazy(pageLoaders.supportMessages);
const AdminSupportMessages = lazy(() => pageLoaders.adminSupportMessages().then((module) => ({ default: module.AdminSupportMessagesPage })));
const AdminShootingCohortPage = lazy(pageLoaders.adminShootingCohort);
const AdminCommunity3PointersPage = lazy(pageLoaders.adminCommunity3Pointers);
const ShootingCohort = lazy(() => import("@/pages/shooting-cohort"));
const ShootingConfidencePage = lazy(() => import("@/pages/shooting-confidence"));
const NotificationLab = lazy(pageLoaders.notificationLab);

const NATIVE_OAUTH_PENDING_KEY = "playr1_oauth_pending";

function safeNativeAuthDestination(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.includes("\\")) {
    return "/";
  }
  return /[\u0000-\u001f\u007f]/.test(value) ? "/" : value;
}

function NativeOAuthCallbackHandler() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const processedCallbacks = useRef(new Set<string>());

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let appUrlListener: { remove: () => Promise<void> } | undefined;

    const handleCallbackUrl = async (rawUrl: string) => {
      if (processedCallbacks.current.has(rawUrl)) return;
      let callback: URL;
      try {
        callback = new URL(rawUrl);
      } catch {
        return;
      }
      if (callback.protocol !== "playr1:" || callback.hostname !== "auth-callback") return;
      processedCallbacks.current.add(rawUrl);
      window.dispatchEvent(new Event("playr1:oauth-return"));

      try {
        await Browser.close();
      } catch {
        // The system browser may already have closed when the app was resumed.
      }

      const pendingJson = localStorage.getItem(NATIVE_OAUTH_PENDING_KEY);
      if (!pendingJson) return;

      let pending: { state?: string; codeVerifier?: string; returnTo?: string };
      try {
        pending = JSON.parse(pendingJson);
      } catch {
        localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
        toast({ title: "Sign-in could not be resumed", description: "Start sign-in again.", variant: "destructive" });
        return;
      }

      if (!pending.state || callback.searchParams.get("state") !== pending.state) {
        localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
        toast({ title: "Sign-in verification failed", description: "Start sign-in again.", variant: "destructive" });
        return;
      }

      if (callback.searchParams.has("error")) {
        localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
        toast({
          title: "Sign-in was not completed",
          description: "Please try again or use your email and password.",
          variant: "destructive",
        });
        return;
      }

      const code = callback.searchParams.get("code");
      if (!code || !pending.codeVerifier) {
        localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
        toast({ title: "Sign-in callback was incomplete", description: "Start sign-in again.", variant: "destructive" });
        return;
      }

      try {
        const response = await apiRequest("POST", "/api/auth/oauth/native/exchange", {
          code,
          state: pending.state,
          codeVerifier: pending.codeVerifier,
        });
        const result = await response.json() as {
          token: string;
          user: Record<string, unknown>;
          nextPath: string;
        };
        if (!result.token || !result.user) throw new Error("The sign-in response was incomplete");

        clearQueryCache();
        await storeAuthToken(result.token);
        flushSync(() => {
          localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
          queryClient.setQueryData(["/api/auth/user"], result.user);
          navigate(safeNativeAuthDestination(result.nextPath || pending.returnTo));
        });
        void queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      } catch (error) {
        localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
        const message = error instanceof Error ? error.message.replace(/^\d+:\s*/, "") : "Please start sign-in again.";
        toast({ title: "Sign-in failed", description: message, variant: "destructive" });
      }
    };

    const listenerPromise = CapacitorApp.addListener("appUrlOpen", ({ url }) => {
      void handleCallbackUrl(url);
    });
    void listenerPromise.then((listener) => {
      if (active) appUrlListener = listener;
      else void listener.remove();
    });
    void CapacitorApp.getLaunchUrl().then((launch) => {
      if (active && launch?.url) void handleCallbackUrl(launch.url);
    }).catch(() => undefined);

    return () => {
      active = false;
      void appUrlListener?.remove();
    };
  }, [navigate, queryClient, toast]);

  return null;
}

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="space-y-3 w-full max-w-sm">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-32 w-full mt-4" />
      </div>
    </div>
  );
}

function HeaderShortcut() {
  const [location, setLocation] = useLocation();
  const { isAdminMode, enterAdminMode, exitAdminMode } = useAdminAppMode();
  const { isAdmin, isLoading: adminLoading } = useAdmin();
  const { data: career, isLoading: careerLoading } = useQuery<any>({
    queryKey: ["/api/career"],
    retry: false,
  });
  const { data: children, isLoading: childrenLoading } = useQuery<any[]>({
    queryKey: ["/api/parent/children"],
  });
  const hasLinkedChildren = (children?.length ?? 0) > 0;
  const isParentOnly = hasLinkedChildren && (!career || !career.onboardingCompleted);
  const cohortQuery = useQuery<ShootingCohortPlayerData>({
    queryKey: ["/api/shooting-cohort"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/shooting-cohort");
      return response.json();
    },
    enabled: !adminLoading && !isAdmin && !careerLoading && !childrenLoading && !isParentOnly,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
  const [applicationPromptOpen, setApplicationPromptOpen] = useState(false);
  const roleLoading = adminLoading || (!isAdmin && (careerLoading || childrenLoading));
  const application = cohortQuery.data?.application;
  const isClosedApplication = ["withdrawn", "declined", "removed"].includes(application?.status ?? "");
  const canApply = !application || isClosedApplication;
  const isActiveMember = application?.status === "active";
  const hasOpenApplication = Boolean(application && !isClosedApplication && !isActiveMember);
  const applicationsOpen = cohortQuery.data?.settings.applicationsOpen === true;

  const openShortcut = () => {
    if (roleLoading) return;
    if (isAdmin) {
      if (isAdminMode) {
        setLocation(exitAdminMode());
      } else {
        enterAdminMode(location);
        setLocation("/admin?tab=home");
      }
      return;
    }
    if (isParentOnly) {
      setLocation("/parent");
      return;
    }
    if (isActiveMember) {
      setLocation("/shooting-cohort");
      return;
    }
    setApplicationPromptOpen(true);
  };
  const applicationStatusLabel = application?.status === "needs_review"
    ? "Application under review"
    : application?.status === "waitlisted"
      ? "On the waitlist"
      : application?.status === "invited"
        ? "Invitation ready"
        : "Application status";
  const applicationStatusDetail = application?.status === "needs_review"
    ? "Your application is being reviewed. You can return to your cohort portal to see its status."
    : application?.status === "waitlisted"
      ? "Your application is on the waitlist. Open the portal to review your status."
      : application?.status === "invited"
        ? "You have a cohort invitation waiting. Open the portal to accept or decline."
        : "Open your cohort portal to review your application.";

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={openShortcut}
        disabled={roleLoading}
        aria-label={isAdmin ? (isAdminMode ? "Return to Player mode" : "Enter Admin mode") : isParentOnly ? "Open Parent Dashboard" : "Open Shooting Cohort"}
        title={isAdmin ? (isAdminMode ? "Player mode" : "Admin") : isParentOnly ? "Parent Dashboard" : "Shooting Cohort"}
        className="h-9 w-9 shrink-0 rounded-full p-0 text-white transition-all hover:bg-white/10 hover:text-white hover:ring-1 hover:ring-white/70 hover:shadow-[0_0_18px_rgba(255,255,255,0.5)] active:bg-white/15 active:ring-1 active:ring-white/80 active:shadow-[0_0_20px_rgba(255,255,255,0.6)] focus-visible:ring-2 focus-visible:ring-white"
        data-testid="button-role-shortcut"
      >
        {isAdmin
          ? isAdminMode
            ? <UserRound aria-hidden="true" className="h-5 w-5 text-white" strokeWidth={1.8} />
            : <LayoutDashboard aria-hidden="true" className="h-5 w-5 text-white" strokeWidth={1.8} />
          : <Crosshair aria-hidden="true" className="h-5 w-5 text-white" strokeWidth={1.8} />}
      </Button>
      <Dialog open={applicationPromptOpen} onOpenChange={setApplicationPromptOpen}>
        <DialogContent className="max-w-[min(400px,calc(100vw-2rem))] overflow-hidden border border-orange-300/20 bg-[#080909] p-0 text-white shadow-[0_28px_100px_rgba(0,0,0,.8)] sm:rounded-[26px]">
          <div className="relative overflow-hidden px-5 pb-6 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-52 w-52 rounded-full bg-orange-500/10 blur-3xl" />
            <DialogHeader className="relative items-center text-center">
              <img src={logoLandscape} alt="PLAYR1" className="mb-4 h-9 w-[170px] object-contain object-center" />
              <DialogTitle className="mt-1 font-heading text-[25px] font-black uppercase leading-tight tracking-[-0.03em] sm:text-[29px]">
                {isActiveMember
                  ? "Your Shooting Cohort"
                  : hasOpenApplication ? "Your Cohort Application" : "Join the Shooting Cohort"}
              </DialogTitle>
              <DialogDescription className="mt-2 text-[13px] leading-relaxed text-zinc-300">
                {isActiveMember
                  ? "Open your active cohort portal and continue your shooting plan."
                  : hasOpenApplication
                    ? "Your application and any invitation stay in the cohort portal."
                    : "Apply to work on your shot with the PLAYR1 Founder. Your application stays in your cohort portal while it is reviewed."}
              </DialogDescription>
            </DialogHeader>
          {cohortQuery.isLoading && (
            <p role="status" className="relative mt-5 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3 text-xs text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl">
              Checking your cohort access…
            </p>
          )}
          {cohortQuery.isError && (
            <div className="relative mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl">
              <p className="text-xs text-zinc-300">Cohort status couldn’t load.</p>
              <Button type="button" variant="ghost" onClick={() => void cohortQuery.refetch()} className="h-8 text-xs text-orange-200 hover:bg-white/5">
                Try again
              </Button>
            </div>
          )}
          {isActiveMember && (
            <div className="relative mt-5 rounded-2xl border border-emerald-300/15 bg-emerald-500/[0.06] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl">
              <p className="text-sm font-semibold text-emerald-100">Active cohort member</p>
            </div>
          )}
          {hasOpenApplication && (
            <div className="relative mt-5 rounded-2xl border border-orange-300/20 bg-orange-500/[0.055] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,.07)] backdrop-blur-xl">
              <p className="text-sm font-semibold text-orange-100">{applicationStatusLabel}</p>
              <p className="mt-1 text-xs leading-5 text-zinc-400">{applicationStatusDetail}</p>
            </div>
          )}
          {canApply && cohortQuery.data && !applicationsOpen && (
            <p className="relative mt-5 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3 text-xs leading-5 text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl">
              Applications are paused right now. You can visit the cohort portal to check your status.
            </p>
          )}
          <div className="relative mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setApplicationPromptOpen(false)} className="min-h-12 rounded-full border border-white/10 bg-white/[0.035] px-5 text-[11px] font-black uppercase tracking-[0.1em] text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl hover:bg-white/[0.08] hover:text-white">
              Not now
            </Button>
            {cohortQuery.data && !cohortQuery.isError && (
              <Button
                type="button"
                disabled={canApply && !applicationsOpen}
                onClick={() => {
                  setApplicationPromptOpen(false);
                  setLocation(canApply ? "/shooting-cohort?apply=1" : "/shooting-cohort");
                }}
                className="min-h-12 rounded-full border border-orange-200/75 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-5 text-[11px] font-black uppercase tracking-[0.08em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,.2)] transition hover:brightness-110 hover:shadow-[0_0_24px_rgba(249,115,22,.32)] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-none disabled:bg-white/[0.06] disabled:text-zinc-500 disabled:shadow-none"
              >
                {isActiveMember
                  ? "Open Cohort"
                  : hasOpenApplication
                  ? application?.status === "invited" ? "Review invitation" : "View application"
                  : applicationsOpen ? "Start application" : "Applications paused"}
                {isActiveMember || !canApply || applicationsOpen
                  ? <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
                  : null}
              </Button>
            )}
          </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function SplashScreen({ onComplete }: {
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [barFull, setBarFull] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const DURATION = 800;

  useEffect(() => {
    startRef.current = Date.now();
    const tick = () => {
      const elapsed = Date.now() - (startRef.current ?? Date.now());
      const p = Math.min((elapsed / DURATION) * 100, 100);
      setProgress(p);
      if (p < 100) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setBarFull(true);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  useEffect(() => {
    if (barFull) onComplete();
  }, [barFull, onComplete]);

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-12 bg-black px-6">
      <Playr1Logo className="w-[min(82vw,360px)] object-contain" />
      <div className="w-full max-w-xs space-y-8">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-[#24150f]"
          role="progressbar"
          aria-label="Loading PLAYR1"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div
            className="playr1-progress-fill relative h-full rounded-full"
            style={{ width: `${progress}%`, transition: "width 80ms linear" }}
          />
        </div>
      </div>
    </div>
  );
}

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const isNative = Capacitor.isNativePlatform();
  const [location, setLocation] = useLocation();
  // Store the origin before the lazy /log page initializes its workout draft.
  const previousLocationRef = useRef(location);
  const previousHrefRef = useRef(`${window.location.pathname}${window.location.search}`);
  if (previousLocationRef.current !== location) {
    const previousPath = previousLocationRef.current.split("?")[0];
    const currentPath = location.split("?")[0];
    try {
      if (currentPath === "/log" && previousPath !== "/log") {
        const returnTo = normalizeWorkoutReturnTo(previousHrefRef.current);
        if (returnTo) window.sessionStorage.setItem(WORKOUT_RETURN_TO_KEY, returnTo);
      } else if (previousPath === "/log" && currentPath !== "/log") {
        window.sessionStorage.removeItem(WORKOUT_RETURN_TO_KEY);
      }
    } catch {
      // The workout remains usable if session storage is unavailable.
    }
    previousLocationRef.current = location;
    previousHrefRef.current = `${window.location.pathname}${window.location.search}`;
  }
  usePageViewTracking();

  useEffect(() => {
    const viewport = window.visualViewport;
    const initialHeight = viewport?.height ?? window.innerHeight;
    let baselineHeight = initialHeight;

    const updateViewport = () => {
      const height = viewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty("--playr1-viewport-height", `${height}px`);

      const active = document.activeElement;
      const isTextEntry = active instanceof HTMLInputElement
        || active instanceof HTMLTextAreaElement
        || (active instanceof HTMLElement && active.isContentEditable);
      if (!isTextEntry) baselineHeight = height;
    };
    const handleFocusIn = () => {
      baselineHeight = viewport?.height ?? window.innerHeight;
      requestAnimationFrame(updateViewport);
    };
    const handleFocusOut = () => window.setTimeout(updateViewport, 250);

    updateViewport();
    viewport?.addEventListener("resize", updateViewport);
    window.addEventListener("resize", updateViewport);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    return () => {
      viewport?.removeEventListener("resize", updateViewport);
      window.removeEventListener("resize", updateViewport);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      document.documentElement.style.removeProperty("--playr1-viewport-height");
    };
  }, []);

  const isCoachChat = location.split("?")[0] === "/coach-p";
  const isOnboardingPreviewRoute = location.split("?")[0] === "/admin/onboarding-preview";
  const isOnboardingProfileRoute = location.split("?")[0] === "/onboarding-profile";
  const isSettingsRoute = location.split("?")[0] === "/settings";
  const isOnboardingHubPreview = location.split("?")[0] === "/hub"
    && new URLSearchParams(location.split("?")[1] || "").get("preview") === "onboarding";
  const isShootingCohortRoute = location.split("?")[0] === "/shooting-cohort";
  const hideAppChrome = isOnboardingPreviewRoute || isOnboardingHubPreview || isOnboardingProfileRoute;
  const hideBottomTabBar = hideAppChrome;

  return (
      <div className="flex h-screen w-full overflow-hidden bg-[#080808]" style={{ height: "var(--playr1-viewport-height, 100dvh)" }}>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#080808]">
          {/* Preview routes omit the regular app chrome; Coach P uses the shared shell. */}
          {!hideAppChrome && <header
            className={`sticky top-0 z-40 grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-zinc-800/60 px-3 sm:px-4 ${
              isSettingsRoute ? "bg-[#080808]" : "bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
            }`}
            style={isNative ? {
              height: "calc(3.5rem + env(safe-area-inset-top, 0px))",
              paddingTop: "env(safe-area-inset-top, 0px)",
            } : { height: "3.5rem" }}
          >
            <HeaderShortcut />
            <div className="flex min-w-0 items-center justify-center">
              <Playr1Logo className="h-8 w-auto" />
            </div>
            <HeaderFeedbackShortcut />
          </header>}

          {/* Scrollable page content */}
          <main data-app-scroll-container className={`flex-1 min-w-0 min-h-0 ${isCoachChat || isShootingCohortRoute ? "overflow-hidden" : "overflow-y-auto"}`}>
            <Suspense fallback={<PageLoader />}>
              {children}
            </Suspense>
          </main>

          {!hideAppChrome && <PausedWorkoutDock />}

          {/* Bottom tab bar */}
          {!hideBottomTabBar && <BottomTabBar />}
        </div>
      </div>
  );
}

function HeaderFeedbackShortcut() {
  const [, setLocation] = useLocation();
  const FeedbackIcon = ClipboardPenLine;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setLocation("/feedback")}
      aria-label="Send feedback"
      title="Send feedback"
      className="translate-x-[5px] justify-self-end rounded-full text-zinc-400 transition-all hover:bg-white/10 hover:text-white hover:ring-1 hover:ring-white/70 hover:shadow-[0_0_20px_rgba(255,255,255,0.55)] active:bg-white/10 active:text-white active:ring-1 active:ring-white/80 active:shadow-[0_0_20px_rgba(255,255,255,0.6)] focus-visible:ring-2 focus-visible:ring-white"
      data-testid="button-header-feedback"
    >
      <FeedbackIcon className="h-5 w-5" aria-hidden="true" />
    </Button>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <Skeleton className="h-16 w-16 rounded-full mx-auto" />
        <Skeleton className="h-4 w-32 mx-auto" />
      </div>
    </div>
  );
}

function SetupAwareLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const isFullScreenWelcomeVideo = location.split("?")[0] === "/welcome-video";

  return (
    <SetupFlowGuard>
      {isFullScreenWelcomeVideo ? (
        <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
      ) : (
        <AuthenticatedLayout>{children}</AuthenticatedLayout>
      )}
    </SetupFlowGuard>
  );
}

function SetupFlowGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [location] = useLocation();
  const currentPath = location.split("?")[0];
  const search = useSearch();
  const { data: setup, isLoading: setupLoading } = useQuery<{ answers?: Record<string, unknown> }>({
    queryKey: ["/api/player-setup"],
    enabled: isAuthenticated,
    retry: false,
  });

  if (!isAuthenticated || authLoading || setupLoading) return <>{children}</>;

  const signupStage = setup?.answers?.sevenDaySignupStage;
  const isLeadMagnetRoute = currentPath === "/lead-magnets" || currentPath.startsWith("/lead-magnets/");
  if (signupStage === "profile" && currentPath !== "/onboarding-profile" && !isLeadMagnetRoute) {
    return <Redirect to="/onboarding-profile" />;
  }
  if (signupStage === "welcome") {
    const isChallengeWelcome = currentPath === "/welcome-video"
      && new URLSearchParams(search).get("onboarding") === "7day";
    if (!isChallengeWelcome) return <Redirect to="/welcome-video?onboarding=7day" />;
  }

  return <>{children}</>;
}

function HomeRedirect() {
  const { activeView, isLoading: roleLoading } = useRole();
  const { data: careerProfile, isLoading: careerLoading } = useQuery<any>({
    queryKey: ['/api/career'],
    retry: false,
  });
  const { data: parentChildren, isLoading: parentLoading } = useQuery<any[]>({
    queryKey: ['/api/parent/children'],
  });
  const { data: setup, isLoading: setupLoading } = useQuery<{ answers?: Record<string, any> }>({
    queryKey: ["/api/player-setup"],
    retry: false,
  });
  if (roleLoading || careerLoading || parentLoading || setupLoading) return <LoadingScreen />;

  const isParentOnlyAccount = (parentChildren?.length || 0) > 0 && (!careerProfile || !careerProfile.onboardingCompleted);
  if (isParentOnlyAccount) return <Redirect to="/parent" />;
  if (setup?.answers?.sevenDaySignupStage === "profile") return <Redirect to="/onboarding-profile" />;
  if (setup?.answers?.sevenDaySignupStage === "welcome") return <Redirect to="/welcome-video?onboarding=7day" />;
  if (setup?.answers?.sevenDaySignupStage === "journey" && !setup.answers.leadMagnetOnboardingComplete) return <Redirect to="/hub" />;
  if (activeView === "trainer") return <Redirect to="/hub" />;
  return <Redirect to="/hub" />;
}

function AdminRoute({ children }: { children?: React.ReactNode } = {}) {
  const { enterAdminMode } = useAdminAppMode();
  const { data, isLoading } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
  });
  useEffect(() => {
    if (!isLoading && data?.isAdmin) enterAdminMode();
  }, [data?.isAdmin, enterAdminMode, isLoading]);
  if (isLoading) return <LoadingScreen />;
  if (!data?.isAdmin) return <Redirect to="/" />;
  if (children) return <>{children}</>;
  return <Admin />;
}

function TrainerGuard({ children }: { children: React.ReactNode }) {
  const { hasStaffRole, isLoading } = useRole();
  if (isLoading) return <LoadingScreen />;
  if (!hasStaffRole) return <Redirect to="/" />;
  return <>{children}</>;
}

function CoachRedirect() {
  const search = window.location.search;
  const params = new URLSearchParams(search);
  const tab = params.get('tab');

  if (tab === "players") return <Redirect to="/trainer/roster" />;
  if (tab === "roster") return <Redirect to="/trainer/roster" />;
  if (tab === "assign-drills") return <Redirect to="/trainer/drills" />;
  if (tab === "training-logs") return <Redirect to="/trainer/logs" />;
  if (tab === "chat") return <Redirect to="/trainer/chat" />;
  if (tab === "videos") return <Redirect to="/trainer/drills?tab=videos" />;
  if (tab === "invite") return <Redirect to="/trainer/roster" />;
  return <Redirect to="/trainer" />;
}

function Router() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location, navigate] = useLocation();
  const [splashDone, setSplashDone] = useState(false);
  const currentPath = typeof window === "undefined" ? location : window.location.pathname;
  const leadMagnetResumeCheck = useRef<string | null>(null);
  const notificationTimeZoneSync = useRef<string | null>(null);
  const isQuizDeepLink = currentPath === "/quiz" || currentPath.startsWith("/quiz/");
  const isLeadMagnetDeepLink = currentPath === "/lead-magnets" || currentPath.startsWith("/lead-magnets/");
  const isLeadMagnetAuthRoute = currentPath === "/auth" && new URLSearchParams(window.location.search).get("flow") === "lead-magnet";
  const isLoginRoute = currentPath === "/auth" || currentPath === "/app-setup";
  const isPlayerCardDeepLink = /^\/player\/[^/]+(?:\/card)?\/?$/.test(currentPath);
  const shouldShowSplash = !splashDone
    && !isQuizDeepLink
    && !isLeadMagnetAuthRoute
    && !isLoginRoute
    && !isPlayerCardDeepLink;

  useEffect(() => {
    if (shouldShowSplash || !Capacitor.isNativePlatform()) return;
    const start = performance.getEntriesByName("playr1:startup-start", "mark")[0]?.startTime;
    if (start === undefined) return;
    const elapsedMs = performance.now() - start;
    console.info(
      `Native startup usable screen: ${Math.round(elapsedMs)}ms (target: under 1500ms)`,
    );
    performance.clearMarks("playr1:startup-start");
  }, [shouldShowSplash]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      notificationTimeZoneSync.current = null;
      return;
    }

    const syncTimeZone = () => {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const syncKey = `${user.id}:${timeZone}`;
      if (notificationTimeZoneSync.current === syncKey) return;
      notificationTimeZoneSync.current = syncKey;
      apiRequest("PATCH", "/api/notifications/preferences", { timeZone }).catch(() => {
        if (notificationTimeZoneSync.current === syncKey) notificationTimeZoneSync.current = null;
      });
    };

    syncTimeZone();
    window.addEventListener("focus", syncTimeZone);
    const onVisibilityChange = () => {
      if (!document.hidden) syncTimeZone();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", syncTimeZone);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (
      !Capacitor.isNativePlatform() ||
      !isAuthenticated ||
      !user?.id ||
      !["/", "/hub"].includes(currentPath)
    ) return;

    const checkKey = `${user.id}:${currentPath}`;
    if (leadMagnetResumeCheck.current === checkKey) return;
    leadMagnetResumeCheck.current = checkKey;
    let cancelled = false;

    apiRequest("GET", "/api/lead-magnets/latest")
      .then((response) => response.json())
      .then((payload: { submission?: { clientSubmissionId: string; leadMagnetId: string } | null }) => {
        const submission = payload?.submission;
        if (!submission || cancelled) return;
        const seenKey = `playr1_app_lead_magnet_seen:${user.id}`;
        if (localStorage.getItem(seenKey) === submission.clientSubmissionId) return;
        localStorage.setItem(seenKey, submission.clientSubmissionId);
        navigate(`/lead-magnets/${submission.leadMagnetId}?resume=app`);
      })
      .catch((error) => {
        console.error("Could not check for a saved lead-magnet result:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [currentPath, isAuthenticated, navigate, user?.id]);

  if (isLeadMagnetDeepLink) {
    const leadMagnetContent = (
      <SetupFlowGuard>
        <LeadMagnets />
      </SetupFlowGuard>
    );
    return isAuthenticated && Capacitor.isNativePlatform()
      ? <AuthenticatedLayout>{leadMagnetContent}</AuthenticatedLayout>
      : <Suspense fallback={<LoadingScreen />}>{leadMagnetContent}</Suspense>;
  }

  if (shouldShowSplash) {
    return (
      <SplashScreen
        onComplete={() => setSplashDone(true)}
      />
    );
  }

  return (
    <Switch>
      <Route path="/player/:slug/card">{() => <Suspense fallback={<LoadingScreen />}><PlayerCardPublic /></Suspense>}</Route>
      <Route path="/player/:slug">{(params) => <Redirect to={`/player/${encodeURIComponent(params.slug)}/card`} />}</Route>
      <Route path="/t/:id">{() => <Suspense fallback={<LoadingScreen />}><TrainerPublic /></Suspense>}</Route>
      <Route path="/teams/:slug">{() => <Suspense fallback={<LoadingScreen />}><TeamProfile /></Suspense>}</Route>
      <Route path="/leagues/:slug">{() => <Suspense fallback={<LoadingScreen />}><LeagueProfile /></Suspense>}</Route>
      <Route path="/auth">{() => {
        const authParams = new URLSearchParams(window.location.search);
        if (isAuthenticated) return <Redirect to={authParams.get("returnTo")?.startsWith("/") ? authParams.get("returnTo")! : "/"} />;
        return <AuthPage />;
      }}</Route>
      <Route path="/app-setup">{() => <Redirect to={isAuthenticated ? "/" : "/auth"} />}</Route>
      <Route path="/quiz/:quizId" component={MicroQuizPage} />
      <Route path="/quiz" component={MicroQuizPage} />
      <Route path="/assessment">{() => isAuthenticated
        ? <SetupFlowGuard><WelcomePage authenticatedMode /></SetupFlowGuard>
        : <Redirect to="/auth?returnTo=/assessment" />}</Route>
      <Route path="/welcome">{() => <Redirect to={isAuthenticated ? "/" : "/auth"} />}</Route>
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/support" component={Support} />
      <Route path="/finder">{() => <Redirect to="/teams" />}</Route>
      <Route path="/parent-invite/:code" component={ParentInvite} />
      <Route path="/events">{() => isAuthenticated
        ? <SetupAwareLayout><Events /></SetupAwareLayout>
        : <Suspense fallback={<LoadingScreen />}><Events /></Suspense>}</Route>
      <Route path="/events/:slug">{() => isAuthenticated
        ? <SetupAwareLayout><EventDetail /></SetupAwareLayout>
        : <Suspense fallback={<LoadingScreen />}><EventDetail /></Suspense>}</Route>
      <Route path="/compete/challenges/:slug">{() => isAuthenticated
        ? <SetupAwareLayout><StatChallengePage /></SetupAwareLayout>
        : <Suspense fallback={<LoadingScreen />}><StatChallengePage /></Suspense>}</Route>
      <Route path="/streak-challenges/:slug">{() => isAuthenticated
        ? <SetupAwareLayout><StreakChallengePage /></SetupAwareLayout>
        : <Suspense fallback={<LoadingScreen />}><StreakChallengePage /></Suspense>}</Route>
      <Route>
        {() => {
          if (!isAuthenticated) {
            return <Redirect to="/auth" />;
          }
          return (
            <SetupAwareLayout>
              <Switch>
                <Route path="/" component={HomeRedirect} />
                <Route path="/onboarding-profile" component={OnboardingProfileSetupPage} />
                <Route path="/welcome-video" component={WelcomeTrailerPage} />
                <Route path="/drills" component={Drills} />
                <Route path="/drill/:id" component={DrillPage} />
                <Route path="/programs">{() => <Redirect to="/courses" />}</Route>
                <Route path="/courses" component={Courses} />
                <Route path="/programs/:id/edit" component={ProgramEditor} />
                <Route path="/programs/:slug/today" component={ProgramToday} />
                <Route path="/programs/:slug" component={ProgramDetail} />
                <Route path="/courses/:slug/lead-magnet" component={CourseLeadMagnet} />
                <Route path="/courses/:slug/today" component={ProgramToday} />
                <Route path="/courses/:slug" component={ProgramDetail} />
                <Route path="/admin/events/:id/edit">{() => <AdminRoute><EventEditor /></AdminRoute>}</Route>
                <Route path="/log" component={TrainingLog} />
                <Route path="/challenges" component={ChallengesPage} />
                <Route path="/shooting-tracker" component={ShootingTracker} />
                <Route path="/videos" component={Videos} />
                <Route path="/career">{() => <Redirect to="/profile-hub" />}</Route>
                <Route path="/career-stats" component={CareerStatsPage} />
                <Route path="/my-season" component={MySeason} />
                <Route path="/development" component={Development} />
                <Route path="/profile/edit" component={PlayerProfile} />
                <Route path="/profile">{() => <Redirect to="/profile-hub" />}</Route>
                <Route path="/welcome-workout" component={WelcomeWorkout} />
                <Route path="/workout-library" component={WorkoutLibraryPage} />
                <Route path="/trophy-room" component={TrophyRoom} />
                <Route path="/subscription" component={SubscriptionPage} />
                <Route path="/settings">{() => <Suspense fallback={<LoadingScreen />}><SettingsPage /></Suspense>}</Route>
                <Route path="/admin/onboarding-preview">{() => <AdminRoute><OnboardingPreview /></AdminRoute>}</Route>
                <Route path="/admin/brand-principles">{() => <AdminRoute><AdminBrandPrinciples /></AdminRoute>}</Route>
                <Route path="/admin/drill-tags">{() => <AdminRoute><Suspense fallback={<LoadingScreen />}><AdminDrillTags /></Suspense></AdminRoute>}</Route>
                <Route path="/admin/drill-tags/ball-handling-basics">{() => <AdminRoute><Suspense fallback={<LoadingScreen />}><AdminBallHandlingBasics /></Suspense></AdminRoute>}</Route>
                <Route path="/admin/drill-tags/ball-handling-combo-moves">{() => <AdminRoute><Suspense fallback={<LoadingScreen />}><AdminBallHandlingBasics /></Suspense></AdminRoute>}</Route>
                <Route path="/admin/support-messages">{() => <AdminRoute><AdminSupportMessages /></AdminRoute>}</Route>
                <Route path="/admin/shooting-cohort">{() => <AdminRoute><AdminShootingCohortPage /></AdminRoute>}</Route>
                <Route path="/admin/community-3-pointers">{() => <AdminRoute><AdminCommunity3PointersPage /></AdminRoute>}</Route>
                <Route path="/shooting-cohort" component={ShootingCohort} />
                <Route path="/shooting-confidence" component={ShootingConfidencePage} />
                <Route path="/admin/notification-lab">{() => <AdminRoute><Suspense fallback={<LoadingScreen />}><NotificationLab /></Suspense></AdminRoute>}</Route>
                <Route path="/admin">{() => <AdminRoute />}</Route>
                <Route path="/coach" component={CoachRedirect} />
                <Route path="/trainer">{() => <TrainerGuard><TrainerDashboard /></TrainerGuard>}</Route>
                <Route path="/trainer/roster/:playerId">{() => <TrainerGuard><TrainerPlayerDetail /></TrainerGuard>}</Route>
                <Route path="/trainer/roster">{() => <TrainerGuard><TrainerRoster /></TrainerGuard>}</Route>
                <Route path="/trainer/drills">{() => <TrainerGuard><TrainerDrills /></TrainerGuard>}</Route>
                <Route path="/trainer/logs">{() => <TrainerGuard><TrainerLogs /></TrainerGuard>}</Route>
                <Route path="/trainer/chat">{() => <TrainerGuard><TrainerChat /></TrainerGuard>}</Route>
                <Route path="/trainer/videos">{() => <Redirect to="/trainer/drills?tab=videos" />}</Route>
                <Route path="/trainer/progress">{() => <TrainerGuard><TrainerProgress /></TrainerGuard>}</Route>
                <Route path="/trainer/profile">{() => <TrainerGuard><TrainerProfile /></TrainerGuard>}</Route>
                <Route path="/trainer/schedule">{() => <TrainerGuard><TrainerSchedule /></TrainerGuard>}</Route>
                <Route path="/trainer/evaluations">{() => <TrainerGuard><TrainerEvaluations /></TrainerGuard>}</Route>
                <Route path="/trainer/programs">{() => <TrainerGuard><TrainerPrograms /></TrainerGuard>}</Route>
                <Route path="/teams" component={Finder} />
                <Route path="/connect">{() => <Redirect to="/community?tab=players" />}</Route>
                <Route path="/challenge-history" component={ChallengeHistory} />
                <Route path="/journal" component={Journal} />
                <Route path="/coach-p" component={CoachP} />
                <Route path="/custom-workouts" component={CustomWorkouts} />
                <Route path="/game-day" component={GameDay} />
                <Route path="/hub" component={Hub} />
                <Route path="/progress/customize" component={HubStatCustomize} />
                <Route path="/journey" component={Journey} />
                <Route path="/community" component={CommunityPage} />
                <Route path="/community/friends">{() => <Redirect to="/community?tab=activity" />}</Route>
                <Route path="/community/challenges">{() => <Redirect to="/community?tab=challenges" />}</Route>
                <Route path="/community/find-players">{() => <Redirect to="/community?tab=players" />}</Route>
                <Route path="/profile-hub" component={ProfileHubPage} />
                <Route path="/streaks" component={StreaksPage} />
                <Route path="/archetypes" component={Archetypes} />
                <Route path="/my-archetype"><Redirect to="/archetypes?tab=identity" /></Route>
                <Route path="/my-goal" component={MyGoal} />
                <Route path="/feedback" component={FeedbackPage} />
                <Route path="/contact" component={SupportMessages} />
                <Route path="/my-trainer" component={MyTrainer} />
                <Route path="/parent" component={ParentDashboard} />
                <Route path="/find-trainer">{() => <Redirect to="/my-trainer" />}</Route>
                <Route path="/my-sessions">{() => <Redirect to="/my-trainer" />}</Route>
                <Route path="/my-evaluations">{() => <Redirect to="/my-trainer" />}</Route>
                <Route path="/trainer/players">{() => <Redirect to="/trainer/roster" />}</Route>
                <Route path="/trainer/assignments">{() => <Redirect to="/trainer/drills" />}</Route>
                <Route path="/trainer/invite">{() => <Redirect to="/trainer/roster" />}</Route>
                <Route path="/dashboard" component={Dashboard} />
                <Route path="/progress" component={Dashboard} />
                <Route component={NotFound} />
              </Switch>
            </SetupAwareLayout>
          );
        }}
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="playr1-theme">
        <TooltipProvider>
          <Toaster />
          <NativeOAuthCallbackHandler />
          <ProUpgradeProvider>
            <RoleProvider>
              <AdminAppModeProvider>
                <Router />
              </AdminAppModeProvider>
            </RoleProvider>
          </ProUpgradeProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
