import { UserRound } from "lucide-react";

type ThreeForThreeProfileActionProps = {
  completed: boolean;
  disabled?: boolean;
  onClick: () => void;
};

export function ThreeForThreeProfileAction({
  completed,
  disabled = false,
  onClick,
}: ThreeForThreeProfileActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Complete Your Profile"
      data-testid="button-three-for-three-complete-profile"
      className="group flex h-[94px] w-full min-w-0 cursor-pointer flex-row items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900 p-3 text-left text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:cursor-default disabled:hover:border-zinc-700/70 disabled:hover:bg-zinc-900 sm:h-[132px] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-zinc-900 to-black text-white shadow-[0_4px_14px_rgba(255,255,255,.06)] transition duration-300 group-hover:scale-105 group-hover:border-white/35 sm:h-12 sm:w-12" aria-hidden="true">
        <UserRound className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-3 sm:h-6 sm:w-6" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-[11px] uppercase leading-tight tracking-wide sm:text-sm">
          Complete Your Profile
        </span>
        <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">
          {completed ? "Your player card is ready" : "Add your player details"}
        </span>
      </span>
    </button>
  );
}
