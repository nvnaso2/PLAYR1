import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest, clearAuthToken } from "@/lib/queryClient";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import {
  Bell, BellOff, Loader2, LogOut, Trash2, X,
} from "lucide-react";

function PushNotificationToggle() {
  const { isSupported, isSubscribed, isLoading, error, subscribe, unsubscribe } = usePushNotifications();
  const { toast } = useToast();
  const { data: preferences } = useQuery<any>({ queryKey: ["/api/notifications/preferences"] });
  const updatePreferences = useMutation({
    mutationFn: async (pushEnabled: boolean) => apiRequest("PATCH", "/api/notifications/preferences", { pushEnabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications/preferences"] }),
  });
  const enabled = preferences?.pushEnabled ?? isSubscribed;
  const toggle = async (next: boolean) => {
    if (!isSupported) return;
    if (next) {
      const subscribed = await subscribe();
      if (subscribed) {
        updatePreferences.mutate(true);
      } else if (error) {
        toast({ title: "Notifications could not be enabled", description: error, variant: "destructive" });
      }
    } else {
      await unsubscribe();
      updatePreferences.mutate(false);
    }
  };
  return (
    <div className="shrink-0 border-b border-white/10 pb-2">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {isSubscribed
            ? <Bell className="h-4 w-4 shrink-0 text-orange-300" />
            : <BellOff className="h-4 w-4 shrink-0 text-zinc-400" />}
          <p className="truncate text-xs font-semibold text-zinc-100">Push notifications</p>
        </div>
        <Button
          variant={enabled ? "outline" : "default"}
          size="sm"
          onClick={() => toggle(!enabled)}
          disabled={isLoading || updatePreferences.isPending || !isSupported}
          className={enabled
            ? "h-8 shrink-0 rounded-full border border-white/20 bg-white/[0.04] px-3 text-[11px] font-semibold text-zinc-100 hover:bg-white/10"
            : "h-8 shrink-0 rounded-full border border-orange-300/70 bg-orange-500 px-3 text-[11px] font-bold text-black hover:bg-orange-400"}
          data-testid="button-push-notifications"
        >
          {isLoading || updatePreferences.isPending
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : !isSupported ? "Unavailable" : enabled ? "Disable" : "Enable"}
        </Button>
      </div>
      {error && (
        <p className="mt-1 text-[10px] leading-tight text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const PLAYER_NOTIFICATION_GROUPS = [
  ["connections", "Friend and connection invites"],
  ["challengeInvites", "Challenge invitations"],
  ["challengeUpdates", "Challenge updates"],
  ["messages", "Direct and group messages"],
  ["support", "PLAYR1 support messages"],
  ["drills", "Workouts and drills sent by PLAYR1"],
  ["programs", "New published programs"],
  ["friendActivity", "Friend community activity"],
  ["weeklySummary", "Weekly completed-work summary"],
  ["streakReminders", "Streak continuation reminders"],
  ["trainingSuggestions", "Suggested drill and workout reminders"],
] as const;

const ADMIN_NOTIFICATION_GROUPS = [
  ["adminInbox", "Player inbox messages"],
  ["adminCustomWorkouts", "Custom workout requests"],
  ["adminCommunity", "Community 3-pointer activity"],
  ["adminFeedback", "New feedback posts"],
  ["adminWeeklyDigest", "Weekly growth, usage, subscription, and revenue summary"],
] as const;

function NotificationCategorySettings({ isAdmin }: { isAdmin: boolean }) {
  const { data: preferences, isLoading } = useQuery<any>({ queryKey: ["/api/notifications/preferences"] });
  const updateCategory = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: boolean }) =>
      apiRequest("PATCH", "/api/notifications/preferences", { categories: { [key]: value } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications/preferences"] }),
  });

  const group = (title: string, items: readonly (readonly [string, string])[]) => (
    <div className="min-w-0">
      <p className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">{title}</p>
      {items.map(([key, label]) => (
        <div key={key} className="flex h-8 items-center justify-between gap-2 border-b border-white/[0.06] px-1 last:border-0">
          <span className="min-w-0 truncate text-[11px] leading-tight text-zinc-300">{label}</span>
          <Switch
            checked={preferences?.categories?.[key] !== false}
            onCheckedChange={(value) => updateCategory.mutate({ key, value })}
            disabled={!preferences?.pushEnabled || updateCategory.isPending || isLoading || !preferences}
            aria-label={label}
            className="scale-90"
            data-testid={`switch-notification-${key}`}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-0 flex-1 overflow-hidden">
      {isLoading || !preferences ? (
        <div className="flex h-full items-center justify-center text-[11px] text-zinc-500">Loading…</div>
      ) : (
        <div className={`grid h-full min-h-0 gap-x-4 ${isAdmin ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {group("Player notifications", PLAYER_NOTIFICATION_GROUPS)}
          {isAdmin && group("Admin notifications", ADMIN_NOTIFICATION_GROUPS)}
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { logout } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { data: userProfile } = useQuery<any>({ queryKey: ["/api/profile"] });
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const deleteAccountMutation = useMutation({
    mutationFn: async () => apiRequest("DELETE", "/api/auth/me"),
    onSuccess: () => {
      clearAuthToken();
      queryClient.clear();
      toast({ title: "Account deleted", description: "Your account has been permanently deleted." });
      setLocation("/auth");
    },
    onError: () => toast({ title: "Error", description: "Failed to delete account.", variant: "destructive" }),
  });

  return (
    <main
      className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col gap-3 overflow-hidden px-4 py-3 sm:px-6"
      data-testid="page-settings"
    >
      <header className="flex h-9 shrink-0 items-center justify-between gap-3">
        <h1 className="font-heading text-lg font-bold uppercase tracking-wide text-white">Settings</h1>
        <Button
          variant="outline"
          size="icon"
          onClick={() => window.history.back()}
          aria-label="Close settings"
          title="Close settings"
          className="h-9 w-9 shrink-0 rounded-full border border-white/15 bg-white/[0.04] text-white hover:border-orange-300/50 hover:bg-white/10"
          data-testid="button-close-settings"
        >
          <X className="h-4 w-4" />
        </Button>
      </header>

      <section
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/15 bg-white/[0.035] p-3 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl"
        data-testid="card-settings-notifications"
      >
        <div className="mb-1 flex h-7 shrink-0 items-center gap-2">
          <Bell className="h-4 w-4 text-orange-300" />
          <h2 className="text-sm font-bold text-white">Notifications</h2>
        </div>
        <PushNotificationToggle />
        <NotificationCategorySettings isAdmin={Boolean(userProfile?.isAdmin)} />
      </section>

      <footer className="grid shrink-0 grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="h-10 rounded-full border border-white/15 bg-white/[0.04] text-xs font-semibold text-zinc-100 hover:bg-white/10"
          data-testid="button-signout"
          onClick={() => logout()}
        >
          <LogOut className="mr-1.5 h-4 w-4" />
          Sign Out
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="h-10 rounded-full border border-red-400/30 bg-red-500/[0.08] text-xs font-semibold text-red-200 hover:bg-red-500/[0.16]"
              data-testid="button-delete-account"
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete Account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="border border-white/15 bg-zinc-950/95 text-zinc-100 shadow-2xl backdrop-blur-xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription className="space-y-3 text-zinc-400">
                <span className="block">
                  This will permanently delete your PLAYR1 account including all training logs, sessions, videos, achievements, and profile data. This action cannot be undone.
                </span>
                <span className="block">Type <strong className="text-zinc-100">DELETE</strong> below to confirm.</span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              className="border-white/15 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus-visible:border-orange-400"
              placeholder="Type DELETE to confirm"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              data-testid="input-delete-confirm"
            />
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteConfirmText("")} data-testid="button-cancel-delete">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                destructive
                onClick={() => deleteAccountMutation.mutate()}
                disabled={deleteConfirmText !== "DELETE" || deleteAccountMutation.isPending}
                className="bg-red-600 text-white hover:bg-red-500"
                data-testid="button-confirm-delete"
              >
                {deleteAccountMutation.isPending ? "Deleting..." : "Delete Account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </footer>
    </main>
  );
}
