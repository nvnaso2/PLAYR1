import { useState } from "react";
import {
  ArrowUp,
  BarChart3,
  BotMessageSquare,
  CalendarDays,
  Dumbbell,
  GraduationCap,
  History,
  Home,
  Menu,
  Target,
  UserCircle,
} from "lucide-react";
import "./_group.css";

const starterPrompts = [
  { label: "Build my next workout", icon: Dumbbell, featured: true },
  { label: "Find my biggest opportunity", icon: Target },
  { label: "Review my last training session", icon: History },
  { label: "Prepare for my next game", icon: CalendarDays },
];

function CoachPIcon({ large = false }: { large?: boolean }) {
  return (
    <div className={`relative shrink-0 ${large ? "h-14 w-14" : "h-9 w-9"}`} aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-orange-500/25 blur-md" />
      <div className={`relative flex h-full w-full items-center justify-center rounded-full border border-orange-200/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[inset_0_1px_2px_rgba(255,255,255,0.7),0_5px_18px_rgba(249,115,22,0.35)] ${large ? "rotate-[-4deg]" : ""}`}>
        <GraduationCap className={`${large ? "h-7 w-7" : "h-5 w-5"} text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]`} strokeWidth={2.4} />
      </div>
      <span className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-orange-400/70 bg-zinc-950 font-black leading-none text-orange-300 ${large ? "h-5 w-5 text-[9px]" : "h-4 w-4 text-[8px]"}`}>
        P
      </span>
    </div>
  );
}

export function CoachPCurrent() {
  const [draft, setDraft] = useState("");

  return (
    <div className="flex h-full min-h-[760px] w-full flex-col overflow-hidden bg-black text-white">
      <header className="relative z-40 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#080808] px-3">
        <div className="flex items-center gap-2">
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-white"
            aria-label="Open Coach P conversations"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <CoachPIcon />
            <span className="font-semibold tracking-tight">Coach P</span>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-full border border-orange-400/20 bg-zinc-950 px-3.5 py-2 shadow-[0_0_28px_rgba(249,115,22,0.12)]">
          <span className="absolute -right-3 -top-4 h-10 w-10 rounded-full bg-orange-500/25 blur-xl" />
          <span className="relative flex items-center gap-2 text-xs font-semibold tracking-wide text-orange-100">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.85)]" />
            </span>
            Unlimited
          </span>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 min-w-0 w-full max-w-3xl flex-1 flex-col px-3">
        <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-5 pt-7">
          <div className="mx-auto w-full max-w-2xl">
            <div className="mb-8 flex h-14 w-full items-center justify-center gap-3">
              <CoachPIcon large />
              <h1 className="text-2xl font-semibold tracking-tight">What are you working on?</h1>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {starterPrompts.map(({ label, icon: Icon, featured }) => (
                <button
                  key={label}
                  onClick={() => setDraft(label)}
                  className={`flex min-h-[58px] items-center gap-3 rounded-xl border bg-zinc-950 px-4 py-3 text-left transition-colors hover:bg-zinc-900 ${
                    featured ? "border-orange-500/35 hover:border-orange-500/60" : "border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${featured ? "text-orange-400" : "text-zinc-500"}`} />
                  <span className="text-sm text-zinc-200">{label}</span>
                  <ArrowUp className="ml-auto h-3.5 w-3.5 shrink-0 rotate-45 text-zinc-600" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="z-30 shrink-0 bg-[#080808] pb-2 pt-2">
          <div className="relative flex min-h-12 items-center gap-2 rounded-3xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.32)] transition-colors focus-within:border-orange-400/45">
            <textarea
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask Coach P anything about your game..."
              className="min-h-[34px] min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent px-2 py-1.5 text-[15px] text-zinc-100 outline-none placeholder:text-zinc-500"
              aria-label="Message Coach P"
            />
            <button
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.18)]"
              aria-label="Send message"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 hidden text-center text-[10px] tracking-wide text-zinc-700 sm:block">
            Shift + Enter for a new line
          </p>
        </div>
      </main>

      <nav
        aria-label="Main app navigation"
        className="z-50 flex h-[78px] shrink-0 items-end justify-around border-t border-zinc-800 bg-[#080808] pb-2"
      >
        {[
          { label: "Train", icon: Dumbbell },
          { label: "Dashboard", icon: BarChart3 },
          { label: "Hub", icon: Home, center: true },
          { label: "Coach P", icon: BotMessageSquare, active: true },
          { label: "Profile", icon: UserCircle },
        ].map(({ label, icon: Icon, center, active }) =>
          center ? (
            <button
              key={label}
              className="relative flex flex-1 flex-col items-center justify-end pb-2 pt-1"
              aria-label={label}
            >
              <span className="flex h-14 w-14 -mt-7 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-xl shadow-orange-500/50">
                <Icon className="h-6 w-6 text-white" />
              </span>
              <span className="mt-1 text-[10px] font-medium text-zinc-500">{label}</span>
            </button>
          ) : (
            <button
              key={label}
              className="flex flex-1 flex-col items-center justify-end gap-1 pb-2 pt-3"
              aria-label={label}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={`h-[22px] w-[22px] ${active ? "text-orange-400" : "text-zinc-500"}`} />
              <span className={`text-[10px] font-medium ${active ? "text-orange-400" : "text-zinc-500"}`}>
                {label}
              </span>
            </button>
          ),
        )}
      </nav>
    </div>
  );
}
