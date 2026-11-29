import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Activity, ArrowRight, ArrowUp, BadgeCheck, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp,
  ClipboardList, Clock3, Dumbbell, FileVideo, Film, Loader2, LockKeyhole, MessageCircle, Send,
  ShieldCheck, Target, Trophy, Upload, Users, X,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmojiPicker } from "@/components/emoji-picker";
import { ShootingCohortVideos } from "@/components/shooting-cohort-videos";
import { ShootingCohortPrivateChat } from "@/components/shooting-cohort-private-chat";
import { WorkoutLibraryBrowser, type WorkoutLibraryItem } from "@/components/workout-library-browser";
import { CohortDashboard, type CohortDashboardSection } from "@/components/cohort/cohort-dashboard";
import workoutOneCover from "@/assets/onboarding-workout-covers/workout-1-cover-cropped.png";
import workoutTwoCover from "@/assets/onboarding-workout-covers/workout-2-cover-cropped.png";
import workoutThreeCover from "@/assets/onboarding-workout-covers/workout-3-cover-cropped.png";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useUpload } from "@/hooks/use-upload";
import { getObjectUrl } from "@/lib/queryClient";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DAY_TWO_RANGE_WORKOUT_ID } from "@/lib/day-two-workout-art";
import { DAY_THREE_VOLUME_WORKOUT_ID } from "@/lib/day-three-workout-art";
import type { Drill } from "@shared/schema";
import { DAY_FIVE_GAME_LIKE_WORKOUT_ID } from "@shared/onboarding-workout-ids";
import {
  getAssessmentTotals,
  getShootingCohortYouTubeVideoId,
  SHOOTING_COHORT_FOCUS_AREAS,
  SHOOTING_COHORT_FOCUS_LABELS,
  type ShootingCohortApplicationAnswers,
  type ShootingCohortAssessmentInput,
} from "@shared/shooting-cohort";
import {
  useRespondToShootingCohortInvitation,
  useSendShootingCohortMessage,
  useShootingCohortMessagesQuery,
  useShootingCohortQuery,
  useSubmitShootingCohortApplication,
  useUpdateShootingCohortApplication,
  type ShootingCohortAssessmentRecord,
  type ShootingCohortSettings,
} from "@/lib/shooting-cohort-api";

const practiceDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const spotLocations = [
  ["leftCorner", "Left corner"], ["leftWing", "Left wing"], ["top", "Top"],
  ["rightWing", "Right wing"], ["rightCorner", "Right corner"],
] as const;
const dribbleLocations = [["left", "Left"], ["center", "Center"], ["right", "Right"]] as const;

type ApplicationDraft = {
  fullName: string;
  age: string;
  gradeLevel: string;
  teams: ShootingCohortApplicationAnswers["teams"];
  positions: ShootingCohortApplicationAnswers["positions"];
  trainingFrequency: string;
  trainingFrequencyUnit: ShootingCohortApplicationAnswers["trainingFrequencyUnit"];
  practiceDays: ShootingCohortApplicationAnswers["practiceDays"];
  sessionMinutes: string;
  hoopAccess: ShootingCohortApplicationAnswers["hoopAccess"] | "";
  weeklyShots: string;
  focusAreas: ShootingCohortApplicationAnswers["focusAreas"];
  nextTrainingAt: string;
  shootingFocus: string;
  livesInGeorgia: boolean | null;
  georgiaCity: string;
  wantsInPersonTraining: boolean | null;
  wantsVideoOrPhoneCall: boolean | null;
  currentThreePointPercent: string;
  currentThreePointContext: "" | "practice" | "game";
  goalThreePointPercent: string;
  goalThreePointContext: "" | "practice" | "game";
  currentFreeThrowPercent: string;
  currentFreeThrowContext: "" | "practice" | "game";
  goalFreeThrowPercent: string;
  goalFreeThrowContext: "" | "practice" | "game";
  basketballGoals: ShootingCohortApplicationAnswers["basketballGoals"];
  otherBasketballGoal: string;
};

