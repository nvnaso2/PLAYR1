import { useState } from "react";
import {
  ArrowUp,
  BarChart3,
  BotMessageSquare,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  History,
  Home,
  Menu,
  MessageSquarePlus,
  Target,
  UserCircle,
  X,
} from "lucide-react";
import "./_group.css";

const starterPrompts = [
  { label: "Build my next workout", icon: Dumbbell, featured: true, index: "01" },
  { label: "Find my biggest opportunity", icon: Target, index: "02" },
  { label: "Review my last training session", icon: History, index: "03" },
  { label: "Prepare for my next game", icon: CalendarDays, index: "04" },
];

const recentConversations = [
  { title: "Finishing through contact", detail: "Yesterday · 8 messages" },
  { title: "A better warm-up routine", detail: "Mon, May 13 · 5 messages" },
  { title: "Getting ready for tryouts", detail: "May 10 · 12 messages" },
];

export function CoachPRefresh() {
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sentMessage, setSentMessage] = useState("");
  const [activeTab, setActiveTab] = useState("Coach P");

  const sendMessage = () => {
    const message = draft.trim();
    if (!message) return;
    setSentMessage(message);
    setDraft("");
  };

  return (
    <div className="relative mx-auto flex h-[100dvh] min-h-[700px] w-full max-w-[480px] flex-col overflow-hidden bg-[#0c0d0d] text-[#f6f2eb] [font-family:DM_Sans,sans-serif]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.075]"
        style={{
          backgroundImage:
            "linear-gradient(90deg, transparent 49.8%, rgba(245,239,226,.48) 50%, transparent 50.2%), linear-gradient(0deg, transparent 49.8%, rgba(245,239,226,.34) 50%, transparent 50.2%)",
          backgroundSize: "100% 100%",
          maskImage: "linear-gradient(to bottom, transparent 8%, black 27%, black 78%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[27%] h-[280px] w-[280px] -translate-x-1/2 rounded-full border border-[#f3eee5]/[0.08]"
      />

      <header className="relative z-20 flex h-[60px] shrink-0 items-center justify-start border-b border-white/[0.07] px-4">
        <button
          onClick={() => setHistoryOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-transparent text-[#b6b4ac] transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1783c]"
          aria-label="Open Coach P conversations"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      </header>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4">
        <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-0 pb-5 pt-7">
          <div className="mx-auto w-full max-w-[430px]">
            {sentMessage ? (
              <div className="animate-[coachFade_.28s_ease-out]">
                <div className="mb-8 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8d8d83]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ef7840]" />
                  NEW SESSION
                </div>
                <div className="ml-auto max-w-[88%] rounded-[20px] rounded-br-[5px] border border-[#ee7740]/25 bg-[#30221b] px-4 py-3.5 text-[15px] leading-6 text-[#f7e8dc]">
                  {sentMessage}
                </div>
                <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#151615] p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1783c]/10 text-[#f1783c]">
                    <Target className="h-4 w-4" />
                  </div>
                  <p className="text-sm leading-5 text-[#aaa99f]">Your message is ready for Coach P. This preview keeps your conversation local.</p>
                </div>
                <button
                  onClick={() => {
                    setSentMessage("");
                    setDraft("");
                  }}
                  className="mt-5 text-xs font-semibold uppercase tracking-[0.15em] text-[#f18a53] hover:text-[#ffad7f]"
                >
                  Start another
                </button>
              </div>
            ) : (
              <>
                <div className="mb-7">
                  <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8f9188]">
                    <span className="h-px w-6 bg-[#ef7840]" />
                    A sharper next step
                  </div>
                  <h1 className="max-w-[370px] text-[34px] font-semibold leading-[1.02] tracking-[-0.055em] text-[#f4f0e8] sm:text-[39px]">
                    What are you
                    <br />
                    <span className="text-[#f17b43]">working on?</span>
                  </h1>
                  <p className="mt-3 max-w-[300px] text-[13px] leading-5 text-[#92938b]">
                    Bring me the part of your game you want to move forward.
                  </p>
                </div>

                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.19em] text-[#777971]">Pick a starting point</span>
                  <span className="font-mono text-[10px] text-[#686a64]">04 OPTIONS</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {starterPrompts.map(({ label, icon: Icon, featured, index }) => (
                    <button
                      key={label}
                      onClick={() => setDraft(label)}
                      className={`group relative flex min-h-[66px] items-center gap-3 overflow-hidden rounded-[15px] border px-3.5 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1783c] ${
                        featured
                          ? "border-[#f1783c]/40 bg-[#291d17] hover:border-[#f1783c]/75 hover:bg-[#332219]"
                          : "border-white/[0.09] bg-[#151615]/90 hover:border-white/[0.18] hover:bg-[#1b1c1a]"
                      }`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        featured ? "bg-[#ef7840]/15 text-[#f58a51]" : "bg-[#242522] text-[#aaa99f]"
                      }`}>
                        <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium leading-[1.25rem] text-[#e8e5dd]">{label}</span>
                        <span className="mt-0.5 block font-mono text-[9px] tracking-[0.12em] text-[#74766f]">START HERE · {index}</span>
                      </span>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${featured ? "text-[#f1783c]" : "text-[#70716b]"}`} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        <div className="relative z-30 shrink-0 bg-[#0c0d0d] pb-4 pt-2">
          <div className="relative flex min-h-[54px] items-center gap-2 rounded-[19px] border border-white/[0.12] bg-[#171817] px-2.5 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.32)] transition-colors focus-within:border-[#f1783c]/60">
            <textarea
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask Coach P about your game..."
              className="max-h-24 min-h-[38px] min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent px-2 py-2 text-[14px] leading-5 text-[#f2eee6] outline-none placeholder:text-[#777971]"
              aria-label="Message Coach P"
            />
            <button
              onClick={sendMessage}
              disabled={!draft.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#f1783c] text-[#1d120c] transition-colors hover:bg-[#ff925a] disabled:cursor-not-allowed disabled:bg-[#35332f] disabled:text-[#77746d]"
              aria-label="Send message"
            >
              <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between px-1">
            <span className="text-[10px] tracking-wide text-[#666861]">Practical coaching. Your pace.</span>
            <span className="hidden text-[10px] tracking-wide text-[#666861] sm:block">ENTER TO SEND</span>
          </div>
        </div>
      </main>

      <nav
        aria-label="Main app navigation"
        className="relative z-50 flex h-[78px] shrink-0 items-end justify-around border-t border-white/[0.08] bg-[#101110] pb-2"
      >
        {[
          { label: "Train", icon: Dumbbell },
          { label: "Dashboard", icon: BarChart3 },
          { label: "Hub", icon: Home, center: true },
          { label: "Coach P", icon: BotMessageSquare },
          { label: "Profile", icon: UserCircle },
        ].map(({ label, icon: Icon, center }) =>
          center ? (
            <button
              key={label}
              onClick={() => setActiveTab(label)}
              className="relative flex flex-1 flex-col items-center justify-end pb-2 pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1783c]"
              aria-label={label}
              aria-current={activeTab === label ? "page" : undefined}
            >
              <span className={`-mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ffb27f]/40 shadow-[0_10px_24px_rgba(0,0,0,.36)] transition-colors ${
                activeTab === label ? "bg-[#ed783e]" : "bg-gradient-to-br from-[#d96934] to-[#9e4827]"
              }`}>
                <Icon className="h-6 w-6 text-white" />
              </span>
              <span className={`mt-1 text-[10px] font-medium ${activeTab === label ? "text-[#f18a53]" : "text-[#777971]"}`}>{label}</span>
            </button>
          ) : (
            <button
              key={label}
              onClick={() => setActiveTab(label)}
              className="flex flex-1 flex-col items-center justify-end gap-1 pb-2 pt-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1783c]"
              aria-label={label}
              aria-current={activeTab === label ? "page" : undefined}
            >
              <Icon className={`h-[22px] w-[22px] ${activeTab === label ? "text-[#f18a53]" : "text-[#777971]"}`} />
              <span className={`text-[10px] font-medium ${activeTab === label ? "text-[#f18a53]" : "text-[#777971]"}`}>{label}</span>
            </button>
          ),
        )}
      </nav>

      {historyOpen && (
        <div className="absolute inset-0 z-[60] flex">
          <button
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            aria-label="Close conversations"
            onClick={() => setHistoryOpen(false)}
          />
          <aside className="relative flex h-full w-[min(330px,88vw)] flex-col border-r border-white/10 bg-[#141514] shadow-2xl">
            <div className="flex items-start justify-between border-b border-white/[0.08] px-5 pb-5 pt-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f1783c]">COACH P / ARCHIVE</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#f4f0e8]">Your conversations</h2>
                <p className="mt-1 text-xs text-[#85867f]">Pick up where you left off.</p>
              </div>
              <button onClick={() => setHistoryOpen(false)} className="rounded-full p-2 text-[#9b9c95] hover:bg-white/[0.07] hover:text-white" aria-label="Close conversations">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-4 py-4">
              <button
                onClick={() => {
                  setSentMessage("");
                  setDraft("");
                  setHistoryOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl bg-[#e8783e] px-4 py-3 text-left text-sm font-semibold text-[#1e130e] transition-colors hover:bg-[#ff925a]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                New conversation
              </button>
            </div>
            <div className="px-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#70726b]">Recent</div>
            <div className="space-y-1 px-2">
              {recentConversations.map((conversation) => (
                <button
                  key={conversation.title}
                  onClick={() => {
                    setSentMessage(conversation.title);
                    setHistoryOpen(false);
                  }}
                  className="group flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition-colors hover:bg-white/[0.06]"
                >
                  <span>
                    <span className="block text-sm text-[#dedbd3]">{conversation.title}</span>
                    <span className="mt-1 block text-[11px] text-[#777971]">{conversation.detail}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#686a63] transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
            <div className="mt-auto border-t border-white/[0.08] p-5 text-xs leading-5 text-[#74766f]">
              Saved coaching threads stay here, ready for your next session.
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
