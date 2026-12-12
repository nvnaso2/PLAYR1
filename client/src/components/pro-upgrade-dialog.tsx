import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, Crown, Loader2 } from "lucide-react";
import { FREE_PRO_FEATURE_MATRIX, type PlanMatrixValue } from "@shared/free-pro-feature-matrix";

type SubscriptionState = {
  plan: "free" | "pro" | "pro-infinity";
  status: string;
  interval: "month" | "year" | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  coachP: {
    used: number;
    limit: number | null;
    remaining: number | null;
    monthKey: string;
  };
};

type ProUpgradeContextValue = {
  openProOffer: (feature?: string, returnStatus?: "success" | "cancelled" | null) => void;
};

const ProUpgradeContext = createContext<ProUpgradeContextValue | null>(null);

export function useProUpgrade() {
  const context = useContext(ProUpgradeContext);
  if (!context) throw new Error("useProUpgrade must be used inside ProUpgradeProvider");
  return context;
}

export function ProUpgradeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [feature, setFeature] = useState<string>();
  const [checkoutStatus, setCheckoutStatus] = useState<"success" | "cancelled" | null>(null);

  const { data: subscription, isLoading, isError, refetch } = useQuery<SubscriptionState>({
    queryKey: ["/api/billing/subscription"],
    enabled: open,
    staleTime: 0,
    refetchInterval: (query) =>
      checkoutStatus === "success" && query.state.data?.plan === "free" ? 2500 : false,
  });

  const checkout = useMutation({
    mutationFn: async (interval: "month" | "year") => {
      const response = await apiRequest("POST", "/api/billing/checkout", { interval });
      const result = await response.json() as { url?: string };
      if (typeof result.url !== "string" || !result.url) throw new Error("The checkout link could not be created.");
      return { url: result.url };
    },
    onSuccess: ({ url }) => {
      window.location.href = url;
    },
  });

  const portal = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/billing/portal");
      const result = await response.json() as { url?: string };
      if (typeof result.url !== "string" || !result.url) throw new Error("The subscription portal could not be opened.");
      return { url: result.url };
    },
    onSuccess: ({ url }) => {
      window.location.href = url;
    },
  });

  const contextValue = useMemo<ProUpgradeContextValue>(() => ({
    openProOffer: (nextFeature, nextCheckoutStatus = null) => {
      setFeature(nextFeature);
      setCheckoutStatus(nextCheckoutStatus);
      setOpen(true);
      void refetch();
    },
  }), [refetch]);

  const isInfinity = subscription?.plan === "pro-infinity";
  const isPro = subscription?.plan === "pro" || isInfinity;
  const currentPlan = isInfinity ? "Pro Infinity" : isPro ? "PLAYR1 Pro" : "Free";
  const currentInterval = subscription?.interval === "month"
    ? "Monthly"
    : subscription?.interval === "year"
      ? "Annual"
      : null;
  const statusLabel = subscription?.status === "active"
    ? "Active"
    : subscription?.status === "trialing"
      ? "Free trial"
      : subscription?.status === "past_due"
        ? "Payment needs attention"
        : subscription?.status === "pro-infinity"
          ? "Admin-granted access"
          : subscription?.status === "canceled" || subscription?.status === "cancelled"
            ? "Canceled"
            : "Free";
  const periodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  const coachPUnlimited = subscription?.coachP.limit === null;
  const coachPUsage = subscription
    ? coachPUnlimited
      ? `${subscription.coachP.used} used · Unlimited${!isPro ? " on this account" : ""}`
      : `${subscription.coachP.used} of ${subscription.coachP.limit ?? 3} used${
          subscription.coachP.remaining === null ? "" : ` · ${subscription.coachP.remaining} remaining`
        }`
    : "";

  return (
    <ProUpgradeContext.Provider value={contextValue}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[min(92dvh,900px)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto border border-white/15 bg-[#0b0b0c]/95 p-0 text-zinc-100 shadow-[0_28px_100px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:w-[calc(100%-2rem)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.10),transparent_72%)]" />
          <div className="relative space-y-3 p-3 sm:space-y-4 sm:p-5">
            <DialogHeader className="pr-7 text-left">
              <div className="mb-1 flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-amber-300/30 bg-white/[0.04] text-amber-200">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">PLAYR1 Pro</span>
              </div>
              <DialogTitle className="font-heading text-xl font-black uppercase tracking-wide text-white sm:text-2xl">
                {feature ? `Pro · ${feature}` : "Free vs Pro"}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Compare current Free and PLAYR1 Pro features.
              </DialogDescription>
            </DialogHeader>

            {checkoutStatus === "success" && (
              <div role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-2 text-xs text-emerald-100">
                {isPro ? "Your PLAYR1 Pro access is active." : "Checkout completed. We’re confirming your Pro access now."}
              </div>
            )}
            {checkoutStatus === "cancelled" && (
              <div role="status" className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-zinc-300">
                Checkout was cancelled. Your current plan has not changed.
              </div>
            )}

            {isLoading ? (
              <div aria-label="Loading plan details" className="space-y-2">
                <div className="h-12 animate-pulse rounded-xl bg-white/[0.05]" />
                <div className="h-72 animate-pulse rounded-xl bg-white/[0.05]" />
                <div className="h-20 animate-pulse rounded-xl bg-white/[0.05]" />
              </div>
            ) : isError || !subscription ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-white">Plan details unavailable</p>
                  <p className="mt-1 text-xs text-zinc-400">Try again to reload your access and billing options.</p>
                </div>
                <Button type="button" variant="outline" onClick={() => void refetch()} className="h-9 border-white/15 bg-white/[0.04] text-xs text-zinc-100 hover:bg-white/10">
                  Try again
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">Current</span>
                    <Badge className={isPro
                      ? "border border-amber-300/25 bg-amber-200/[0.08] text-amber-100 hover:bg-amber-200/[0.08]"
                      : "border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.05]"}
                    >{currentPlan}</Badge>
                    {statusLabel !== "Free" && <span className="text-[11px] text-zinc-400">{statusLabel}</span>}
                    {isPro && currentInterval && <span className="text-[10px] text-zinc-500">{currentInterval}</span>}
                    <span className="text-[10px] text-zinc-500">Coach P this UTC month: {coachPUsage}</span>
                  </div>
                  <div className="ml-auto text-right text-[10px] text-zinc-400">
                    {isPro && periodEnd && (
                      <p>
                        {subscription.cancelAtPeriodEnd ? "Through" : "Renews"} <span className="text-zinc-200">{periodEnd}</span>
                      </p>
                    )}
                    {isPro && subscription.cancelAtPeriodEnd && (
                      <p className="text-amber-200">Cancellation scheduled</p>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.025] shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] backdrop-blur-xl">
                  <table className="w-full table-fixed border-collapse text-left">
                    <colgroup>
                      <col className="w-[49%]" />
                      <col className="w-[23%]" />
                      <col className="w-[28%]" />
                    </colgroup>
                    <thead className="bg-white/[0.035]">
                      <tr>
                        <th scope="col" className="px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.13em] text-zinc-400 sm:px-3">Features</th>
                        <th scope="col" className="px-1 py-2 text-center text-[10px] font-bold uppercase tracking-[0.13em] text-zinc-400">Free</th>
                        <th scope="col" className="px-1 py-2 text-center text-[10px] font-bold uppercase tracking-[0.13em] text-amber-200">Pro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {FREE_PRO_FEATURE_MATRIX.map((row) => {
                        const freeValue = row.id === "coach-p" && !isPro && coachPUnlimited
                          ? "Unlimited"
                          : row.free;
                        return (
                          <tr key={row.id} className="border-t border-white/[0.07]">
                            <th scope="row" className="break-words px-2.5 py-2 text-[10px] font-medium leading-tight text-zinc-200 sm:px-3 sm:text-[11px]">
                              {row.feature}
                            </th>
                            <td className="px-1 py-2 text-center">
                              <PlanMatrixCell value={freeValue} />
                            </td>
                            <td className="px-1 py-2 text-center">
                              <PlanMatrixCell value={row.pro} pro />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <p className="text-[9px] leading-relaxed text-zinc-500 sm:text-[10px]">
                  3 standard Coach P requests / UTC month. Project discovery is quota-free.
                </p>
                <p className="text-[9px] leading-relaxed text-zinc-500 sm:text-[10px]">
                  Assigned workouts do not count toward Free’s 3-save limit. Shooting Cohort membership is separate and does not unlock other Pro features.
                  {!isPro && coachPUnlimited && " This account has unlimited Coach P only."}
                </p>

                {!isPro && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-300">PLAYR1 Pro</p>
                      <p className="text-right text-[11px] font-semibold text-zinc-100">
                        $9.99 <span className="font-normal text-zinc-400">/ month</span>
                        <span className="ml-2 text-zinc-400">$99.99 / year</span>
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        onClick={() => checkout.mutate("month")}
                        disabled={checkout.isPending}
                        className="h-9 bg-orange-500 px-2 text-[11px] font-bold text-zinc-950 hover:bg-orange-400 focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101011]"
                      >
                        {checkout.isPending ? "Opening…" : "Monthly · $9.99"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => checkout.mutate("year")}
                        disabled={checkout.isPending}
                        className="h-9 border-white/15 bg-white/[0.03] px-2 text-[11px] font-semibold text-zinc-100 hover:border-amber-200/40 hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-amber-200"
                      >
                        Annual · $99.99
                      </Button>
                    </div>
                  </div>
                )}

                {isPro && !isInfinity && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => portal.mutate()}
                    disabled={portal.isPending}
                    className="h-9 w-full border-white/15 bg-white/[0.03] text-xs font-semibold text-zinc-100 hover:border-amber-200/40 hover:bg-white/[0.07]"
                  >
                    {portal.isPending ? "Opening subscription settings…" : "Manage subscription"}
                  </Button>
                )}

                {(checkout.isError || portal.isError) && (
                  <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-200">
                    {checkout.error instanceof Error
                      ? checkout.error.message
                      : portal.error instanceof Error
                        ? portal.error.message
                        : "Billing could not be opened. Please try again."}
                  </p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </ProUpgradeContext.Provider>
  );
}

function PlanMatrixCell({ value, pro = false }: { value: PlanMatrixValue; pro?: boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <Check className={`mx-auto h-3.5 w-3.5 ${pro ? "text-amber-200" : "text-zinc-300"}`} aria-label="Included" />
    ) : (
      <span className="text-xs text-zinc-600" aria-label="Not included">—</span>
    );
  }

  return (
    <span
      className={`block break-words text-[9px] font-semibold leading-tight sm:text-[10px] ${
        pro ? "text-amber-100" : "text-zinc-300"
      }`}
      aria-label={value === "Unlimited" ? "Unlimited" : value}
    >
      {value}
    </span>
  );
}
