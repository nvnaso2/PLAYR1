import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, clearAuthToken, clearQueryCache, getQueryFn } from "@/lib/queryClient";
import type { User } from "@shared/models/auth";

export function useAuth() {
  const authQuery = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
  const user = authQuery.data;
  // Keep protected routes in their current state during network/server errors.
  const isLoading = authQuery.isPending || authQuery.isError;

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await apiRequest("POST", "/api/auth/logout");
      } finally {
        await clearAuthToken();
      }
    },
    onSettled: () => {
      clearQueryCache();
      if (window.location.pathname !== "/auth") window.location.href = "/auth";
    },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
