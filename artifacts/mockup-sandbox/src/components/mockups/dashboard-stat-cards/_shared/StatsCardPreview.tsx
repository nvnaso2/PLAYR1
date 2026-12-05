import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export type DashboardStat = {
  title: string;
  value: string;
  icon: ReactNode;
};

export function StatsCardPreview({
  title,
  value,
  icon,
  appearance,
}: DashboardStat & { appearance: "current" | "white-glow" }) {
  const current = appearance === "current";

  return (
    <Card
      className={
        current
          ? "min-w-0 border-zinc-800 bg-zinc-950/70 shadow-none transition-colors hover:border-orange-500/35"
          : "min-w-0 border-zinc-700/80 bg-black shadow-[0_0_14px_rgba(255,255,255,0.06)] transition-all hover:border-white/50 hover:shadow-[0_0_18px_rgba(255,255,255,0.16)]"
      }
    >
      <CardContent className="flex min-h-[68px] items-center px-2 py-2 sm:min-h-[78px] sm:px-3.5 sm:py-3">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <div
            className={
              current
                ? "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-orange-500/20 bg-orange-500/10 text-primary sm:h-8 sm:w-8 [&>svg]:h-4 [&>svg]:w-4 sm:[&>svg]:h-6 sm:[&>svg]:w-6"
                : "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-white/75 bg-black text-white shadow-[0_0_12px_rgba(255,255,255,0.28)] sm:h-8 sm:w-8 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:text-white sm:[&>svg]:h-6 sm:[&>svg]:w-6"
            }
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`truncate text-[8px] font-heading font-bold uppercase leading-tight tracking-[0.08em] sm:text-[10px] sm:tracking-[0.12em] ${
                current ? "text-zinc-500" : "text-zinc-400"
              }`}
            >
              {title}
            </p>
            <p className="mt-1 truncate text-[15px] font-black leading-none tabular-nums text-white sm:text-xl">
              {value}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
