import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { LikertAnswer, ShootingConfidenceSubmission } from "@shared/shooting-confidence";

export type ShootingConfidenceRecord = {
  id: string;
  kind: "full_test" | "weekly_pulse";
  answers: LikertAnswer[];
  typeCode: string;
  overallScore: number;
  pillarScores: [number, number, number, number, number];
  dimensionScores: [number, number, number, number, number] | null;
  createdAt: string;
};

export const SHOOTING_CONFIDENCE_HISTORY_QUERY_KEY = [
  "/api/shooting-confidence/history",
] as const;

async function requestJson<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await apiRequest(method, path, body);
  return response.json() as Promise<T>;
}

export function useShootingConfidenceHistoryQuery(enabled = true) {
  return useQuery<ShootingConfidenceRecord[]>({
    queryKey: SHOOTING_CONFIDENCE_HISTORY_QUERY_KEY,
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useSaveShootingConfidenceRecord() {
  return useMutation({
    mutationFn: (submission: ShootingConfidenceSubmission) =>
      requestJson<{ record: ShootingConfidenceRecord }>(
        "POST",
        "/api/shooting-confidence/records",
        submission,
      ),
    onSuccess: async ({ record }) => {
      queryClient.setQueryData<ShootingConfidenceRecord[]>(
        SHOOTING_CONFIDENCE_HISTORY_QUERY_KEY,
        (current = []) => [record, ...current.filter((item) => item.id !== record.id)]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      );
      await queryClient.invalidateQueries({ queryKey: SHOOTING_CONFIDENCE_HISTORY_QUERY_KEY });
    },
  });
}
