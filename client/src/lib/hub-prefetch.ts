import { queryClient } from "./queryClient";

const hubPrefetchQueryKeys = [
  ["/api/workouts/handlz"],
  ["/api/workouts/personal"],
  ["/api/workouts/library"],
  ["/api/drills"],
  ["/api/drills/community"],
  ["/api/user/my-drills"],
  ["/api/events"],
  ["/api/challenges"],
  ["/api/challenges/my-challenges"],
  ["/api/friends/activity"],
  ["/api/friends"],
  ["/api/follows"],
  ["/api/friends/requests"],
  ["/api/community/activity-settings"],
  ["/api/profile"],
  ["/api/career"],
  ["/api/player-profile"],
  ["/api/stats/career"],
] as const;

/** Warm the most-used player destinations after the Hub has rendered. */
export async function prefetchHubDestinations(): Promise<void> {
  await Promise.allSettled(hubPrefetchQueryKeys.map((queryKey) =>
    queryClient.prefetchQuery({
      queryKey: [...queryKey],
      staleTime: 5 * 60 * 1000,
    }),
  ));
}
