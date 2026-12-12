import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, Crown, Loader2, Sparkles } from "lucide-react";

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

  return (
    <ProUpgradeContext.Provider value={contextValue}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[min(92dvh,900px)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto border border-white/15 bg-[#101011]/95 p-0 text-zinc-100 shadow-[0_28px_100px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:w-[calc(100%-2rem)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.17),transparent_70%)]" />
          <div className="relative p-4 sm:p-7">
            <DialogHeader className="pr-7 text-left">
              <div className="mb-2 flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-orange-300/25 bg-orange-400/10 text-orange-200">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-orange-200/75">PLAYR1 / Player development</span>
              </div>
              <DialogTitle className="font-heading text-2xl font-black uppercase tracking-wide text-white sm:text-3xl">
                {feature ? `Unlock ${feature} with PLAYR1 Pro` : "Train without a ceiling"}
              </DialogTitle>
              <DialogDescription className="max-w-xl text-sm leading-relaxed text-zinc-400">
                Get more from Coach P, save more workouts, and keep progressing with deeper feedback.
              </DialogDescription>
            </DialogHeader>

            {checkoutStatus === "success" && (
              <div role="status" className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                {isPro ? "Your PLAYR1 Pro access is active." : "Checkout completed. We’re confirming your Pro access now."}
              </div>
            )}
            {checkoutStatus === "cancelled" && (
              <div role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-300">
                Checkout was cancelled. Your current plan has not changed.
              </div>
            )}

            {isLoading ? (
              <div aria-label="Loading plan details" className="mt-6 space-y-3">
                <div className="h-14 animate-pulse rounded-2xl bg-white/[0.06]" />
                <div className="h-28 animate-pulse rounded-2xl bg-white/[0.06]" />
                <div className="h-44 animate-pulse rounded-2xl bg-white/[0.06]" />
              </div>
            ) : isError || !subscription ? (
              <Card className="mt-5 border-white/10 bg-white/[0.04]">
                <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-semibold text-white">Plan details are taking a breather.</p>
                    <p className="mt-1 text-sm text-zinc-400">Try again to load your current access and billing options.</p>
                  </div>
                  <Button type="button" variant="outline" onClick={() => void refetch()} className="border-white/15 bg-white/[0.04] text-zinc-100 hover:bg-white/10">
                    Try again
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Current access</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge className={isPro
                        ? "border border-orange-300/25 bg-orange-400/15 text-orange-100 hover:bg-orange-400/15"
                        : "border border-white/10 bg-white/[0.07] text-zinc-200 hover:bg-white/[0.07]"}
                      >{currentPlan}</Badge>
                      <span className="text-xs text-zinc-400">{statusLabel}</span>
                      {isPro && currentInterval && <span className="text-xs text-zinc-500">{currentInterval}</span>}
                    </div>
                  </div>
                  {isPro && periodEnd && (
                    <p className="text-xs text-zinc-400">
                      {subscription.cancelAtPeriodEnd ? "Access through" : "Renews"} <span className="text-zinc-200">{periodEnd}</span>
                      {subscription.cancelAtPeriodEnd && <span className="ml-2 text-amber-200">Cancellation scheduled</span>}
                    </p>
                  )}
                  {isPro && subscription.cancelAtPeriodEnd && !periodEnd && (
                    <p className="text-xs font-semibold text-amber-200">Cancellation scheduled</p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <section className={`rounded-2xl border p-4 ${!isPro ? "border-white/20 bg-white/[0.06]" : "border-white/10 bg-black/20"}`} aria-labelledby="free-plan-heading">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 id="free-plan-heading" className="font-heading text-lg font-bold uppercase tracking-wide text-zinc-100">Free</h3>
                      {!isPro && <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Current plan</span>}
                    </div>
                    <ul className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
                      <Feature>Drill catalog and daily suggestions</Feature>
                      <Feature>3 standard Coach P requests per UTC month</Feature>
                      <Feature>Build and log workouts; track game stats</Feature>
                      <Feature>Free programs and Day 1 course previews</Feature>
                      <Feature>Profile, dashboard analytics, and training history</Feature>
                      <Feature>Save up to 3 non-assigned workouts</Feature>
                    </ul>
                    {!isPro && (
                      <p className="mt-3 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-zinc-400">
                        Coach P this month: {subscription.coachP.used} used
                        {coachPUnlimited
                          ? " · Unlimited usage on this account; other Pro access remains separate."
                          : ` of ${subscription.coachP.limit ?? 3}${subscription.coachP.remaining !== null ? ` · ${subscription.coachP.remaining} remaining` : ""}`}
                      </p>
                    )}
                  </section>
                  <section className={`rounded-2xl border p-4 ${isPro ? "border-orange-300/35 bg-orange-400/[0.07]" : "border-orange-300/20 bg-orange-400/[0.025]"}`} aria-labelledby="pro-plan-heading">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 id="pro-plan-heading" className="flex items-center gap-2 font-heading text-lg font-bold uppercase tracking-wide text-orange-100">
                        Pro <Sparkles className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
                      </h3>
                      {isPro && <span className="text-[9px] font-bold uppercase tracking-wider text-orange-200/75">Current plan</span>}
                    </div>
                    <ul className="space-y-2.5 text-xs leading-relaxed text-zinc-200">
                      <Feature pro>Unlimited standard Coach P</Feature>
                      <Feature pro>Unlimited saved personal workouts</Feature>
                      <Feature pro>Full courses (Day 1 is free) and Pro-marked programs</Feature>
                      <Feature pro>Journal Coach P analysis and chat</Feature>
                      <Feature pro>PLAYR1 Project check-ins and milestone completion</Feature>
                      <Feature pro>Human-built custom-workout requests</Feature>
                    </ul>
                    <p className="mt-3 border-t border-orange-200/10 pt-3 text-[10px] leading-relaxed text-zinc-400">
                      Active Shooting Cohort membership is a separate alternative for custom-workout requests. Pro does not include Cohort membership.
                    </p>
                  </section>
                </div>

                {!isPro && (
                  <div className="rounded-2xl border border-orange-200/20 bg-[linear-gradient(110deg,rgba(249,115,22,0.12),rgba(255,255,255,0.025)_55%)] p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-200/70">More reps. More feedback.</p>
                        <p className="mt-1 font-heading text-xl font-black uppercase text-white">PLAYR1 Pro</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-black tracking-tight text-orange-200">$9.99<span className="text-xs font-bold text-zinc-400"> / month</span></p>
                        <p className="text-[11px] text-zinc-400">$99.99/year, billed annually</p>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        onClick={() => checkout.mutate("month")}
                        disabled={checkout.isPending}
                        className="h-11 bg-orange-500 font-black text-zinc-950 hover:bg-orange-400 focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101011]"
                      >
                        {checkout.isPending ? "Opening checkout…" : "Start monthly · $9.99"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => checkout.mutate("year")}
                        disabled={checkout.isPending}
                        className="h-11 border-orange-200/25 bg-black/20 font-bold text-orange-100 hover:bg-orange-400/10 focus-visible:ring-2 focus-visible:ring-orange-200"
                      >
                        Annual · $99.99
                      </Button>
                    </div>
                    <p className="mt-3 text-center text-[10px] text-zinc-500">Cancel anytime.</p>
                  </div>
                )}

                {isPro && !isInfinity && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => portal.mutate()}
                    disabled={portal.isPending}
                    className="h-11 w-full border-orange-200/25 bg-white/[0.035] text-orange-100 hover:bg-orange-400/10"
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

function Feature({ children, pro = false }: { children: ReactNode; pro?: boolean }) {
  return (
    <li className="flex items-start gap-2">
      <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${pro ? "text-orange-300" : "text-zinc-500"}`} aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}
