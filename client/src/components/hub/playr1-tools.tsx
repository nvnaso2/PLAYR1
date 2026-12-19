import { BookMarked, Radar, Target, Trophy } from "lucide-react";

type Props = {
  onNavigate: (path: string) => void;
  unreadCount?: number;
  isProUser: boolean;
};

export function Playr1Tools({ onNavigate, unreadCount = 0, isProUser }: Props) {
  return (
    <section
      className="w-full shrink-0 space-y-3"
      aria-label="PLAYR1 Tools"
      data-testid="section-player-playr1-tools"
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">PLAYR1 TOOLS</p>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onNavigate("/challenges")}
          className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          aria-label="Challenges"
          data-testid="button-player-tools-challenges"
        >
          <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[20px] border border-orange-300/70 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 shadow-[0_7px_22px_rgba(249,115,22,0.24)] transition group-hover:scale-[1.03]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/90 bg-zinc-950 shadow-[0_2px_6px_rgba(0,0,0,0.4)]">
              <Trophy className="h-5 w-5 text-white" />
            </span>
          </span>
          <span className="text-[10px] font-bold leading-tight text-zinc-300">Challenges</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/journal")}
          className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          aria-label="Journal"
          data-testid="button-player-tools-journal"
        >
          <span className="relative flex h-[68px] w-[68px] items-center justify-center rounded-[18px] border border-[#f2e6cc] bg-gradient-to-br from-[#eee1c4] to-[#c9b894] shadow-[0_5px_18px_rgba(0,0,0,0.28)] transition group-hover:-translate-y-0.5">
            <span className="absolute inset-y-2 left-2 w-px bg-[#9c8765]/60" />
            <BookMarked className="h-8 w-8 text-[#423727]" strokeWidth={1.8} />
            <span className="absolute right-3 top-0 h-4 w-2 rounded-b-sm bg-orange-600" />
          </span>
          <span className="text-[10px] font-bold leading-tight text-zinc-300">Journal</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/lead-magnets")}
          className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          aria-label="Game Insights"
          data-testid="button-player-tools-game-insights"
        >
          <span className="relative flex h-[68px] w-[68px] items-center justify-center rounded-[20px] border border-white/45 bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,0.1),rgba(13,13,14,0.98)_72%)] shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_0_20px_rgba(255,255,255,0.12)] transition group-hover:scale-[1.04] group-hover:border-white/65 group-hover:shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_0_24px_rgba(255,255,255,0.18)]">
            <Radar className="h-8 w-8 text-white" strokeWidth={1.8} />
          </span>
          <span className="text-[10px] font-bold leading-tight text-zinc-300">Game Insights</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/shooting-cohort")}
          className="group relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          aria-label={unreadCount > 0 ? `Shooting Cohort, ${unreadCount} unread messages` : "Shooting Cohort"}
          data-testid="button-player-tools-shooting-cohort"
        >
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
          <span className="flex h-[68px] w-[68px] items-center justify-center rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 shadow-[0_0_16px_rgba(249,115,22,0.42),inset_0_2px_5px_rgba(255,255,255,0.4)] transition group-hover:scale-[1.04]">
            <Target className="h-8 w-8 text-zinc-950" strokeWidth={2.6} />
          </span>
          {isProUser
            ? <span className="max-w-[100px] text-[10px] font-bold leading-tight text-zinc-300">Shooting Cohort</span>
            : <span className="sr-only">Shooting Cohort</span>}
        </button>
      </div>
    </section>
  );
}
