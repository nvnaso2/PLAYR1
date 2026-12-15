import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, RefreshCw } from "lucide-react";
import { leadMagnetAnalyticsCatalog, type LeadMagnetAnalyticsDefinition } from "@/lib/lead-magnet-analytics-catalog";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type LeadMagnetPeriod = "7d" | "30d" | "90d" | "lifetime";

type LeadMagnetMetric = {
  leadMagnet: string;
  questionId?: string;
  answerId?: string;
  resultId?: string;
  count: number;
  uniqueUsers: number;
};

type LeadMagnetAnalyticsResponse = {
  period: LeadMagnetPeriod;
  answers: LeadMagnetMetric[];
  results: LeadMagnetMetric[];
};

type AnswerBreakdown = {
  id: string;
  label: string;
  count: number;
};

type QuestionBreakdown = {
  id: string;
  title: string;
  total: number;
  answers: AnswerBreakdown[];
};

type ResultBreakdown = {
  id: string;
  label: string;
  count: number;
};

const periods: Array<{ value: LeadMagnetPeriod; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "lifetime", label: "All" },
];

const shortTitles: Record<string, string> = {
  "shooting-mechanics": "Shooting",
  "footwork-open-shots": "Footwork",
  "confidence-reality-check": "Confidence",
  "game-speed-shooting": "Game speed",
};

const number = (value: number) => Number(value || 0).toLocaleString();
const percentage = (count: number, total: number) =>
  total > 0 ? `${Math.round((count / total) * 100)}%` : "";

function conciseAnswerLabel(label: string) {
  return label.split(" — ")[0];
}

function buildBreakdowns(
  magnet: LeadMagnetAnalyticsDefinition,
  response: LeadMagnetAnalyticsResponse,
) {
  const questions: QuestionBreakdown[] = magnet.questions.map((question) => {
    const questionMetrics = response.answers.filter(
      (metric) => metric.leadMagnet === magnet.id && metric.questionId === question.id,
    );
    const answers = question.answers
      .map((answer) => ({
        id: answer.id,
        label: conciseAnswerLabel(answer.label),
        count: questionMetrics.find((metric) => metric.answerId === answer.id)?.count ?? 0,
      }))
      .filter((answer) => answer.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      id: question.id,
      title: question.title,
      total: answers.reduce((sum, answer) => sum + answer.count, 0),
      answers,
    };
  });

  const results: ResultBreakdown[] = magnet.results
    .map((result) => ({
      id: result.id,
      label: result.label,
      count: response.results.find(
        (metric) => metric.leadMagnet === magnet.id && metric.resultId === result.id,
      )?.count ?? 0,
    }))
    .filter((result) => result.count > 0)
    .sort((a, b) => b.count - a.count);

  const starts = questions[0]?.total ?? 0;
  const answerEvents = questions.reduce((sum, question) => sum + question.total, 0);
  const completions = results.reduce((sum, result) => sum + result.count, 0);

  return { questions, results, starts, answerEvents, completions };
}

function BreakdownRow({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const share = total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="border-b border-white/[0.07] py-2.5 last:border-0">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0 break-words text-xs leading-snug text-zinc-300">{label}</span>
        <span className="shrink-0 text-right text-xs font-semibold tabular-nums text-white">
          {number(count)} <span className="ml-1 text-[10px] font-medium text-zinc-500">{percentage(count, total)}</span>
        </span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className="h-full rounded-full bg-white/65"
          style={{ width: `${share}%` }}
        />
      </div>
    </div>
  );
}

