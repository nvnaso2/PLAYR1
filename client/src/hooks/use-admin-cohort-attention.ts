import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { nativeFetch } from "@/lib/queryClient";
import { useShootingCohortAdminNotificationCounts } from "@/lib/shooting-cohort-api";

type PlayerInboxUnreadResponse = {
  available: boolean;
  unreadCount: number;
};

export function useAdminCohortAttention(enabled = true) {
  const { user } = useAuth();
  const { data: cohortNotifications } = useShootingCohortAdminNotificationCounts(enabled && !!user);
  const { data: inboxUnread } = useQuery<PlayerInboxUnreadResponse>({
    queryKey: ["/api/admin/support-messages/unread", user?.id],
    queryFn: async () => {
      const response = await nativeFetch("/api/admin/support-messages/unread", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load player inbox notifications");
      return response.json();
    },
    enabled: enabled && !!user,
    staleTime: 0,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const cohortCount = (cohortNotifications?.applications ?? 0)
    + (cohortNotifications?.filmReview ?? 0)
    + (cohortNotifications?.customRequests ?? 0);
  const inboxCount = inboxUnread?.unreadCount ?? 0;

  return {
    cohortCount,
    inboxCount,
    attentionCount: cohortCount + inboxCount,
    hasAttention: cohortCount + inboxCount > 0,
  };
}
