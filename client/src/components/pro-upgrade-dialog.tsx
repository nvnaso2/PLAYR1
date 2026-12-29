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
import { getFreeProFeatureMatrix, type PlanMatrixValue } from "@shared/free-pro-feature-matrix";
import { isNativeIosPurchase, useRevenueCatPurchases } from "@/hooks/use-revenuecat-purchases";
import type { PurchasesPackage } from "@revenuecat/purchases-capacitor";

type SubscriptionState = {
  plan: "free" | "pro" | "pro-infinity";
  status: string;
  billingSource: "stripe" | "app_store" | "pro-infinity" | null;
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
  const [storeMessage, setStoreMessage] = useState<string | null>(null);
  const isNativeIos = isNativeIosPurchase();
  const nativeStore = useRevenueCatPurchases(open);

  const { data: subscription, isLoading, isError, refetch } = useQuery<SubscriptionState>({
    queryKey: ["/api/billing/subscription"],
    enabled: open,
    staleTime: 0,
    refetchInterval: (query) =>
      checkoutStatus === "success" && query.state.data?.plan === "free" ? 2500 : false,
  });
  const courseAvailability = useQuery<{ available: boolean }>({
    queryKey: ["/api/courses/availability"],
    enabled: open,
    staleTime: 0,
    refetchOnMount: "always",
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

  const monthlyPackage = nativeStore.offerings.find((item) => item.identifier === "$rc_monthly");
  const annualPackage = nativeStore.offerings.find((item) => item.identifier === "$rc_annual");

  const nativePurchase = useMutation({
    mutationFn: (aPackage: PurchasesPackage) => nativeStore.purchasePackage(aPackage),
    onMutate: () => setStoreMessage(null),
    onSuccess: ({ verifiedActive, customerHasPro }) => {
      if (verifiedActive) {
        setCheckoutStatus("success");
        setStoreMessage("Your App Store subscription is active.");
        void refetch();
      } else {
        setStoreMessage(customerHasPro
          ? "Apple confirmed the purchase. PLAYR1 is still syncing your access."
          : "Apple has not confirmed an active subscription yet. Your access will update after confirmation.");
      }
    },
    onError: (error) => {
      setStoreMessage(nativeStore.isPurchaseCancelled(error)
        ? "Purchase canceled. Your plan has not changed."
        : error instanceof Error ? error.message : "Apple could not complete the purchase.");
    },
  });

  const restore = useMutation({
    mutationFn: () => nativeStore.restorePurchases(),
    onMutate: () => setStoreMessage(null),
    onSuccess: ({ verifiedActive, customerHasPro }) => {
      if (verifiedActive) {
        setStoreMessage("Your App Store subscription has been restored.");
        void refetch();
      } else {
        setStoreMessage(customerHasPro
          ? "Apple found your purchase. PLAYR1 is still syncing your access."
          : "No active PLAYR1 Pro subscription was found for this Apple account.");
      }
    },
    onError: (error) => {
      setStoreMessage(error instanceof Error ? error.message : "Purchases could not be restored.");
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
  const coachPUnlimited = subscription?.coachP.limit === null;
  const featureMatrix = getFreeProFeatureMatrix(
    courseAvailability.data?.available === true && !courseAvailability.isFetching,
  );
  return (
    <ProUpgradeContext.Provider value={contextValue}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="box-border flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-3xl flex-col overflow-hidden border border-orange-500/25 bg-[#080808] p-0 text-zinc-100 shadow-[0_28px_100px_rgba(0,0,0,0.78)]">
          <div className="relative min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 sm:space-y-5 sm:p-6">
            <DialogHeader className="pr-7 text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/[0.06] text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,.16),0_6px_20px_rgba(0,0,0,.2)] backdrop-blur-xl">
                      <Crown className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-300">PLAYR1 Pro</span>
                  </div>
                  <DialogTitle className="break-words font-heading text-2xl font-black uppercase tracking-wide text-white sm:text-3xl">
                    {feature ? `Pro · ${feature}` : "Free vs Pro"}
                  </DialogTitle>
                </div>
                {!isLoading && !isError && subscription && (
                  <div className="shrink-0">
                    {isPro ? (
                      <Badge className="inline-flex h-10 min-w-[120px] items-center gap-2 rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3 text-[11px] font-black tracking-[0.04em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,0.35)] hover:brightness-110">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-orange-400/60 bg-[#150b06] text-orange-300">
                          <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        {currentPlan}
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => isNativeIos
                          ? monthlyPackage && nativePurchase.mutate(monthlyPackage)
                          : checkout.mutate("month")}
                        disabled={isNativeIos
                          ? nativeStore.setupState !== "ready" || !monthlyPackage || nativePurchase.isPending
                          : checkout.isPending}
                        aria-label="Free plan. Upgrade to PLAYR1 Pro."
                        className="h-9 min-w-[164px] rounded-full border border-orange-200/80 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3 text-[11px] font-black tracking-[0.04em] text-zinc-950 shadow-[0_0_18px_rgba(249,115,22,0.35)] transition hover:brightness-110 hover:shadow-[0_0_24px_rgba(249,115,22,0.5)] focus-visible:ring-2 focus-visible:ring-orange-200/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] sm:h-10 sm:px-4"
                      >
                        {(checkout.isPending || nativePurchase.isPending)
                          ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Opening checkout" />
                          : (
                            <>
                              <span className="mr-1.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-orange-400/60 bg-[#150b06] text-orange-300">
                                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                              <span>Free <span className="mx-0.5 opacity-50">·</span> Upgrade</span>
                            </>
                          )}
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <DialogDescription className="sr-only">
                Compare current Free and PLAYR1 Pro features.
              </DialogDescription>
            </DialogHeader>
            <p className="text-xs leading-relaxed text-zinc-300">
              {courseAvailability.data?.available === true && !courseAvailability.isFetching
                ? "PLAYR1 Pro adds unlimited workouts, full course access, and unlimited Coach P. The full drill library remains available."
                : "PLAYR1 Pro adds unlimited workouts and Coach P access. The full drill library remains available, and courses are coming soon."}
            </p>

            {checkoutStatus === "success" && !isNativeIos && (
              <div role="status" className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-2 text-xs text-emerald-100">
                {isPro ? "Your PLAYR1 Pro access is active." : "Checkout completed. We’re confirming your Pro access now."}
              </div>
            )}
            {checkoutStatus === "cancelled" && (
              <div role="status" className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-zinc-300">
                Checkout was cancelled. Your current plan has not changed.
              </div>
            )}
            {storeMessage && (
              <div role="status" className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-xs text-zinc-200">
                {storeMessage}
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
                {isPro && subscription.cancelAtPeriodEnd && (
                  <p className="text-right text-[10px] text-orange-200">Cancellation scheduled</p>
                )}
                <div className="-mx-4 border-y border-white/10 bg-white/[0.015] sm:-mx-6">
                  <table className="w-full table-fixed border-collapse text-left">
                    <colgroup>
                      <col className="w-[48%]" />
                      <col className="w-[24%]" />
                      <col className="w-[28%]" />
                    </colgroup>
                    <thead className="bg-white/[0.035]">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.13em] text-zinc-400 sm:px-6 sm:text-xs">Features</th>
                        <th scope="col" className="px-1 py-3 text-center text-[11px] font-bold uppercase tracking-[0.13em] text-zinc-400 sm:text-xs">Free</th>
                        <th scope="col" className="px-1 py-3 text-center text-[11px] font-bold uppercase tracking-[0.13em] text-orange-500 sm:text-xs">Pro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {featureMatrix.map((row) => {
                        const freeValue = row.id === "coach-p" && !isPro && coachPUnlimited
                          ? "Unlimited"
                          : row.free;
                        return (
                          <tr key={row.id} className="border-t border-white/[0.07]">
                            <th scope="row" className="break-words px-4 py-3 text-xs font-medium leading-snug text-zinc-100 sm:px-6 sm:text-sm">
                              {row.feature}
                            </th>
                            <td className="px-1 py-3 text-center">
                              <PlanMatrixCell value={freeValue} />
                            </td>
                            <td className="px-1 py-3 text-center">
                              <PlanMatrixCell value={row.pro} pro />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {!isPro && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-300">PLAYR1 Pro</p>
                      {isNativeIos ? (
                        <p className="text-right text-xs font-semibold text-zinc-100 sm:text-sm">
                          Prices shown by the App Store for your region
                        </p>
                      ) : (
                        <p className="text-right text-xs font-semibold text-zinc-100 sm:text-sm">
                          $9.99 <span className="font-normal text-zinc-400">/ month</span>
                          <span className="ml-2 text-zinc-400">$99.99 / year</span>
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        onClick={() => isNativeIos
                          ? monthlyPackage && nativePurchase.mutate(monthlyPackage)
                          : checkout.mutate("month")}
                        disabled={isNativeIos
                          ? nativeStore.setupState !== "ready" || !monthlyPackage || nativePurchase.isPending
                          : checkout.isPending}
                        className="h-10 rounded-full border border-orange-400/80 bg-gradient-to-br from-orange-600 via-orange-500 to-orange-700 px-4 text-xs font-black text-zinc-950 shadow-[0_0_16px_rgba(194,65,12,0.28)] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101011]"
                      >
                        {isNativeIos
                          ? nativePurchase.isPending ? "Opening Apple…" : monthlyPackage
                            ? `Monthly · ${monthlyPackage.product.priceString}`
                            : nativeStore.offeringsLoading ? "Loading price…" : "Monthly unavailable"
                          : checkout.isPending ? "Opening…" : "Monthly · $9.99"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => isNativeIos
                          ? annualPackage && nativePurchase.mutate(annualPackage)
                          : checkout.mutate("year")}
                        disabled={isNativeIos
                          ? nativeStore.setupState !== "ready" || !annualPackage || nativePurchase.isPending
                          : checkout.isPending}
                        className="h-10 rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-orange-500"
                      >
                        {isNativeIos
                          ? nativePurchase.isPending ? "Opening Apple…" : annualPackage
                            ? `Annual · ${annualPackage.product.priceString}`
                            : nativeStore.offeringsLoading ? "Loading price…" : "Annual unavailable"
                          : "Annual · $99.99"}
                      </Button>
                    </div>
                    {isNativeIos && (
                      <div className="mt-3 space-y-2">
                        {nativeStore.setupState === "missing-config" && (
                          <p role="alert" className="text-xs text-amber-200">
                            In-app purchases are not configured on this iOS build.
                          </p>
                        )}
                        {nativeStore.setupState === "error" && (
                          <p role="alert" className="text-xs text-red-200">
                            The App Store purchase service could not be started. Try again after reopening the app.
                          </p>
                        )}
                        {nativeStore.offeringsError instanceof Error && (
                          <p role="alert" className="text-xs text-amber-200">
                            {nativeStore.offeringsError.message}
                          </p>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => restore.mutate()}
                          disabled={nativeStore.setupState !== "ready" || restore.isPending}
                          className="h-9 w-full rounded-full border-white/15 bg-white/[0.03] text-xs font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-white/[0.07]"
                        >
                          {restore.isPending ? "Restoring purchases…" : "Restore App Store purchases"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {isPro && !isInfinity && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => subscription.billingSource === "app_store"
                      ? void nativeStore.openSubscriptionManagement()
                      : portal.mutate()}
                    disabled={portal.isPending}
                    className="h-10 w-full rounded-full border-white/15 bg-white/[0.03] text-xs font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-white/[0.07]"
                  >
                    {portal.isPending ? "Opening subscription settings…" : "Manage subscription"}
                  </Button>
                )}

                {isNativeIos && isPro && subscription.billingSource === "app_store" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => restore.mutate()}
                    disabled={restore.isPending || nativeStore.setupState !== "ready"}
                    className="h-9 w-full rounded-full border-white/15 bg-white/[0.03] text-xs font-semibold text-zinc-100 hover:border-orange-500/50 hover:bg-white/[0.07]"
                  >
                    {restore.isPending ? "Restoring purchases…" : "Restore App Store purchases"}
                  </Button>
                )}

                {(checkout.isError || portal.isError ||
                  (nativePurchase.isError && !nativeStore.isPurchaseCancelled(nativePurchase.error)) ||
                  restore.isError) && (
                  <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-200">
                    {nativePurchase.isError && !nativeStore.isPurchaseCancelled(nativePurchase.error)
                      ? nativePurchase.error instanceof Error ? nativePurchase.error.message : "Apple could not complete the purchase."
                      : restore.isError
                        ? restore.error instanceof Error ? restore.error.message : "Purchases could not be restored."
                    : checkout.error instanceof Error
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
      <Check className={`mx-auto h-4 w-4 ${pro ? "text-orange-500" : "text-zinc-300"}`} aria-label="Included" />
    ) : (
      <span className="text-sm text-zinc-600" aria-label="Not included">—</span>
    );
  }

  return (
    <span
      className={`block break-words text-[11px] font-semibold leading-tight sm:text-xs ${
        pro ? "text-orange-500" : "text-zinc-300"
      }`}
      aria-label={value === "Unlimited" ? "Unlimited" : value}
    >
      {value}
    </span>
  );
}