export function LeadMagnetAnalyticsSubTab() {
  const [period, setPeriod] = useState<LeadMagnetPeriod>("30d");
  const [selectedMagnetId, setSelectedMagnetId] = useState(leadMagnetAnalyticsCatalog[0]?.id ?? "");
  const analyticsQuery = useQuery<LeadMagnetAnalyticsResponse>({
    queryKey: ["/api/admin/analytics/lead-magnets", period],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/admin/analytics/lead-magnets?period=${period}`);
      return response.json();
    },
  });

  const analytics = analyticsQuery.data;
  const summaries = analytics
    ? leadMagnetAnalyticsCatalog.map((magnet) => ({
        magnet,
        ...buildBreakdowns(magnet, analytics),
      }))
    : [];
  const selectedSummary = summaries.find((summary) => summary.magnet.id === selectedMagnetId)
    ?? summaries[0];

  return (
    <div className="playr1-analytics flex min-h-0 flex-1 flex-col gap-3 overflow-hidden sm:gap-4" data-testid="lead-magnet-analytics">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Period</span>
        <div
          role="group"
          aria-label="Lead magnet analytics period"
          className="flex rounded-full border border-white/[0.09] bg-white/[0.025] p-1"
        >
          {periods.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={period === option.value}
              data-testid={`lead-magnet-period-${option.value}`}
              onClick={() => setPeriod(option.value)}
              className={`min-w-10 rounded-full px-3 py-1.5 text-[10px] font-bold transition-colors ${
                period === option.value
                  ? "bg-white/[0.12] text-white"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {analyticsQuery.isError ? (
        <div className="flex min-h-0 flex-1 items-center justify-center gap-3 border-y border-white/[0.08] px-3 text-center">
          <AlertCircle className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <span className="text-xs text-zinc-300">Lead magnet data unavailable</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => analyticsQuery.refetch()}
            className="h-8 gap-1.5 text-xs text-white hover:bg-white/[0.06]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : analyticsQuery.isLoading || !analytics ? (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto" aria-label="Loading lead magnet analytics">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-10 w-full rounded-lg bg-white/[0.06]" />
          ))}
        </div>
      ) : (
        <>
          <div className="shrink-0 divide-y divide-white/[0.07] border-y border-white/[0.08]">
            {summaries.map(({ magnet, starts, completions }) => {
              const selected = magnet.id === selectedSummary?.magnet.id;
              return (
                <button
                  key={magnet.id}
                  type="button"
                  aria-pressed={selected}
                  data-testid={`lead-magnet-summary-${magnet.id}`}
                  onClick={() => setSelectedMagnetId(magnet.id)}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-2.5 py-2.5 text-left transition-colors ${
                    selected ? "bg-white/[0.055]" : "hover:bg-white/[0.025]"
                  }`}
                >
                  <span className="truncate text-xs font-semibold text-white">
                    {shortTitles[magnet.id] ?? magnet.title}
                  </span>
                  <span className="min-w-[58px] text-right">
                    <span className="block text-xs font-bold tabular-nums text-zinc-100">{number(starts)}</span>
                    <span className="block text-[9px] uppercase tracking-[0.1em] text-zinc-600">Started</span>
                  </span>
                  <span className="min-w-[58px] text-right">
                    <span className="block text-xs font-bold tabular-nums text-zinc-100">{number(completions)}</span>
                    <span className="block text-[9px] uppercase tracking-[0.1em] text-zinc-600">Results</span>
                  </span>
                </button>
              );
            })}
          </div>

          {selectedSummary && (
            <section
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden sm:gap-4"
              data-testid={`lead-magnet-analytics-${selectedSummary.magnet.id}`}
              aria-label={selectedSummary.magnet.title}
            >
              <div className="flex shrink-0 items-baseline justify-between gap-3 border-b border-white/[0.08] pb-2">
                <h3 className="text-sm font-bold text-white">{selectedSummary.magnet.title}</h3>
                <span className="shrink-0 text-[10px] text-zinc-500">
                  {number(selectedSummary.answerEvents)} answers
                </span>
              </div>

              {selectedSummary.answerEvents === 0 && selectedSummary.completions === 0 ? (
                <div className="flex min-h-0 flex-1 items-center justify-center py-6 text-center text-xs text-zinc-500">
                  No responses in this period
                </div>
              ) : (
                <div
                  className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent"
                  role="region"
                  aria-label={`${selectedSummary.magnet.title} answers and results`}
                  data-testid="lead-magnet-detail-scroll-area"
                  tabIndex={0}
                >
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">Answers</h4>
                      <span className="text-[10px] tabular-nums text-zinc-500">
                        {number(selectedSummary.answerEvents)}
                      </span>
                    </div>
                    {selectedSummary.questions.filter((question) => question.total > 0).map((question) => (
                      <div key={question.id} className="border-t border-white/[0.07] pt-2.5">
                        <div className="mb-1.5 flex items-start justify-between gap-3">
                          <h5 className="min-w-0 text-[11px] font-semibold leading-snug text-zinc-300">{question.title}</h5>
                          <span className="shrink-0 text-[10px] tabular-nums text-zinc-600">{number(question.total)}</span>
                        </div>
                        <div className="divide-y divide-white/[0.06]">
                          {question.answers.map((answer) => (
                            <BreakdownRow
                              key={answer.id}
                              label={answer.label}
                              count={answer.count}
                              total={question.total}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-2 border-t border-white/[0.09] pt-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">Results</h4>
                      <span className="text-[10px] tabular-nums text-zinc-500">
                        {number(selectedSummary.completions)}
                      </span>
                    </div>
                    {selectedSummary.results.length ? (
                      <div className="divide-y divide-white/[0.06]">
                        {selectedSummary.results.map((result) => (
                          <BreakdownRow
                            key={result.id}
                            label={result.label}
                            count={result.count}
                            total={selectedSummary.completions}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="py-2 text-xs text-zinc-600">No results in this period</p>
                    )}
                  </section>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
