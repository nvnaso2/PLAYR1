import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Purchases,
  isPurchasesError,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesPackage,
} from "@revenuecat/purchases-capacitor";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

const IOS_API_KEY = import.meta.env.VITE_REVENUECAT_IOS_API_KEY;
const PRO_ENTITLEMENT_ID = "playr1_pro";
let purchasesConfigured = false;
let configurationPromise: Promise<void> | null = null;
let currentRevenueCatUserId: string | null = null;

export const isNativeIosPurchase = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";

export type RevenueCatSetupState =
  | "unsupported"
  | "missing-config"
  | "initializing"
  | "ready"
  | "error";

export function useRevenueCatPurchases(enabled: boolean) {
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [setupState, setSetupState] = useState<RevenueCatSetupState>(
    isNativeIosPurchase() ? "initializing" : "unsupported",
  );
  useEffect(() => {
    if (!isNativeIosPurchase()) {
      setSetupState("unsupported");
      return;
    }
    if (!IOS_API_KEY) {
      setSetupState("missing-config");
      return;
    }
    if (authLoading) return;

    let cancelled = false;
    const configure = async () => {
      setSetupState("initializing");
      try {
        if (!purchasesConfigured) {
          configurationPromise ??= Purchases.configure({
            apiKey: IOS_API_KEY,
            appUserID: user?.id ?? undefined,
          });
          try {
            await configurationPromise;
            purchasesConfigured = true;
            currentRevenueCatUserId = user?.id ?? null;
          } catch (error) {
            configurationPromise = null;
            throw error;
          }
        } else if (user?.id && currentRevenueCatUserId !== user.id) {
          await Purchases.logIn({ appUserID: user.id });
          currentRevenueCatUserId = user.id;
        } else if (!user?.id && currentRevenueCatUserId) {
          await Purchases.logOut();
          currentRevenueCatUserId = null;
        }
        if (!cancelled) setSetupState("ready");
      } catch (error) {
        console.error("RevenueCat setup failed:", error);
        if (!cancelled) setSetupState("error");
      }
    };
    void configure();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user?.id]);

  const offeringsQuery = useQuery({
    queryKey: ["revenuecat-offerings", user?.id],
    queryFn: async () => {
      const offerings = await Purchases.getOfferings();
      if (!offerings.current) {
        throw new Error("App Store subscription options are not configured yet.");
      }
      return offerings.current.availablePackages;
    },
    enabled: enabled && isNativeIosPurchase() && setupState === "ready",
    staleTime: 5 * 60 * 1000,
  });

  const refreshSubscription = useCallback(async () => {
    const response = await apiRequest("POST", "/api/billing/revenuecat/refresh");
    await queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] });
    return await response.json() as { plan: string; status: string };
  }, [queryClient]);

  const purchasePackage = useCallback(async (aPackage: PurchasesPackage) => {
    const result = await Purchases.purchasePackage({ aPackage });
    const customerHasPro = Boolean(result.customerInfo.entitlements.active[PRO_ENTITLEMENT_ID]);
    let serverState = await refreshSubscription();
    for (let attempt = 0; customerHasPro && serverState.plan === "free" && attempt < 4; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 750));
      serverState = await refreshSubscription();
    }
    return {
      customerInfo: result.customerInfo,
      customerHasPro,
      verifiedActive: serverState.plan === "pro" || serverState.plan === "pro-infinity",
    };
  }, [refreshSubscription]);

  const restorePurchases = useCallback(async () => {
    const result = await Purchases.restorePurchases();
    const customerHasPro = Boolean(result.customerInfo.entitlements.active[PRO_ENTITLEMENT_ID]);
    let serverState = await refreshSubscription();
    for (let attempt = 0; customerHasPro && serverState.plan === "free" && attempt < 4; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 750));
      serverState = await refreshSubscription();
    }
    return {
      customerInfo: result.customerInfo,
      customerHasPro,
      verifiedActive: serverState.plan === "pro" || serverState.plan === "pro-infinity",
    };
  }, [refreshSubscription]);

  const openSubscriptionManagement = useCallback(async (customerInfo?: CustomerInfo) => {
    const info = isNativeIosPurchase()
      ? customerInfo ?? (await Purchases.getCustomerInfo()).customerInfo
      : undefined;
    const url = info?.managementURL ?? "https://apps.apple.com/account/subscriptions";
    await Browser.open({ url });
  }, []);

  const isPurchaseCancelled = useCallback((error: unknown) =>
    isPurchasesError(error) && error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR,
  []);

  return {
    setupState,
    offerings: offeringsQuery.data ?? [],
    offeringsLoading: offeringsQuery.isLoading,
    offeringsError: offeringsQuery.error,
    purchasePackage,
    restorePurchases,
    openSubscriptionManagement,
    isPurchaseCancelled,
  };
}
