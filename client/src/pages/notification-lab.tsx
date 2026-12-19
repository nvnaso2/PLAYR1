import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Bell, Check, LoaderCircle, Send, X } from "lucide-react";
import { NOTIFICATION_CATALOG, SETTINGS_NOTIFICATION_GROUPS } from "@shared/notification-catalog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { Button } from "@/components/ui/button";

type TestResult = "sent" | "no_subscription" | "not_configured" | "disabled" | "delivery_failed" | "setup_required" | "unsupported";

const resultCopy: Record<TestResult, { title: string; detail: string }> = {
  sent: { title: "Sent", detail: "Test notification sent to your subscribed device." },
  no_subscription: { title: "Not sent", detail: "No push subscription found for your account on this device." },
  not_configured: { title: "Not sent", detail: "Push delivery is not configured in this environment." },
  disabled: { title: "Not sent", detail: "Push notifications are disabled for this account." },
  delivery_failed: { title: "Delivery failed", detail: "The push could not be delivered. Try again in a moment." },
  setup_required: { title: "Not sent", detail: "Allow push notifications for this device, then tap Send sample again." },
  unsupported: { title: "Not sent", detail: "Push notifications are not available in this app or browser." },
};

function isTestResult(value: unknown): value is TestResult {
  return typeof value === "string" && value in resultCopy;
}

export default function NotificationLabPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const push = usePushNotifications();
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, TestResult>>({});

  const sendTest = async (notificationId: string) => {
    setSendingId(notificationId);
    setResults((current) => {
      const next = { ...current };
      delete next[notificationId];
      return next;
    });
    try {
      if (!push.isSupported) {
        const result: TestResult = "unsupported";
        setResults((current) => ({ ...current, [notificationId]: result }));
        toast({ title: resultCopy[result].title, description: resultCopy[result].detail, variant: "destructive" });
        return;
      }
      if (!push.isSubscribed) {
        const subscribed = await push.subscribe();
        if (!subscribed) {
          const result: TestResult = "setup_required";
          setResults((current) => ({ ...current, [notificationId]: result }));
          toast({
            title: resultCopy[result].title,
            description: push.error || resultCopy[result].detail,
            variant: "destructive",
          });
          return;
        }
      }
      const response = await apiRequest("POST", "/api/notifications/test", { notificationId });
      const payload = await response.json() as { result?: unknown };
      const result = isTestResult(payload?.result) ? payload.result : "delivery_failed";
      const copy = resultCopy[result];
      setResults((current) => ({ ...current, [notificationId]: result }));
      toast({
        title: result === "sent" ? "Test notification sent" : copy.title,
        description: copy.detail,
        variant: result === "sent" ? "default" : "destructive",
      });
    } catch {
      const result: TestResult = "delivery_failed";
      setResults((current) => ({ ...current, [notificationId]: result }));
      toast({ title: resultCopy[result].title, description: resultCopy[result].detail, variant: "destructive" });
    } finally {
      setSendingId(null);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#090909] px-4 py-4 text-zinc-100 sm:px-6 sm:py-6">
      <div className="mx-auto w-full max-w-2xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/admin?tab=home")}
          className="-ml-2 mb-4 h-9 gap-2 rounded-full px-3 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Admin Home
        </Button>

        <header className="mb-5 flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600/15 text-orange-500">
            <Bell className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold uppercase tracking-wide text-white">Notification Lab</h1>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Send a sample to your own account. If this device is not registered yet, the first tap will ask for notification permission.
            </p>
            {push.isLoading && <p className="mt-1 text-xs text-zinc-500">Checking this device’s push setup…</p>}
            {push.error && <p role="alert" className="mt-1 text-xs text-red-300">{push.error}</p>}
          </div>
        </header>

        <section aria-label="Notification samples" className="space-y-6">
          {SETTINGS_NOTIFICATION_GROUPS.map((group) => (
            <section key={group.audience} aria-labelledby={`notification-group-${group.audience}`}>
              <h2
                id={`notification-group-${group.audience}`}
                className="mb-1 border-b border-white/[0.12] pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500"
              >
                {group.title}
              </h2>
              <div>
                {group.items.map(({ category, label }) => {
                  const item = NOTIFICATION_CATALOG.find((entry) => entry.category === category);
                  if (!item) return null;
                  const result = results[item.id];
                  const isSending = sendingId === item.id;
                  const copy = result ? resultCopy[result] : null;
                  return (
                    <div key={category} className="border-b border-white/[0.08] last:border-0">
                      <div className="flex min-h-[54px] items-center justify-between gap-3 py-2">
                        <span className="min-w-0 flex-1 text-[13px] leading-snug text-zinc-300 sm:text-sm">
                          {label}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => sendTest(item.id)}
                          disabled={sendingId !== null || push.isLoading}
                          aria-label={`Send ${label} sample to my device`}
                          className="h-8 shrink-0 gap-1.5 rounded-full border-orange-700/60 bg-orange-700/15 px-3 text-[11px] font-semibold text-orange-200 hover:border-orange-500 hover:bg-orange-700/25 hover:text-white disabled:opacity-45"
                        >
                          {isSending
                            ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                            : result === "sent"
                              ? <Check className="h-3.5 w-3.5" />
                              : result
                                ? <X className="h-3.5 w-3.5" />
                                : <Send className="h-3.5 w-3.5" />}
                          <span>{isSending ? "Sending" : "Send sample"}</span>
                        </Button>
                      </div>
                      {copy && (
                        <p
                          role={result === "sent" ? "status" : "alert"}
                          className={`pb-2 text-[11px] leading-relaxed ${result === "sent" ? "text-orange-300" : "text-red-300"}`}
                        >
                          <span className="font-semibold">{copy.title}.</span> {copy.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </section>
      </div>
    </main>
  );
}