function getDefaultNextTrainingAt() {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  next.setHours(17, 0, 0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}`;
}

const initialAnswers: ApplicationDraft = {
  fullName: "",
  age: "",
  gradeLevel: "",
  teams: [],
  positions: [],
  trainingFrequency: "",
  trainingFrequencyUnit: "week",
  practiceDays: [],
  sessionMinutes: "",
  hoopAccess: "",
  weeklyShots: "",
  focusAreas: [],
  nextTrainingAt: getDefaultNextTrainingAt(),
  shootingFocus: "",
  livesInGeorgia: null,
  georgiaCity: "",
  wantsInPersonTraining: null,
  wantsVideoOrPhoneCall: null,
  currentThreePointPercent: "",
  currentThreePointContext: "",
  goalThreePointPercent: "",
  goalThreePointContext: "",
  currentFreeThrowPercent: "",
  currentFreeThrowContext: "",
  goalFreeThrowPercent: "",
  goalFreeThrowContext: "",
  basketballGoals: [],
  otherBasketballGoal: "",
};

function toApplicationDraft(answers?: ShootingCohortApplicationAnswers): ApplicationDraft {
  if (!answers) return initialAnswers;
  return {
    ...initialAnswers,
    fullName: answers.fullName ?? "",
    age: answers.age == null ? "" : String(answers.age),
    gradeLevel: answers.gradeLevel ?? "",
    teams: answers.teams?.map((team) => ({ ...team })) ?? [],
    positions: answers.positions ? [...answers.positions] : [],
    trainingFrequency: answers.trainingFrequency == null ? "" : String(answers.trainingFrequency),
    trainingFrequencyUnit: answers.trainingFrequencyUnit ?? "week",
    practiceDays: answers.practiceDays ? [...answers.practiceDays] : [],
    sessionMinutes: answers.sessionMinutes == null ? "" : String(answers.sessionMinutes),
    hoopAccess: answers.hoopAccess ?? "",
    weeklyShots: answers.weeklyShots == null ? "" : String(answers.weeklyShots),
    focusAreas: answers.focusAreas ? [...answers.focusAreas] : [],
    nextTrainingAt: answers.nextTrainingAt ?? getDefaultNextTrainingAt(),
    shootingFocus: answers.shootingFocus ?? answers.goal ?? "",
    livesInGeorgia: answers.livesInGeorgia ?? null,
    georgiaCity: answers.georgiaCity ?? "",
    wantsInPersonTraining: answers.wantsInPersonTraining ?? null,
    wantsVideoOrPhoneCall: answers.wantsVideoOrPhoneCall ?? null,
    currentThreePointPercent: answers.currentThreePointPercent == null ? "" : String(answers.currentThreePointPercent),
    currentThreePointContext: answers.currentThreePointContext ?? "",
    goalThreePointPercent: answers.goalThreePointPercent == null ? "" : String(answers.goalThreePointPercent),
    goalThreePointContext: answers.goalThreePointContext ?? "",
    currentFreeThrowPercent: answers.currentFreeThrowPercent == null ? "" : String(answers.currentFreeThrowPercent),
    currentFreeThrowContext: answers.currentFreeThrowContext ?? "",
    goalFreeThrowPercent: answers.goalFreeThrowPercent == null ? "" : String(answers.goalFreeThrowPercent),
    goalFreeThrowContext: answers.goalFreeThrowContext ?? "",
    basketballGoals: answers.basketballGoals ? [...answers.basketballGoals] : [],
    otherBasketballGoal: answers.otherBasketballGoal ?? "",
  };
}

const statusCopy: Record<string, { label: string; detail: string; tone: string }> = {
  needs_review: { label: "Under review", detail: "A PLAYR1 admin is reviewing your application. Your portal will update when its status changes.", tone: "border-orange-300/25 bg-orange-300/[0.08] text-orange-100" },
  waitlisted: { label: "On the waitlist", detail: "The Founder invites players in application order when a place opens. Your portal will update if you’re invited.", tone: "border-amber-300/20 bg-amber-300/[0.07] text-amber-100" },
  invited: { label: "Your seat is held", detail: "An invitation is waiting for you. Accept to join, or decline to release your place.", tone: "border-orange-300/25 bg-orange-300/[0.08] text-orange-100" },
  withdrawn: { label: "Application withdrawn", detail: "This application is no longer active.", tone: "border-zinc-700 bg-zinc-900 text-zinc-300" },
  declined: { label: "Invitation declined", detail: "Your invitation was declined and the reserved seat released.", tone: "border-zinc-700 bg-zinc-900 text-zinc-300" },
  removed: { label: "Membership ended", detail: "This application is no longer active.", tone: "border-zinc-700 bg-zinc-900 text-zinc-300" },
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function AssessmentCard({ assessment, index }: { assessment: ShootingCohortAssessmentRecord; index: number }) {
  const totals = getAssessmentTotals({
    freeThrowsMade: assessment.freeThrowsMade,
    threePointResults: assessment.threePointResults ?? emptyFiveSpotResults,
    midRangeResults: assessment.midRangeResults ?? emptyFiveSpotResults,
  });
  return (
    <article className="rounded-2xl border border-[#41372d] bg-[#181511] p-4 sm:p-5" data-testid={`cohort-assessment-${assessment.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#d4a47a]">{assessment.type === "baseline" ? "Baseline" : `Retest ${index}`}</p>
          <p className="mt-1 text-sm text-[#9d9387]">{formatDate(assessment.createdAt)}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-4 border-t border-[#342c24] pt-4 sm:grid-cols-3">
        <div>
          <ResultGroup title="Three-pointers" made={totals.threePoint.made} attempted={totals.threePoint.attempted} />
          <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
            {spotLocations.map(([key, label]) => <ResultLine key={key} label={label} value={`${assessment.threePointResults?.[key] ?? 0}/20`} />)}
          </div>
        </div>
        <div>
          <ResultGroup title="Mid-range pull-ups" made={totals.midRange.made} attempted={totals.midRange.attempted} />
          <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
            {spotLocations.map(([key, label]) => <ResultLine key={key} label={label} value={`${assessment.midRangeResults?.[key] ?? 0}/8`} />)}
          </div>
        </div>
        <div><ResultGroup title="Free throws" made={totals.freeThrows.made} attempted={totals.freeThrows.attempted} /><p className="mt-2 text-[10px] text-[#877b6e]">{totals.freeThrows.percent}%</p></div>
      </div>
      {assessment.notes && <p className="mt-4 border-t border-[#342c24] pt-3 text-sm leading-6 text-[#b8ab9c]">{assessment.notes}</p>}
    </article>
  );
}

const emptyFiveSpotResults = { leftCorner: 0, leftWing: 0, top: 0, rightWing: 0, rightCorner: 0 };

function ResultGroup({ title, made, attempted }: { title: string; made: number; attempted: number }) {
  return <div className="flex items-baseline justify-between gap-2"><span className="text-xs text-[#c9bba9]">{title}</span><span className="font-mono text-xs font-bold text-[#f0a05c]">{made}<span className="text-[#75695c]">/{attempted}</span></span></div>;
}

function ResultLine({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-2 text-[10px] text-[#877b6e]"><span>{label}</span><span className="font-mono text-[#b8ab9c]">{value}</span></div>;
}

function AssessmentCountField({ label, value, max, onChange }: {
  label: string;
  value: string;
  max: number;
  onChange: (next: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 border-b border-[#342c24] py-2 last:border-0">
      <span className="text-sm text-[#c9bba9]">{label} <span className="font-mono text-[10px] text-[#74695d]">/{max}</span></span>
      <Input
        aria-label={`${label} makes`}
        type="number"
        inputMode="numeric"
        step="1"
        min="0"
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-[78px] border-[#493e32] bg-[#100e0b] text-center font-mono text-[#fff1de]"
      />
    </label>
  );
}

function AssessmentForm({ type, pending, onCancel, onSubmit }: {
  type: "baseline" | "retest";
  pending: boolean;
  onCancel: () => void;
  onSubmit: (value: ShootingCohortAssessmentInput) => void;
}) {
  const [freeThrowsMade, setFreeThrowsMade] = useState("");
  const [threePoint, setThreePoint] = useState<Record<string, string>>({});
  const [midRange, setMidRange] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const allEntered = freeThrowsMade !== "" &&
    spotLocations.every(([key]) => threePoint[key] !== undefined && threePoint[key] !== "") &&
    spotLocations.every(([key]) => midRange[key] !== undefined && midRange[key] !== "");
  const valid = allEntered &&
    Number.isInteger(Number(freeThrowsMade)) && Number(freeThrowsMade) >= 0 && Number(freeThrowsMade) <= 50 &&
    spotLocations.every(([key]) => Number.isInteger(Number(threePoint[key])) && Number(threePoint[key]) >= 0 && Number(threePoint[key]) <= 20) &&
    spotLocations.every(([key]) => Number.isInteger(Number(midRange[key])) && Number(midRange[key]) >= 0 && Number(midRange[key]) <= 8);
  const save = () => {
    if (!valid) return;
    onSubmit({
      type,
      freeThrowsMade: Number(freeThrowsMade),
      threePointResults: Object.fromEntries(spotLocations.map(([key]) => [key, Number(threePoint[key])])) as ShootingCohortAssessmentInput["threePointResults"],
      midRangeResults: Object.fromEntries(spotLocations.map(([key]) => [key, Number(midRange[key])])) as ShootingCohortAssessmentInput["midRangeResults"],
      notes: notes.trim(),
    });
  };
  return (
    <section className="rounded-[22px] border border-primary/40 bg-[#211810] p-4 sm:p-6" aria-label={`${type} assessment form`}>
      <div className="flex items-start justify-between gap-4">
        <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e89a5a]">Shooting check-in</p><h3 className="mt-1 font-heading text-2xl uppercase text-[#fff1de]">{type === "baseline" ? "Set your baseline" : "Log a retest"}</h3></div>
        <button type="button" onClick={onCancel} aria-label="Close assessment form" className="rounded-full p-2 text-[#9c8d7b] transition hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a99b89]">Record 100 threes (20 at each spot), 40 mid-range pull-ups (8 at each spot), and 50 free throws. Results are visible only to you and cohort admins.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#3e3329] bg-[#17120e] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#d2c2ae]">Free throws · 50 attempts</p>
          <div className="mt-2"><AssessmentCountField label="Free throws made" value={freeThrowsMade} max={50} onChange={setFreeThrowsMade} /></div>
        </div>
        <div className="rounded-xl border border-[#3e3329] bg-[#17120e] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#d2c2ae]">Three-pointers · 20 attempts at each spot</p>
          <div className="mt-2">{spotLocations.map(([key, label]) => <AssessmentCountField key={key} label={label} value={threePoint[key] ?? ""} max={20} onChange={(next) => setThreePoint((current) => ({ ...current, [key]: next }))} />)}</div>
        </div>
        <div className="rounded-xl border border-[#3e3329] bg-[#17120e] p-4 sm:col-span-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#d2c2ae]">Mid-range pull-ups · 8 attempts at each spot</p>
          <div className="mt-2 grid gap-x-6 sm:grid-cols-2">{spotLocations.map(([key, label]) => <AssessmentCountField key={key} label={label} value={midRange[key] ?? ""} max={8} onChange={(next) => setMidRange((current) => ({ ...current, [key]: next }))} />)}</div>
        </div>
        <div className="space-y-2 sm:col-span-2"><Label className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#d2c2ae]">Notes <span className="font-normal normal-case tracking-normal text-[#837668]">optional</span></Label><Textarea maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What felt different today?" className="min-h-20 border-[#493e32] bg-[#100e0b] text-[#f3e6d5] placeholder:text-[#675d51]" /></div>
      </div>
      {!allEntered && <p className="mt-3 text-xs text-[#d4a47a]">Enter makes for all five spots and free throws to save the full baseline.</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={onCancel} className="text-[#a99b89] hover:text-white">Cancel</Button><Button onClick={save} disabled={!valid || pending} className="bg-primary font-bold text-black hover:bg-primary/90">{pending ? "Saving assessment…" : "Save results"} <Check className="ml-2 h-4 w-4" /></Button></div>
    </section>
  );
}

function ApplicationForm({ onSubmit, pending, isOpen, initialAnswers, editing = false, onCancel }: {
  onSubmit: (answers: ShootingCohortApplicationAnswers) => void;
  pending: boolean;
  isOpen: boolean;
  initialAnswers?: ShootingCohortApplicationAnswers;
  editing?: boolean;
  onCancel?: () => void;
}) {
  const [answers, setAnswers] = useState<ApplicationDraft>(() => toApplicationDraft(initialAnswers));
  const positions = ["Point Guard", "Shooting Guard", "Small Forward", "Power Forward", "Center", "Combo"] as const;
  const basketballGoals = [
    ["have-fun", "Have fun"],
    ["get-better", "Get better"],
    ["play-varsity", "Play varsity"],
    ["make-team", "Make a team"],
    ["play-college", "Play in college"],
    ["other", "Other"],
  ] as const;
  const toggleDay = (day: typeof practiceDays[number]) => setAnswers((current) => ({
    ...current,
    practiceDays: current.practiceDays.includes(day) ? current.practiceDays.filter((item) => item !== day) : [...current.practiceDays, day],
  }));
  const togglePosition = (position: typeof positions[number]) => setAnswers((current) => ({
    ...current,
    positions: current.positions.includes(position)
      ? current.positions.filter((item) => item !== position)
      : current.positions.length < 3 ? [...current.positions, position] : current.positions,
  }));
  const toggleFocus = (focus: typeof SHOOTING_COHORT_FOCUS_AREAS[number]) => setAnswers((current) => ({
    ...current,
    focusAreas: current.focusAreas.includes(focus)
      ? current.focusAreas.filter((item) => item !== focus)
      : current.focusAreas.length < 2 ? [...current.focusAreas, focus] : current.focusAreas,
  }));
  const toggleBasketballGoal = (goal: ShootingCohortApplicationAnswers["basketballGoals"][number]) => setAnswers((current) => ({
    ...current,
    basketballGoals: current.basketballGoals.includes(goal)
      ? current.basketballGoals.filter((item) => item !== goal)
      : [...current.basketballGoals, goal],
  }));
  const updateTeam = (index: number, key: "name" | "role", value: string) => setAnswers((current) => ({
    ...current,
    teams: current.teams.map((team, teamIndex) => teamIndex === index ? { ...team, [key]: value } : team),
  }));
  const addTeam = () => setAnswers((current) => current.teams.length >= 8
    ? current
    : { ...current, teams: [...current.teams, { name: "", role: "" }] });
  const removeTeam = (index: number) => setAnswers((current) => ({
    ...current,
    teams: current.teams.filter((_, teamIndex) => teamIndex !== index),
  }));
  const validPercent = (value: string) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100);
  const percentNeedsContext = (value: string, context: string) => value === "" || context !== "";
  const completeTeams = answers.teams.every((team) => team.name.trim() && team.role.trim());
  const canSubmit = answers.fullName.trim().length > 0 &&
    Number.isInteger(Number(answers.age)) && Number(answers.age) >= 0 && Number(answers.age) <= 120 &&
    answers.gradeLevel.trim().length > 0 &&
    completeTeams &&
    answers.positions.length > 0 &&
    Number.isInteger(Number(answers.trainingFrequency)) && Number(answers.trainingFrequency) >= 1 && Number(answers.trainingFrequency) <= 99 &&
    answers.practiceDays.length > 0 &&
    answers.sessionMinutes !== "" &&
    Boolean(answers.nextTrainingAt) &&
    answers.hoopAccess !== "" &&
    answers.weeklyShots !== "" &&
    Number.isInteger(Number(answers.weeklyShots)) &&
    Number(answers.weeklyShots) >= 0 &&
    Number(answers.weeklyShots) <= 10000 &&
    answers.focusAreas.length > 0 &&
    answers.shootingFocus.trim().length >= 8 &&
    answers.livesInGeorgia !== null &&
    (!answers.livesInGeorgia || (answers.georgiaCity.trim().length > 0 && answers.wantsInPersonTraining !== null)) &&
    (answers.livesInGeorgia || answers.wantsVideoOrPhoneCall !== null) &&
    answers.basketballGoals.length > 0 &&
    (!answers.basketballGoals.includes("other") || answers.otherBasketballGoal.trim().length > 0) &&
    validPercent(answers.currentThreePointPercent) &&
    validPercent(answers.goalThreePointPercent) &&
    validPercent(answers.currentFreeThrowPercent) &&
    validPercent(answers.goalFreeThrowPercent) &&
    percentNeedsContext(answers.currentThreePointPercent, answers.currentThreePointContext) &&
    percentNeedsContext(answers.goalThreePointPercent, answers.goalThreePointContext) &&
    percentNeedsContext(answers.currentFreeThrowPercent, answers.currentFreeThrowContext) &&
    percentNeedsContext(answers.goalFreeThrowPercent, answers.goalFreeThrowContext);
  const pillInputClass = "auth-pill-input h-[58px] w-full min-w-0 px-5 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] outline-none focus-visible:ring-0 focus-visible:ring-offset-0";
  const labelClass = "text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]";
  const choiceClass = (selected: boolean) => `rounded-full border px-4 py-2.5 text-xs font-semibold transition ${selected ? "border-primary bg-primary text-black" : "border-white/15 bg-[#0a0a0a] text-zinc-300 hover:border-orange-400/60"}`;
  const toPercent = (value: string) => value === "" ? null : Number(value);
  const toContext = (value: string) => value === "" ? null : value as "practice" | "game";
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      fullName: answers.fullName.trim(),
      age: Number(answers.age),
      gradeLevel: answers.gradeLevel.trim(),
      teams: answers.teams.map((team) => ({ name: team.name.trim(), role: team.role.trim() })),
      positions: answers.positions,
      trainingFrequency: Number(answers.trainingFrequency),
      trainingFrequencyUnit: answers.trainingFrequencyUnit,
      practiceDays: answers.practiceDays,
      sessionMinutes: Number(answers.sessionMinutes),
      nextTrainingAt: answers.nextTrainingAt,
      hoopAccess: answers.hoopAccess as ShootingCohortApplicationAnswers["hoopAccess"],
      weeklyShots: Number(answers.weeklyShots),
      focusAreas: answers.focusAreas,
      shootingFocus: answers.shootingFocus.trim(),
      livesInGeorgia: answers.livesInGeorgia as boolean,
      georgiaCity: answers.georgiaCity.trim(),
      wantsInPersonTraining: answers.livesInGeorgia ? answers.wantsInPersonTraining : null,
      wantsVideoOrPhoneCall: answers.livesInGeorgia ? null : answers.wantsVideoOrPhoneCall,
      currentThreePointPercent: toPercent(answers.currentThreePointPercent),
      currentThreePointContext: toContext(answers.currentThreePointContext),
      goalThreePointPercent: toPercent(answers.goalThreePointPercent),
      goalThreePointContext: toContext(answers.goalThreePointContext),
      currentFreeThrowPercent: toPercent(answers.currentFreeThrowPercent),
      currentFreeThrowContext: toContext(answers.currentFreeThrowContext),
      goalFreeThrowPercent: toPercent(answers.goalFreeThrowPercent),
      goalFreeThrowContext: toContext(answers.goalFreeThrowContext),
      basketballGoals: answers.basketballGoals,
      otherBasketballGoal: answers.otherBasketballGoal.trim(),
      ...(initialAnswers?.confidence == null ? {} : { confidence: initialAnswers.confidence }),
      ...(initialAnswers?.goal ? { goal: initialAnswers.goal } : {}),
      ...(initialAnswers?.currentRoutine ? { currentRoutine: initialAnswers.currentRoutine } : {}),
    });
  };
  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-3xl bg-black text-[#f5f2eb]" aria-label="Shooting Cohort application">
      <header className="mb-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-orange-400">{editing ? "Your cohort profile" : "Shooting Cohort application"}</p>
        <h2 className="mt-2 font-heading text-3xl uppercase leading-none sm:text-4xl">{editing ? "Update your application" : "Tell us about your game"}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">{editing ? "Keep your player, training, and shooting details current. Saving changes will not alter your cohort status." : "Your answers help the Founder tailor workouts, shooting feedback, and optional conversations to you."}</p>
      </header>

      <div className="space-y-10">
        <section className="space-y-5" aria-labelledby="cohort-application-player">
          <h3 id="cohort-application-player" className="border-b border-white/10 pb-2 font-heading text-xl uppercase tracking-wide">Player</h3>
          <label className={`grid gap-2 ${labelClass}`}>Name
            <Input required autoComplete="name" value={answers.fullName} onChange={(event) => setAnswers({ ...answers, fullName: event.target.value })} placeholder="Your name" className={pillInputClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`grid gap-2 ${labelClass}`}>Age
              <Input required type="number" min="0" max="120" value={answers.age} onChange={(event) => setAnswers({ ...answers, age: event.target.value })} placeholder="Age" className={`${pillInputClass} text-center`} />
            </label>
            <label className={`grid gap-2 ${labelClass}`}>Grade level
              <Input required value={answers.gradeLevel} onChange={(event) => setAnswers({ ...answers, gradeLevel: event.target.value })} placeholder="e.g. 10th grade, college" className={pillInputClass} />
            </label>
          </div>
          <fieldset className="space-y-3">
            <legend className={labelClass}>What position do you play? <span className="text-zinc-500">Choose up to 3</span></legend>
            <div className="flex flex-wrap gap-2">{positions.map((position) => <button key={position} type="button" aria-pressed={answers.positions.includes(position)} onClick={() => togglePosition(position)} className={choiceClass(answers.positions.includes(position))}>{position}</button>)}</div>
          </fieldset>
          <fieldset className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className={labelClass}>Teams and your role on each</legend>
              <button type="button" onClick={addTeam} disabled={answers.teams.length >= 8} className="text-xs font-semibold text-orange-300 hover:text-orange-200 disabled:opacity-40">+ Add a team</button>
            </div>
            {answers.teams.length === 0
              ? <p className="text-xs text-zinc-500">Optional · Add current or previous teams if applicable.</p>
              : <div className="space-y-3">{answers.teams.map((team, index) => (
                <div key={index} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <Input value={team.name} onChange={(event) => updateTeam(index, "name", event.target.value)} placeholder="Team name" aria-label={`Team ${index + 1} name`} className={pillInputClass} />
                  <Input value={team.role} onChange={(event) => updateTeam(index, "role", event.target.value)} placeholder="Role on team" aria-label={`Team ${index + 1} role`} className={pillInputClass} />
                  <button type="button" onClick={() => removeTeam(index)} aria-label={`Remove team ${index + 1}`} className="h-[58px] px-4 text-xs text-zinc-500 hover:text-white">Remove</button>
                </div>
              ))}</div>}
          </fieldset>
        </section>

        <section className="space-y-5" aria-labelledby="cohort-application-training">
          <h3 id="cohort-application-training" className="border-b border-white/10 pb-2 font-heading text-xl uppercase tracking-wide">Training</h3>
          <div className="grid gap-2">
            <label htmlFor="cohort-training-frequency" className={labelClass}>How often do you train outside of practice?</label>
            <div className="grid grid-cols-[0.7fr_1.3fr] gap-3">
              <Input required id="cohort-training-frequency" type="number" min="1" max="99" value={answers.trainingFrequency} onChange={(event) => setAnswers({ ...answers, trainingFrequency: event.target.value })} placeholder="2" className={`${pillInputClass} text-center`} />
              <select value={answers.trainingFrequencyUnit} onChange={(event) => setAnswers({ ...answers, trainingFrequencyUnit: event.target.value as ApplicationDraft["trainingFrequencyUnit"] })} aria-label="Training frequency unit" className={`${pillInputClass} appearance-none bg-[#0a0a0a]`}>
                <option value="week">per week</option><option value="month">per month</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`grid gap-2 ${labelClass}`}>How long do you usually train for?
              <select required value={answers.sessionMinutes} onChange={(event) => setAnswers({ ...answers, sessionMinutes: event.target.value })} className={`${pillInputClass} appearance-none bg-[#0a0a0a]`}>
                <option value="">Choose session length</option>{[20, 30, 45, 60, 75, 90, 120].map((minute) => <option key={minute} value={minute}>{minute} minutes</option>)}
              </select>
            </label>
            <label className={`grid gap-2 ${labelClass}`}>When do you plan on training next?
              <Input required type="datetime-local" value={answers.nextTrainingAt} onChange={(event) => setAnswers({ ...answers, nextTrainingAt: event.target.value })} className={pillInputClass} />
            </label>
          </div>
          <fieldset className="space-y-3">
            <legend className={labelClass}>Which days can you usually train?</legend>
            <div className="flex flex-wrap gap-2">{practiceDays.map((day) => <button key={day} type="button" aria-pressed={answers.practiceDays.includes(day)} onClick={() => toggleDay(day)} className={choiceClass(answers.practiceDays.includes(day))}>{day.slice(0, 3)}</button>)}</div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`grid gap-2 ${labelClass}`}>Where can you shoot?
              <select required value={answers.hoopAccess} onChange={(event) => setAnswers({ ...answers, hoopAccess: event.target.value as ApplicationDraft["hoopAccess"] })} className={`${pillInputClass} appearance-none bg-[#0a0a0a]`}>
                <option value="">Choose hoop access</option><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option><option value="both">Indoor and outdoor</option><option value="limited">Limited / shared access</option>
              </select>
            </label>
            <label className={`grid gap-2 ${labelClass}`}>Approximate shots per week
              <Input required type="number" min="0" max="10000" value={answers.weeklyShots} onChange={(event) => setAnswers({ ...answers, weeklyShots: event.target.value })} placeholder="e.g. 300" className={pillInputClass} />
            </label>
          </div>
        </section>

        <section className="space-y-5" aria-labelledby="cohort-application-shooting">
          <h3 id="cohort-application-shooting" className="border-b border-white/10 pb-2 font-heading text-xl uppercase tracking-wide">Shooting</h3>
          <label className={`grid gap-2 ${labelClass}`}>What specifically do you want to improve in your shooting?
            <Textarea required minLength={8} maxLength={1000} value={answers.shootingFocus} onChange={(event) => setAnswers({ ...answers, shootingFocus: event.target.value })} placeholder="What would you most like to get better at?" className="min-h-28 rounded-[24px] border-orange-500/40 bg-[#0a0a0a] px-5 py-4 text-sm normal-case tracking-normal text-white placeholder:text-zinc-500 focus-visible:ring-orange-400" />
          </label>
          <fieldset className="space-y-3">
            <legend className={labelClass}>Choose up to two shooting areas</legend>
            <div className="flex flex-wrap gap-2">{SHOOTING_COHORT_FOCUS_AREAS.map((focus) => <button key={focus} type="button" aria-pressed={answers.focusAreas.includes(focus)} onClick={() => toggleFocus(focus)} className={choiceClass(answers.focusAreas.includes(focus))}>{SHOOTING_COHORT_FOCUS_LABELS[focus]}</button>)}</div>
          </fieldset>
          <fieldset className="space-y-4">
            <legend className={labelClass}>Do you know your current percentages or have goals in mind?</legend>
            <p className="text-xs text-zinc-500">Enter any numbers you know. Leave a field blank if you’re unsure or haven’t set a goal.</p>
            {([
              ["3-point", "currentThreePointPercent", "currentThreePointContext", "goalThreePointPercent", "goalThreePointContext"],
              ["Free throw", "currentFreeThrowPercent", "currentFreeThrowContext", "goalFreeThrowPercent", "goalFreeThrowContext"],
            ] as const).map(([label, currentKey, currentContextKey, goalKey, goalContextKey]) => (
              <div key={label} className="space-y-3 border-b border-white/10 pb-4 last:border-0">
                <h4 className="font-heading text-lg uppercase">{label}</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    ["Current", currentKey, currentContextKey],
                    ["Goal", goalKey, goalContextKey],
                  ] as const).map(([title, valueKey, contextKey]) => (
                    <div key={title} className="grid grid-cols-[minmax(0,1fr)_minmax(120px,0.75fr)] items-end gap-3">
                      <label className={`grid gap-2 ${labelClass}`}>{title} %
                        <div className="relative"><Input type="number" inputMode="decimal" min="0" max="100" step="0.1" value={answers[valueKey]} onChange={(event) => setAnswers({ ...answers, [valueKey]: event.target.value })} placeholder="Not sure yet" className={`${pillInputClass} pr-9`} /><span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500">%</span></div>
                      </label>
                      {answers[valueKey] !== "" && <label className={`grid gap-2 ${labelClass}`}>For
                        <select value={answers[contextKey]} onChange={(event) => setAnswers({ ...answers, [contextKey]: event.target.value as "practice" | "game" | "" })} className={`${pillInputClass} appearance-none bg-[#0a0a0a] px-4`}>
                          <option value="">Choose</option><option value="practice">Practice</option><option value="game">In game</option>
                        </select>
                      </label>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
        </section>

        <section className="space-y-5" aria-labelledby="cohort-application-coaching">
          <h3 id="cohort-application-coaching" className="border-b border-white/10 pb-2 font-heading text-xl uppercase tracking-wide">Coaching and goals</h3>
          <fieldset className="space-y-3">
            <legend className={labelClass}>Do you live in Georgia?</legend>
            <div className="flex gap-2">{[true, false].map((value) => <button key={String(value)} type="button" aria-pressed={answers.livesInGeorgia === value} onClick={() => setAnswers({ ...answers, livesInGeorgia: value, georgiaCity: value ? answers.georgiaCity : "", wantsInPersonTraining: value ? answers.wantsInPersonTraining : null, wantsVideoOrPhoneCall: value ? null : answers.wantsVideoOrPhoneCall })} className={choiceClass(answers.livesInGeorgia === value)}>{value ? "Yes" : "No"}</button>)}</div>
          </fieldset>
          {answers.livesInGeorgia === true && <>
            <label className={`grid gap-2 ${labelClass}`}>What city?
              <Input value={answers.georgiaCity} onChange={(event) => setAnswers({ ...answers, georgiaCity: event.target.value })} placeholder="City, Georgia" className={pillInputClass} />
            </label>
            <fieldset className="space-y-3">
              <legend className={labelClass}>Would you like to do some in-person training?</legend>
              <div className="flex gap-2">{[true, false].map((value) => <button key={String(value)} type="button" aria-pressed={answers.wantsInPersonTraining === value} onClick={() => setAnswers({ ...answers, wantsInPersonTraining: value })} className={choiceClass(answers.wantsInPersonTraining === value)}>{value ? "Yes" : "No"}</button>)}</div>
            </fieldset>
          </>}
          {answers.livesInGeorgia === false && <fieldset className="space-y-3">
            <legend className={labelClass}>Would a video meeting or phone call be helpful at any point?</legend>
            <div className="flex gap-2">{[true, false].map((value) => <button key={String(value)} type="button" aria-pressed={answers.wantsVideoOrPhoneCall === value} onClick={() => setAnswers({ ...answers, wantsVideoOrPhoneCall: value })} className={choiceClass(answers.wantsVideoOrPhoneCall === value)}>{value ? "Yes" : "No"}</button>)}</div>
          </fieldset>}
          <p className="text-xs leading-5 text-zinc-500">The Founder will send coaching videos periodically, and you can message at any time. Calls and in-person sessions are optional.</p>
          <fieldset className="space-y-3">
            <legend className={labelClass}>What is your goal in basketball?</legend>
            <div className="flex flex-wrap gap-2">{basketballGoals.map(([value, label]) => <button key={value} type="button" aria-pressed={answers.basketballGoals.includes(value)} onClick={() => toggleBasketballGoal(value)} className={choiceClass(answers.basketballGoals.includes(value))}>{label}</button>)}</div>
            {answers.basketballGoals.includes("other") && <Input value={answers.otherBasketballGoal} onChange={(event) => setAnswers({ ...answers, otherBasketballGoal: event.target.value })} placeholder="Tell us your goal" className={pillInputClass} />}
          </fieldset>
        </section>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-5 text-zinc-500">{editing ? "Only your application answers change. Your cohort status stays the same." : "Your application details are private to the player and cohort admins."}</p>
          <div className="flex flex-wrap justify-end gap-2">
            {onCancel && <Button type="button" variant="ghost" onClick={onCancel} className="text-zinc-400 hover:text-white">Cancel</Button>}
            <Button type="submit" disabled={!canSubmit || (!editing && !isOpen) || pending} className="h-[54px] shrink-0 rounded-full bg-primary px-6 font-bold text-black hover:bg-primary/90">{pending ? (editing ? "Saving application…" : "Sending application…") : (editing ? "Save application" : "Apply to the cohort")} <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function MemberChat({
  isAdmin = false,
  activeChannel = "group",
  onChannelChange,
}: {
  isAdmin?: boolean;
  activeChannel?: "group" | "founder";
  onChannelChange?: (channel: "group" | "founder") => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const query = useShootingCohortMessagesQuery(isAdmin || activeChannel === "group");
  const sendMessage = useSendShootingCohortMessage();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const messages = query.data ?? [];
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);
  const send = async () => {
    const content = text.trim();
    if (!content || sendMessage.isPending) return;
    try {
      await sendMessage.mutateAsync(content);
      setText("");
    } catch (error) {
      toast({ title: "Message not sent", description: error instanceof Error ? error.message : "Try again.", variant: "destructive" });
    }
  };

  if (!isAdmin) {
    const latestGroupMessage = messages[messages.length - 1];
    return (
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-950/80 p-4 shadow-[0_18px_60px_rgba(0,0,0,0.28)] sm:p-6" aria-label="Shooting Cohort messages">
        <header className="mb-5 border-b border-white/[0.06] pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-orange-300/80">Stay close to the work</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Conversations</h2>
              <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">The group room is shared with active cohort members. Your direct thread stays private between you and the Founder.</p>
            </div>
          </div>
        </header>

        <div className="grid overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40 md:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="border-b border-zinc-800 p-3 md:border-b-0 md:border-r" aria-label="Choose a conversation">
            <p className="px-3 pb-2 pt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-zinc-600">Your conversations</p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-1">
              <button
                type="button"
                aria-pressed={activeChannel === "group"}
                onClick={() => onChannelChange?.("group")}
                className={`flex min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 ${activeChannel === "group" ? "border-orange-400/20 bg-orange-500/[0.07]" : "border-transparent hover:bg-white/[0.035]"}`}
                data-testid="shooting-cohort-group-channel"
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${activeChannel === "group" ? "bg-orange-500/15 text-orange-200" : "bg-zinc-800 text-zinc-400"}`}><Users className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className="truncate text-xs font-bold text-zinc-100">The shooting room</span>{activeChannel === "group" && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" />}</span>
                  <span className="mt-1 block text-[10px] text-zinc-500">Shared · active members</span>
                  <span className="mt-1.5 block truncate text-[10px] text-zinc-600">{latestGroupMessage ? `${latestGroupMessage.displayName}: ${latestGroupMessage.content}` : "Start a conversation with the cohort"}</span>
                </span>
              </button>
              <button
                type="button"
                aria-pressed={activeChannel === "founder"}
                onClick={() => onChannelChange?.("founder")}
                className={`mt-0 flex min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 ${activeChannel === "founder" ? "border-orange-400/20 bg-orange-500/[0.07]" : "border-transparent hover:bg-white/[0.035]"}`}
                data-testid="shooting-cohort-founder-channel"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-orange-300/30 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 text-zinc-950 shadow-[0_4px_14px_rgba(249,115,22,0.2)]"><MessageCircle className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className="truncate text-xs font-bold text-zinc-100">Founder</span><LockKeyhole className="h-3 w-3 shrink-0 text-orange-300/70" /></span>
                  <span className="mt-1 block text-[10px] text-zinc-500">Direct · private 1:1</span>
                  <span className="mt-1.5 block truncate text-[10px] text-zinc-600">A private conversation with the Founder</span>
                </span>
              </button>
            </div>
            <div className="mx-2 mt-4 border-t border-zinc-800 pt-3"><p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.11em] text-zinc-600"><LockKeyhole className="h-3 w-3" />Member-only conversations</p></div>
          </aside>

          <div className="flex min-h-[480px] min-w-0 flex-col bg-zinc-950/35">
            {activeChannel === "founder" ? (
              <div className="flex min-h-[480px] flex-1 flex-col p-4 sm:p-5">
                <ShootingCohortPrivateChat />
              </div>
            ) : (
              <>
                <div className="flex min-h-[66px] items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-300/30 bg-orange-500/10 text-orange-300"><Users className="h-[17px] w-[17px]" /></span>
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-zinc-100">The shooting room</p><p className="mt-0.5 truncate text-[10px] text-zinc-500">Shared cohort conversation · active members only</p></div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-orange-400/20 bg-orange-500/[0.05] px-2.5 py-1 font-mono text-[8px] font-semibold uppercase tracking-[0.1em] text-orange-200"><LockKeyhole className="h-3 w-3" />Member-only</span>
                </div>

                <div className="min-h-[260px] flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" data-testid="shooting-cohort-messages">
                  {query.isLoading ? (
                    <div className="space-y-4" aria-label="Loading cohort conversation">
                      <Skeleton className="h-14 w-3/4 rounded-2xl bg-zinc-900" />
                      <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl bg-zinc-900" />
                      <Skeleton className="h-12 w-1/2 rounded-2xl bg-zinc-900" />
                    </div>
                  ) : query.isError ? (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                      <MessageCircle className="mb-3 h-7 w-7 text-orange-400/70" />
                      <p className="text-sm text-zinc-300">The group chat could not load.</p>
                      <Button variant="ghost" onClick={() => query.refetch()} className="mt-2 text-orange-300 hover:bg-orange-500/10 hover:text-orange-200">Try again</Button>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-orange-400/20 bg-orange-500/[0.08] text-orange-300"><MessageCircle className="h-5 w-5" /></span>
                      <p className="mt-3 text-sm font-semibold text-zinc-200">Set the tone for the room.</p>
                      <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">Share a win, a question, or something you’re working through.</p>
                    </div>
                  ) : (
                    <>
                      {messages.map((message) => {
                        const isMine = message.senderId === user?.id;
                        const displayName = message.displayName || "Cohort member";
                        return isMine ? (
                          <div key={message.id} className="group flex justify-end py-1" data-testid={`shooting-cohort-message-${message.id}`} title={new Date(message.createdAt).toLocaleString()}>
                            <div className="max-w-[88%] rounded-2xl rounded-tr-md bg-gradient-to-br from-orange-400 to-orange-600 px-3.5 py-2.5 text-sm font-medium leading-[1.55] text-zinc-950 shadow-[0_8px_28px_rgba(249,115,22,0.18)]">
                              <p className="whitespace-pre-wrap break-words">{message.content}</p>
                              <p className="mt-0.5 max-h-0 overflow-hidden text-[9px] font-normal leading-normal text-orange-950/60 opacity-0 transition-all group-hover:max-h-4 group-hover:opacity-100 group-focus-within:max-h-4 group-focus-within:opacity-100">
                                {new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div key={message.id} className="group flex items-start gap-2.5 py-1" data-testid={`shooting-cohort-message-${message.id}`} title={new Date(message.createdAt).toLocaleString()}>
                            <Avatar className="mt-0.5 h-9 w-9 shrink-0 border border-orange-300/20">
                              {message.profilePhotoUrl && <AvatarImage src={getObjectUrl(message.profilePhotoUrl)} alt="" />}
                              <AvatarFallback className="bg-zinc-900 text-xs font-semibold text-orange-200">{displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 max-w-[88%] flex-1">
                              <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-orange-300/80">
                                <span className="truncate">{displayName}</span><span className="h-px w-8 bg-orange-400/30" />
                                <time className="shrink-0 font-normal tracking-normal text-zinc-600">{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                              </div>
                              <p className="whitespace-pre-wrap break-words text-sm leading-[1.55] text-zinc-200">{message.content}</p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={endRef} />
                    </>
                  )}
                </div>

                <div className="border-t border-zinc-800/80 p-3 sm:p-4">
                  <div className="relative flex min-h-[58px] items-center gap-2 rounded-full border border-orange-400/20 bg-zinc-950/95 px-3 py-2 shadow-[0_12px_44px_rgba(0,0,0,0.42),0_0_30px_rgba(249,115,22,0.08)] transition-colors focus-within:border-orange-400/45 focus-within:shadow-[0_12px_44px_rgba(0,0,0,0.42),0_0_34px_rgba(249,115,22,0.16)]">
                    <EmojiPicker onEmojiSelect={(emoji) => setText((current) => current + emoji)} />
                    <Textarea
                      value={text}
                      onChange={(event) => setText(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          void send();
                        }
                      }}
                      maxLength={2000}
                      placeholder="Add to the group conversation…"
                      className="min-h-[40px] max-h-32 resize-none rounded-none border-0 bg-transparent px-2 py-2.5 text-[15px] text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-0"
                      disabled={sendMessage.isPending}
                      aria-label="Message to shooting cohort"
                      data-testid="shooting-cohort-message-input"
                    />
                    <Button
                      onClick={() => void send()}
                      disabled={!text.trim() || sendMessage.isPending}
                      size="icon"
                      aria-label="Send group message"
                      className="h-10 w-10 shrink-0 rounded-full bg-orange-500 text-black shadow-[0_0_20px_rgba(249,115,22,0.22)] hover:bg-orange-400"
                      data-testid="shooting-cohort-message-send"
                    >
                      {sendMessage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="mt-2 text-center text-[10px] tracking-wide text-zinc-700">Enter to send · Shift + Enter for a new line</p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#46382b] bg-[#17130f]">
      <div className="flex items-center justify-between gap-3 border-b border-[#382e24] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d77e3d]/30 bg-[#d77e3d]/10 text-[#f0a367]"><MessageCircle className="h-4 w-4" /></span><div><h2 className="font-heading text-xl uppercase leading-none text-[#fff1de]">The shooting room</h2><p className="mt-1 text-[11px] text-[#8f8274]">Shared conversation · member-only</p></div></div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />Private group</span>
      </div>
      <div className="h-[310px] space-y-3 overflow-y-auto p-4 sm:h-[360px] sm:p-5">
        {query.isLoading ? <div className="space-y-3" aria-label="Loading cohort conversation"><Skeleton className="h-14 w-3/4 rounded-2xl bg-[#2a241e]" /><Skeleton className="ml-auto h-16 w-2/3 rounded-2xl bg-[#2a241e]" /><Skeleton className="h-12 w-1/2 rounded-2xl bg-[#2a241e]" /></div>
          : query.isError ? <div className="flex h-full flex-col items-center justify-center text-center"><MessageCircle className="mb-3 h-6 w-6 text-[#d78b52]" /><p className="text-sm text-[#ded0bd]">The room could not load.</p><Button variant="ghost" onClick={() => query.refetch()} className="mt-2 text-[#e79a5c]">Try again</Button></div>
            : messages.length === 0 ? <div className="flex h-full flex-col items-center justify-center text-center"><span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#4e3e2e] bg-[#211a13] text-[#d88a50]"><MessageCircle className="h-5 w-5" /></span><p className="mt-3 text-sm font-semibold text-[#e8dccb]">Set the tone for the room.</p><p className="mt-1 text-xs text-[#887c6e]">Share a win, a question, or something you’re working through.</p></div>
              : messages.map((message) => <article key={message.id} className="group max-w-[92%] rounded-2xl rounded-tl-sm border border-[#3c332a] bg-[#211c17] px-3.5 py-3 sm:max-w-[78%]"><div className="flex items-center justify-between gap-4"><p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[#e9a16a]">{message.displayName}{isAdmin && <span className="ml-2 font-normal text-[#85796b]">· {message.senderId.slice(0, 6)}</span>}</p><time className="shrink-0 font-mono text-[9px] text-[#756b60]">{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div><p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-5 text-[#e2d6c7]">{message.content}</p></article>)}
        <div ref={endRef} />
      </div>
      <div className="border-t border-[#382e24] p-3 sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-[#4b3b2b] bg-[#100e0b] p-2 focus-within:border-[#c9783e]/70">
          <Textarea value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} maxLength={2000} placeholder="Add to the conversation…" className="min-h-10 max-h-28 resize-none border-0 bg-transparent text-sm text-[#f3e6d5] placeholder:text-[#6c6256] focus-visible:ring-0" aria-label="Message to shooting cohort" />
          <Button onClick={() => void send()} disabled={!text.trim() || sendMessage.isPending} size="icon" aria-label="Send message" className="h-9 w-9 shrink-0 rounded-xl bg-primary text-black hover:bg-primary/90"><Send className="h-4 w-4" /></Button>
        </div>
        <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.12em] text-[#6e6357]">Enter to send · Shift + Enter for a new line</p>
      </div>
    </section>
  );
}

function formatPercent(value: number | null | undefined) {
  return value == null ? "—" : `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

function AssessmentTrend({
  assessments,
  goals,
}: {
  assessments: ShootingCohortAssessmentRecord[];
  goals?: ShootingCohortSettings;
}) {
  const ordered = [...assessments].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const points = ordered.map((assessment) => {
    const totals = getAssessmentTotals({
      freeThrowsMade: assessment.freeThrowsMade,
      threePointResults: assessment.threePointResults ?? emptyFiveSpotResults,
      midRangeResults: assessment.midRangeResults ?? emptyFiveSpotResults,
    });
    return {
      timestamp: new Date(assessment.createdAt).getTime(),
      threePoint: totals.threePoint.percent,
      midRange: totals.midRange.percent,
      freeThrows: totals.freeThrows.percent,
    };
  });
  const latest = points[points.length - 1];
  const categories = [
    { key: "threePoint", title: "Three-point", goal: goals?.goalThreePointPercent, value: latest?.threePoint, color: "#f5a04c" },
    { key: "midRange", title: "Mid-range", goal: goals?.goalMidRangePercent, value: latest?.midRange, color: "#58c6b1" },
    { key: "freeThrows", title: "Free throw", goal: goals?.goalFreeThrowPercent, value: latest?.freeThrows, color: "#8fa9ff" },
  ] as const;

  return (
    <div className="mt-5 space-y-3" aria-label="Baseline results and progress">
      <div className="grid gap-2 sm:grid-cols-3">
        {categories.map((category) => (
          <div key={category.key} className="overflow-hidden rounded-xl border border-[#3a3329] bg-[#100e0b] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9d8f7e]">{category.title}</p>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: category.color }} />
            </div>
            <p className="mt-2 font-heading text-3xl leading-none" style={{ color: category.color }}>{formatPercent(category.value)}</p>
            <p className="mt-2 text-[10px] text-[#817567]">Goal: {category.goal == null ? "not set" : `${category.goal}%`}</p>
          </div>
        ))}
      </div>
      {points.length > 0 ? (
        <div className="rounded-xl border border-[#3a3329] bg-[#100e0b] p-3 sm:p-4" role="img" aria-label="Three-point, mid-range, and free-throw percentages over time">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#9d8f7e]"><Activity className="h-3.5 w-3.5 text-[#df965c]" />Progress over time</p>
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => <span key={category.key} className="inline-flex items-center gap-1.5 text-[9px] text-[#9d8f7e]"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: category.color }} />{category.title}</span>)}
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 12, bottom: 2, left: -12 }}>
                <CartesianGrid stroke="#382e24" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="timestamp"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  tick={{ fill: "#8f8274", fontSize: 10 }}
                  axisLine={{ stroke: "#493a2c" }}
                  tickLine={false}
                />
                <YAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#8f8274", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={(value) => new Date(Number(value)).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                  formatter={(value) => [`${formatPercent(Number(value))}`, ""]}
                  contentStyle={{ background: "#17130f", border: "1px solid #493a2c", borderRadius: 12, color: "#fff1de", fontSize: 12 }}
                />
                {categories.map((category) => (
                  <Line key={category.key} type="monotone" dataKey={category.key} name={category.title} stroke={category.color} strokeWidth={2.5} dot={{ r: 3, fill: category.color, stroke: "#100e0b", strokeWidth: 2 }} activeDot={{ r: 5 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#342c24] pt-2 font-mono text-[9px] text-[#817567]">
            {ordered.map((assessment) => <span key={assessment.id}>{assessment.type === "baseline" ? "Baseline" : "Retest"} · {formatDate(assessment.createdAt)}</span>)}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#514333] bg-[#100e0b] px-4 py-4">
          <Activity className="h-4 w-4 shrink-0 text-[#a77b56]" />
          <p className="text-xs leading-5 text-[#9d8f7e]">Save your baseline to start a private progress chart.</p>
        </div>
      )}
    </div>
  );
}

type CohortWorkoutRequest = {
  id: string;
  status: string;
  improvementFocus: string;
  desiredOutcome: string;
  availableTime: number;
  createdAt: string;
  workout?: { workout?: { name: string; description?: string | null } } | null;
  assignment?: { workoutId: string; status: string } | null;
};

type CohortDirectWorkoutAssignment = {
  id: string;
  workoutId: string;
  requestId?: string | null;
  cohortWeek?: number | null;
  status: string;
  createdAt: string;
  workout?: {
    workout?: { id: string; name: string; description?: string | null; estimatedDuration?: number | null };
    drills?: Array<{ drill: Drill }>;
  } | null;
};

function useCohortWorkoutRequestsQuery() {
  return useQuery<{
    eligible: boolean;
    requests: CohortWorkoutRequest[];
    assignments?: CohortDirectWorkoutAssignment[];
  }>({
    queryKey: ["/api/custom-workout-requests"],
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });
}

const MAX_COHORT_REQUEST_VIDEO_BYTES = 500 * 1024 * 1024;
const COHORT_REQUEST_VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"]);

function CohortWorkoutRequestForm({
  hoopAccess,
  onCancel,
  onSubmitted,
}: {
  hoopAccess: ShootingCohortApplicationAnswers["hoopAccess"] | undefined;
  onCancel: () => void;
  onSubmitted: () => void;
}) {
  const { toast } = useToast();
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [skills, setSkills] = useState<ShootingCohortApplicationAnswers["focusAreas"]>([]);
  const [availableTime, setAvailableTime] = useState("45");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [uploadedVideoPath, setUploadedVideoPath] = useState<string | null>(null);
  const {
    uploadFile,
    cancelUpload,
    isUploading,
    progress,
    status: uploadStatus,
    error: uploadError,
  } = useUpload({
    requestUrl: "/api/shooting-cohort/videos/upload-url",
    finalizeVideo: false,
    onSuccess: (response) => setUploadedVideoPath(response.objectPath),
    onError: (error) => toast({ title: "Video upload failed", description: error.message, variant: "destructive" }),
  });
  const createRequest = useMutation({
    mutationFn: async (payload: {
      skills: ShootingCohortApplicationAnswers["focusAreas"];
      availableTime: number;
      desiredOutcome: string;
      video?: { title: string; videoUrl: string; description: string };
    }) => {
      const response = await apiRequest("POST", "/api/shooting-cohort/workout-requests", payload);
      return response.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/custom-workout-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/shooting-cohort/videos"] }),
      ]);
      toast({ title: "Workout request sent", description: "Your request is now in the founder’s queue." });
      onSubmitted();
    },
    onError: (error: Error) => toast({ title: "Request not sent", description: error.message, variant: "destructive" }),
  });

  const accessLabels: Record<NonNullable<typeof hoopAccess>, string> = {
    indoor: "Indoor hoop",
    outdoor: "Outdoor hoop",
    both: "Indoor and outdoor hoops",
    limited: "Limited hoop access",
  };
  const clearVideo = () => {
    cancelUpload();
    setSelectedVideo(null);
    setUploadedVideoPath(null);
    if (videoInputRef.current) videoInputRef.current.value = "";
  };
  const chooseVideo = (file?: File) => {
    if (!file) return;
    if (!COHORT_REQUEST_VIDEO_TYPES.has(file.type)) {
      toast({ title: "Unsupported video", description: "Choose an MP4, WebM, QuickTime, or AVI file.", variant: "destructive" });
      return;
    }
    if (file.size > MAX_COHORT_REQUEST_VIDEO_BYTES) {
      toast({ title: "Video is too large", description: "Cohort videos must be 500 MB or smaller. A compressed MP4 is recommended.", variant: "destructive" });
      return;
    }
    setSelectedVideo(file);
    setUploadedVideoPath(null);
    void uploadFile(file);
  };
  const canSubmit = skills.length > 0 &&
    desiredOutcome.trim().length >= 3 &&
    Number.isInteger(Number(availableTime)) &&
    Number(availableTime) >= 5 &&
    (!selectedVideo || Boolean(uploadedVideoPath && !isUploading)) &&
    !createRequest.isPending;
  const submit = () => {
    if (!canSubmit) return;
    const video = selectedVideo && uploadedVideoPath ? {
      title: selectedVideo.name.replace(/\.[^/.]+$/, "").slice(0, 100) || "Workout request video",
      videoUrl: uploadedVideoPath,
      description: "Attached to a custom workout request.",
    } : undefined;
    createRequest.mutate({
      skills,
      availableTime: Number(availableTime),
      desiredOutcome: desiredOutcome.trim(),
      ...(video ? { video } : {}),
    });
  };

  return (
    <section className="scroll-mt-5 rounded-[24px] border border-[#493a2c] bg-[#17130f] p-4 sm:p-5" aria-label="Request a custom workout">
      <div className="flex items-start justify-between gap-3">
        <div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#d89156]">Custom workout</p><h3 className="mt-1 font-heading text-2xl uppercase text-[#fff1de]">Request a workout</h3></div>
        <Button type="button" variant="ghost" onClick={onCancel} className="text-[#9d8f7e] hover:text-white">Cancel</Button>
      </div>
      <div className="mt-4 space-y-4">
        <fieldset>
          <legend className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#d2c2ae]">Skills you want to work on</legend>
          <div className="flex flex-wrap gap-2">
            {SHOOTING_COHORT_FOCUS_AREAS.map((skill) => {
              const selected = skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSkills((current) => selected ? current.filter((item) => item !== skill) : [...current, skill])}
                  className={`rounded-full border px-3 py-2 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? "border-primary/60 bg-primary/15 text-primary" : "border-[#493e32] bg-[#100e0b] text-[#a99b89] hover:border-[#8c6542]"}`}
                >
                  {SHOOTING_COHORT_FOCUS_LABELS[skill]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#d2c2ae]">Ideal workout time</span>
            <select value={availableTime} onChange={(event) => setAvailableTime(event.target.value)} className="h-11 w-full rounded-md border border-[#493e32] bg-[#100e0b] px-3 text-sm text-[#f3e6d5] focus:outline-none focus:ring-2 focus:ring-primary">
              {[15, 30, 45, 60, 75, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
            </select>
          </label>
          <div className="space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#d2c2ae]">Hoop access on file</span>
            <p className="flex h-11 items-center rounded-md border border-[#493e32] bg-[#100e0b] px-3 text-sm text-[#9d8f7e]">{hoopAccess ? accessLabels[hoopAccess] : "Not listed on your application"}</p>
          </div>
        </div>
        <label className="block space-y-2">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#d2c2ae]">What specifically do you want to improve?</span>
          <Textarea
            value={desiredOutcome}
            onChange={(event) => setDesiredOutcome(event.target.value)}
            maxLength={1000}
            placeholder="Describe the shot, situation, or skill you want the workout to focus on."
            className="min-h-24 resize-y border-[#493e32] bg-[#100e0b] text-[#f3e6d5] placeholder:text-[#675d51]"
          />
        </label>
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#d2c2ae]">Video <span className="font-normal normal-case tracking-normal text-[#817567]">optional</span></p>
          <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-msvideo" className="sr-only" aria-label="Upload an optional workout request video" onChange={(event) => chooseVideo(event.target.files?.[0])} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={() => videoInputRef.current?.click()} disabled={isUploading} className="border-[#68482e] bg-[#21180f] text-[#f0b17d] hover:bg-[#352416]">
              <FileVideo className="mr-2 h-4 w-4" />{selectedVideo ? "Choose another video" : "Upload video"}
            </Button>
            {selectedVideo && <span className="max-w-full truncate text-xs text-[#9d8f7e]">{selectedVideo.name}</span>}
            {selectedVideo && !isUploading && uploadStatus === "error" && <Button type="button" variant="ghost" onClick={() => void uploadFile(selectedVideo)} className="text-[#e8a16a]">Retry upload</Button>}
            {selectedVideo && <Button type="button" variant="ghost" onClick={clearVideo} disabled={isUploading} className="text-[#9d8f7e]">Remove</Button>}
          </div>
          {isUploading && <div className="space-y-1.5"><p className="text-[10px] text-[#d4a47a]">Uploading video · {progress}%</p><div className="h-1.5 overflow-hidden rounded-full bg-[#29231c]"><div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div></div>}
          {uploadStatus === "error" && uploadError && <p className="text-xs text-red-200">{uploadError.message}</p>}
          {uploadedVideoPath && <p className="text-[10px] text-emerald-200">Video uploaded and will be attached to this request.</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#342c24] pt-4">
          <p className="max-w-md text-[10px] leading-4 text-[#817567]">Your request and any video will be private to the cohort team.</p>
          <Button type="button" onClick={submit} disabled={!canSubmit} className="bg-primary font-bold text-black hover:bg-primary/90">
            {createRequest.isPending ? "Sending…" : "Send request"} <Upload className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}

function CohortWorkoutsSection({
  startDate,
  practiceDays: scheduledPracticeDays,
  onOpenSchedule,
}: {
  startDate: string;
  practiceDays: ShootingCohortApplicationAnswers["practiceDays"];
  onOpenSchedule: () => void;
}) {
  const [, navigate] = useLocation();
  const workoutsQuery = useCohortWorkoutRequestsQuery();
  const elapsedDays = Math.max(0, Math.floor((Date.now() - new Date(startDate).getTime()) / 86_400_000));
  const week = Math.min(8, Math.floor(elapsedDays / 7) + 1);
  const assigned = workoutsQuery.data?.assignments ?? [];
  const thisWeek = assigned.filter((assignment) => assignment.cohortWeek === week && assignment.status !== "cancelled");
  const unscheduled = assigned.filter((assignment) => assignment.cohortWeek == null && assignment.status !== "cancelled");
  const displayedAssignments = thisWeek.length ? thisWeek : unscheduled;
  const orderedDays = [...scheduledPracticeDays].sort((a, b) => practiceDays.indexOf(a) - practiceDays.indexOf(b));

  const items = useMemo(() => {
    const seen = new Set<string>();
    const unique = [...displayedAssignments]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .filter((assignment) => {
        if (seen.has(assignment.workoutId)) return false;
        seen.add(assignment.workoutId);
        return true;
      });
    return unique.map((assignment, index): WorkoutLibraryItem => ({
      id: assignment.workoutId,
      name: assignment.workout?.workout?.name || "Assigned workout",
      description: assignment.workout?.workout?.description,
      estimatedDuration: assignment.workout?.workout?.estimatedDuration,
      status: orderedDays.length ? orderedDays[index % orderedDays.length] : "Unscheduled",
      drills: assignment.workout?.drills ?? [],
    }));
  }, [displayedAssignments, orderedDays]);

  const sampleItems: WorkoutLibraryItem[] = import.meta.env.DEV ? [
    {
      id: DAY_THREE_VOLUME_WORKOUT_ID,
      name: "Volume Workout",
      summary: "200 shots",
      number: "1",
      estimatedDuration: 45,
      coverUrl: workoutOneCover,
      status: orderedDays[0] ?? "Monday",
      drills: [],
    },
    {
      id: DAY_TWO_RANGE_WORKOUT_ID,
      name: "Find Your Shooting Range",
      summary: "125 shots",
      number: "2",
      estimatedDuration: 35,
      coverUrl: workoutTwoCover,
      status: orderedDays[1] ?? "Wednesday",
      drills: [],
    },
    {
      id: DAY_FIVE_GAME_LIKE_WORKOUT_ID,
      name: "Game-Like Reps",
      summary: "140 shots",
      number: "3",
      estimatedDuration: 40,
      coverUrl: workoutThreeCover,
      status: orderedDays[2] ?? "Friday",
      drills: [],
    },
  ] : [];
  const displayedItems = items.length ? items : sampleItems;

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col gap-3" aria-label="Assigned shooting workouts">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="font-heading text-xl uppercase text-white sm:text-2xl">Your Workouts</h2>
        <Button
          type="button"
          variant="outline"
          onClick={onOpenSchedule}
          className="h-9 shrink-0 border-white/15 bg-black px-3 text-xs text-zinc-300 hover:border-white/40 hover:bg-white/[0.04] hover:text-white"
        >
          <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
          Edit schedule
        </Button>
      </header>

      {workoutsQuery.isError ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-red-200">
          <p>Your assigned workouts could not load.</p>
          <Button variant="ghost" onClick={() => void workoutsQuery.refetch()} className="text-red-200">Try again</Button>
        </div>
      ) : !displayedItems.length && !workoutsQuery.isLoading ? (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-xl border border-dashed border-white/15 text-sm text-zinc-500">
          No workouts have been assigned yet.
        </div>
      ) : (
        <WorkoutLibraryBrowser
          items={displayedItems}
          onStartWorkout={(workoutId) => navigate(`/log?workoutId=${encodeURIComponent(workoutId)}`)}
          showTitle={false}
          hideSearchAndFilters
          isLoading={workoutsQuery.isLoading}
        />
      )}
    </section>
  );
}

type CohortTrainingPreferences = {
  trainingDaysPerUnit?: number;
  trainingPeriodUnit?: "week" | "month";
  sessionLengthMinutes?: number;
  nextSession?: string;
};

function toLocalDateTime(value: Date) {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function nextSessionDefault() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(17, 0, 0, 0);
  return toLocalDateTime(date);
}

function formatNextSession(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Choose a date and time";
  return `${date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

function CohortScheduleEditor({
  answers,
  onClose,
}: {
  answers: ShootingCohortApplicationAnswers;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const setupQuery = useQuery<{ answers?: CohortTrainingPreferences }>({
    queryKey: ["/api/player-setup"],
  });
  const [trainingDays, setTrainingDays] = useState(String(answers.practiceDays.length || 2));
  const [periodUnit, setPeriodUnit] = useState<"week" | "month">("week");
  const [sessionLength, setSessionLength] = useState(String(answers.sessionMinutes || 45));
  const [nextSession, setNextSession] = useState(nextSessionDefault);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const savedPrefs = setupQuery.data?.answers;

  useEffect(() => {
    if (!savedPrefs) return;
    if (typeof savedPrefs.trainingDaysPerUnit === "number") setTrainingDays(String(savedPrefs.trainingDaysPerUnit));
    if (savedPrefs.trainingPeriodUnit === "week" || savedPrefs.trainingPeriodUnit === "month") {
      setPeriodUnit(savedPrefs.trainingPeriodUnit);
    }
    if (typeof savedPrefs.sessionLengthMinutes === "number") setSessionLength(String(savedPrefs.sessionLengthMinutes));
    if (savedPrefs.nextSession) {
      const savedDate = new Date(savedPrefs.nextSession);
      if (!Number.isNaN(savedDate.getTime())) setNextSession(toLocalDateTime(savedDate));
    }
  }, [savedPrefs]);

  const saveSchedule = useMutation({
    mutationFn: async (preferences: CohortTrainingPreferences) => {
      const response = await apiRequest("PUT", "/api/player-setup", { answers: preferences });
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/player-setup"] });
      toast({ title: "Schedule saved", description: "Your training preferences are up to date." });
      onClose();
    },
    onError: (error: Error) => toast({
      title: "Schedule not saved",
      description: error.message || "Please try again.",
      variant: "destructive",
    }),
  });

  const selectedDate = new Date(nextSession);
  const updateSessionDate = (date: Date) => {
    const next = new Date(date);
    const current = new Date(nextSession);
    next.setHours(current.getHours(), current.getMinutes(), 0, 0);
    setNextSession(toLocalDateTime(next));
  };
  const updateSessionTime = (time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return;
    const next = new Date(nextSession);
    next.setHours(hours, minutes, 0, 0);
    setNextSession(toLocalDateTime(next));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const days = Number(trainingDays);
    const minutes = Number(sessionLength);
    const nextDate = new Date(nextSession);
    if (!Number.isInteger(days) || days < 0 || days > (periodUnit === "week" ? 7 : 31)
      || !Number.isInteger(minutes) || minutes < 10 || minutes > 240 || Number.isNaN(nextDate.getTime())) {
      toast({ title: "Check your schedule", description: "Enter a valid training frequency, session length, and next session.", variant: "destructive" });
      return;
    }
    saveSchedule.mutate({
      trainingDaysPerUnit: days,
      trainingPeriodUnit: periodUnit,
      sessionLengthMinutes: minutes,
      nextSession: nextDate.toISOString(),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-2">
        <label htmlFor="cohort-training-frequency" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]">
          How often do you train outside of practice?
        </label>
        <div className="grid grid-cols-[0.8fr_1.2fr] gap-3">
          <input
            id="cohort-training-frequency"
            type="number"
            min={0}
            max={periodUnit === "week" ? 7 : 31}
            value={trainingDays}
            onChange={(event) => setTrainingDays(event.target.value)}
            className="auth-pill-input h-[58px] min-w-0 px-5 text-center text-[16px] font-semibold text-[#f5f2eb] outline-none focus-visible:ring-0"
          />
          <Select
            value={periodUnit}
            onValueChange={(value: "week" | "month") => {
              setPeriodUnit(value);
              setTrainingDays((current) => {
                const parsed = Number(current);
                return Number.isFinite(parsed) ? String(Math.min(parsed, value === "week" ? 7 : 31)) : current;
              });
            }}
          >
            <SelectTrigger className="auth-pill-input h-[58px] rounded-full px-5 text-[15px] text-[#f5f2eb] focus:ring-0 focus:ring-offset-0" aria-label="Training frequency time unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
              <SelectItem value="week" className="focus:bg-orange-500/15 focus:text-white">per week</SelectItem>
              <SelectItem value="month" className="focus:bg-orange-500/15 focus:text-white">per month</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <label htmlFor="cohort-session-length" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]">
          How long do you usually train for?
        </label>
        <Select value={sessionLength} onValueChange={setSessionLength}>
          <SelectTrigger id="cohort-session-length" className="auth-pill-input h-[58px] rounded-full px-5 text-[15px] text-[#f5f2eb] focus:ring-0 focus:ring-offset-0">
            <SelectValue placeholder="Choose session length" />
          </SelectTrigger>
          <SelectContent className="border-orange-500/30 bg-[#111] text-zinc-100">
            {[20, 30, 45, 60, 75, 90].map((minutes) => (
              <SelectItem key={minutes} value={String(minutes)} className="focus:bg-orange-500/15 focus:text-white">{minutes} minutes</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]">
          When do you plan on training next?
        </label>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="auth-pill-input flex h-[58px] w-full items-center justify-between gap-3 px-5 text-left text-[14px] text-[#f5f2eb] outline-none focus-visible:ring-0" aria-label="Choose next training date and time">
              <span className="flex min-w-0 items-center gap-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-orange-400" />
                <span className="truncate">{formatNextSession(nextSession)}</span>
              </span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${calendarOpen ? "rotate-180" : ""}`} />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" side="bottom" sideOffset={8} className="w-[min(21rem,calc(100vw-2.5rem))] border border-orange-500/25 bg-[#0c0c0c] p-3 text-zinc-100 shadow-[0_16px_50px_rgba(0,0,0,0.7)]">
            <div className="mb-1 flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">
              <CalendarDays className="h-3.5 w-3.5" /> Pick your next session
            </div>
            <Calendar
              mode="single"
              selected={Number.isNaN(selectedDate.getTime()) ? undefined : selectedDate}
              onSelect={(date) => { if (date) updateSessionDate(date); }}
              disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
              initialFocus
              className="mx-auto"
              classNames={{
                caption_label: "text-sm font-semibold text-white",
                head_cell: "text-zinc-500 rounded-md w-9 font-medium text-[0.7rem]",
                day: "h-9 w-9 rounded-full p-0 font-normal text-zinc-300 hover:bg-orange-500/15 hover:text-white",
                day_selected: "bg-orange-500 text-black hover:bg-orange-400 hover:text-black focus:bg-orange-500 focus:text-black",
                day_today: "border border-orange-400/60 text-orange-300",
                day_disabled: "text-zinc-700 opacity-40",
                nav_button: "h-8 w-8 border border-white/10 bg-white/[0.03] p-0 text-zinc-300 hover:bg-white/10 hover:opacity-100",
              }}
            />
            <div className="flex items-center justify-between gap-3 border-t border-white/10 px-1 pt-3">
              <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <Clock3 className="h-3.5 w-3.5 text-orange-400" /> Time
              </span>
              <input
                type="time"
                value={nextSession.slice(11, 16)}
                onChange={(event) => updateSessionTime(event.target.value)}
                aria-label="Next session time"
                className="h-9 rounded-full border border-orange-500/25 bg-black px-3 text-sm text-white outline-none focus:border-orange-400"
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} className="text-zinc-400 hover:text-white">Cancel</Button>
        <Button type="submit" disabled={saveSchedule.isPending} className="bg-white text-black hover:bg-zinc-200">
          {saveSchedule.isPending ? "Saving…" : "Save schedule"}
        </Button>
      </div>
    </form>
  );
}

export default function ShootingCohortPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const playerQuery = useShootingCohortQuery();
  const submitApplication = useSubmitShootingCohortApplication();
  const updateApplication = useUpdateShootingCohortApplication();
  const respondInvitation = useRespondToShootingCohortInvitation();
  const [showInterestSurvey, setShowInterestSurvey] = useState(false);
  const [reapply, setReapply] = useState(false);
  const [showScheduleEditor, setShowScheduleEditor] = useState(false);
  const [activeCohortSection, setActiveCohortSection] = useState<CohortDashboardSection>(() => {
    try {
      const saved = localStorage.getItem("playr1-shooting-cohort-section");
      return saved === "progress" || saved === "workouts" || saved === "film" || saved === "messaging" ? saved : "progress";
    } catch {
      return "progress";
    }
  });
  const application = playerQuery.data?.application;
  const closedApplicationStatus = ["withdrawn", "declined", "removed"].includes(application?.status ?? "");
  const canStartApplication = !application || closedApplicationStatus;
  const isMember = application?.status === "active";
  const isEditingSurvey = Boolean(application && !closedApplicationStatus);
  const invitationBusy = respondInvitation.isPending;
  const settings = playerQuery.data?.settings;
  const changeCohortSection = (section: CohortDashboardSection) => {
    setActiveCohortSection(section);
    try {
      localStorage.setItem("playr1-shooting-cohort-section", section);
    } catch {
      // Keep navigation working if local storage is unavailable.
    }
  };
  const supportUnreadQuery = useQuery<{ unreadCount: number }>({
    queryKey: ["/api/support/unread"],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });
  const toggleInterestSurvey = () => {
    const nextOpen = !showInterestSurvey;
    setShowInterestSurvey(nextOpen);
    if (closedApplicationStatus) setReapply(nextOpen);
  };
  const closeInterestSurvey = () => {
    setShowInterestSurvey(false);
    if (closedApplicationStatus) setReapply(false);
  };
  const apply = async (answers: ShootingCohortApplicationAnswers) => {
    const editing = Boolean(application && !closedApplicationStatus);
    try {
      if (editing) await updateApplication.mutateAsync(answers);
      else await submitApplication.mutateAsync(answers);
      setShowInterestSurvey(false);
      setReapply(false);
      if (isMember && editing) navigate("/shooting-cohort");
      toast(editing
        ? { title: "Survey updated", description: "Your answers are saved without changing your cohort status." }
        : { title: "Application received", description: "Your place is now reflected in your cohort status." });
    } catch (error) {
      toast({ title: editing ? "Survey not updated" : "Application not sent", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };
  const respond = async (response: "accept" | "decline") => {
    try {
      await respondInvitation.mutateAsync(response);
      toast({ title: response === "accept" ? "Welcome to the cohort" : "Invitation declined", description: response === "accept" ? "Your seat is active. Start with your baseline." : "The reserved seat has been released." });
    } catch (error) {
      toast({ title: "Could not update invitation", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };
  if (isMember && application?.answers) {
    return (
      <>
        <CohortDashboard
          answers={application.answers}
          startDate={application.acceptedAt || application.appliedAt}
          unreadCount={supportUnreadQuery.data?.unreadCount ?? 0}
          activeSection={activeCohortSection}
          onSectionChange={changeCohortSection}
          workoutsContent={
            <CohortWorkoutsSection
              startDate={application.acceptedAt || application.appliedAt}
              practiceDays={application.answers.practiceDays}
              onOpenSchedule={() => setShowScheduleEditor(true)}
            />
          }
          filmContent={<ShootingCohortVideos cohortStartDate={application.acceptedAt || application.appliedAt} />}
          messagingContent={<ShootingCohortPrivateChat />}
        />

        <Dialog open={showScheduleEditor} onOpenChange={setShowScheduleEditor}>
          <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto border-zinc-800 bg-black text-white">
            <DialogHeader>
              <DialogTitle className="font-heading text-xl uppercase">Schedule and training profile</DialogTitle>
              <DialogDescription className="sr-only">Update how often you train, session length, and your next planned session.</DialogDescription>
            </DialogHeader>
            <CohortScheduleEditor answers={application.answers} onClose={() => setShowScheduleEditor(false)} />
          </DialogContent>
        </Dialog>

      </>
    );
  }
  if (playerQuery.isLoading) return <main className="shooting-cohort-page min-h-full bg-[#100e0b] px-4 py-8 sm:px-8"><div className="mx-auto max-w-6xl space-y-5"><Skeleton className="h-8 w-32 bg-[#29231c]" /><Skeleton className="h-44 rounded-[28px] bg-[#29231c]" /><Skeleton className="h-72 rounded-[28px] bg-[#29231c]" /></div></main>;
  if (playerQuery.isError || !playerQuery.data) return <main className="shooting-cohort-page min-h-full bg-[#100e0b] px-4 py-12 sm:px-8"><section className="mx-auto max-w-xl rounded-3xl border border-[#493a2c] bg-[#17130f] p-8 text-center"><CircleHelp className="mx-auto h-8 w-8 text-[#e09457]" /><h1 className="mt-4 font-heading text-3xl uppercase text-[#fff1de]">Couldn’t load your cohort</h1><p className="mt-2 text-sm text-[#a99b89]">Your application and member access are still safe. Try loading them again.</p><Button onClick={() => playerQuery.refetch()} className="mt-5 bg-primary font-bold text-black hover:bg-primary/90">Retry</Button></section></main>;
  const status = application ? statusCopy[application.status] : null;
  return (
    <main className="shooting-cohort-page min-h-full bg-[#080808] px-4 pb-12 pt-5 text-zinc-100 sm:px-7 sm:pt-8">
      <div className="mx-auto max-w-6xl">
        <section className="border-b border-zinc-800 pb-5">
          <div className="flex flex-row items-center justify-between gap-2">
            <Button variant="ghost" onClick={() => navigate("/hub")} className="order-1 h-9 shrink-0 px-1 text-zinc-400 hover:bg-transparent hover:text-white">
              <ChevronRight className="mr-1 h-4 w-4 rotate-180" /> Back
            </Button>
            <div className="order-2 min-w-0 flex-1 text-center">
              <h1 className="font-heading text-xl uppercase leading-tight tracking-wide text-white sm:text-4xl">Build an Effortless Shot</h1>
            </div>
            <div className="order-3 flex shrink-0 gap-2">
              {(canStartApplication || isEditingSurvey) && <Button onClick={toggleInterestSurvey} disabled={canStartApplication && !settings?.applicationsOpen && !showInterestSurvey} aria-expanded={showInterestSurvey} aria-controls="shooting-cohort-interest-survey" className="bg-orange-500 font-bold text-black hover:bg-orange-400 disabled:opacity-50">{showInterestSurvey ? "Close survey" : isEditingSurvey ? "Edit Interest Survey" : "Interest Survey"}</Button>}
            </div>
          </div>
          {canStartApplication && !settings?.applicationsOpen && <p className="mt-3 text-xs text-[#9d8f7e]">Applications are paused right now.</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#493a2c] bg-[#17130f] px-4 py-3">
                <div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#9d8f7e]">Players in cohort</p><p className="mt-1 text-xs text-[#817567]">active members</p></div>
                <p className="font-heading text-3xl leading-none text-[#f2a365]">{settings?.activeCount ?? 0}</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#493a2c] bg-[#17130f] px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#bf753f]/10 text-[#e79960]"><BadgeCheck className="h-4 w-4" /></span>
              <div><p className="font-heading text-lg uppercase leading-none text-[#f2e2ce]">Founder-led</p><p className="mt-1 text-[11px] text-[#85796a]">Guidance built around your game</p></div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#493a2c] bg-[#17130f] px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#bf753f]/10 text-[#e79960]"><Target className="h-4 w-4" /></span>
              <div><p className="font-heading text-lg uppercase leading-none text-[#f2e2ce]">Measurable results</p><p className="mt-1 text-[11px] text-[#85796a]">Private scores and regular retests</p></div>
            </div>
          </div>
        </section>

        {application && !closedApplicationStatus && !isMember && (
          <section className={`mt-5 flex flex-col gap-4 rounded-[22px] border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${status?.tone ?? "border-zinc-700 bg-zinc-900"}`}>
            <div className="flex items-start gap-3"><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/20"><ShieldCheck className="h-4 w-4" /></span><div><p className="font-heading text-2xl uppercase leading-none">{status?.label}</p><p className="mt-1.5 max-w-xl text-sm leading-5 opacity-80">{status?.detail}</p>{application.appliedAt && <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.14em] opacity-60">Applied {formatDate(application.appliedAt)} · status updates in your portal</p>}</div></div>
            {application.status === "invited" && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void respond("decline")} disabled={invitationBusy} className="border-current/30 bg-black/10 text-current hover:bg-black/20">Decline</Button><Button onClick={() => void respond("accept")} disabled={invitationBusy} className="bg-primary font-bold text-black hover:bg-primary/90">{invitationBusy ? "Updating…" : "Accept invitation"} <Check className="ml-2 h-4 w-4" /></Button></div>}
          </section>
        )}

        {showInterestSurvey && (!closedApplicationStatus || reapply) && (
          <div id="shooting-cohort-interest-survey" className="mt-5">
            {canStartApplication && !settings?.applicationsOpen && <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#5b4934] bg-[#211a13] p-4"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#e9a05e]" /><div><p className="text-sm font-semibold text-[#f0e1ce]">Applications are paused</p><p className="mt-1 text-xs leading-5 text-[#9d8f7e]">The survey stays here; you can submit when applications reopen.</p></div></div>}
            <ApplicationForm
              initialAnswers={isEditingSurvey ? application?.answers : undefined}
              editing={isEditingSurvey}
              onCancel={closeInterestSurvey}
              onSubmit={(answers) => void apply(answers)}
              pending={isEditingSurvey ? updateApplication.isPending : submitApplication.isPending}
              isOpen={isEditingSurvey || Boolean(settings?.applicationsOpen)}
            />
          </div>
        )}

        {application?.status === "waitlisted" && <section className="mt-5 rounded-2xl border border-[#4a3d2e] bg-[#17130f] p-5"><p className="font-heading text-2xl uppercase text-[#f1e3d2]">Your application is in order.</p><p className="mt-1 max-w-2xl text-sm leading-6 text-[#9d8f7e]">There are {playerQuery.data.waitlistCount} {playerQuery.data.waitlistCount === 1 ? "player" : "players"} on the waitlist. Invitations are sent as seats open; accept or decline here when yours arrives.</p></section>}
      </div>
    </main>
  );
}