import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Medal, Pencil, Plus, Trash2 } from "lucide-react";
import type { PersonalRecord } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const DEFAULT_RECORDS = [
  { key: "shots-in-a-month", title: "Most Shots Made in a Month", metricName: "Shots Made in a Month", unit: "makes" },
  { key: "threes-in-a-row", title: "Most 3-Pointers Made in a Row", metricName: "Consecutive 3-Pointers", unit: "makes" },
  { key: "free-throws-in-a-row", title: "Most Free Throws Made in a Row", metricName: "Consecutive Free Throws", unit: "makes" },
] as const;

type RecordEditor =
  | { kind: "default"; key: string; title: string; value: string }
  | { kind: "custom"; id?: string; title: string; value: string };

function formatValue(value: unknown): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : String(Number(number.toFixed(2)));
}

function formatDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function RecordMedal() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-400/30 bg-[radial-gradient(circle_at_35%_25%,rgba(255,220,170,.2),rgba(249,115,22,.08)_55%,rgba(0,0,0,.3))] text-orange-300 shadow-[inset_0_1px_0_rgba(255,255,255,.16)]">
      <Medal className="h-5 w-5" />
    </span>
  );
}

export default function PersonalRecordsSection() {
  const { toast } = useToast();
  const [recordEditor, setRecordEditor] = useState<RecordEditor | null>(null);

  const { data: personalRecords = [], isLoading, isError } = useQuery<PersonalRecord[]>({
    queryKey: ["/api/personal-records"],
  });

  const saveRecordMutation = useMutation({
    mutationFn: (editor: RecordEditor) => {
      const value = Number(editor.value);
      if (editor.kind === "default") {
        return apiRequest("PUT", `/api/trophy-room/default-records/${editor.key}`, { value });
      }
      const payload = { name: editor.title.trim(), value };
      return editor.id
        ? apiRequest("PUT", `/api/trophy-room/custom-records/${editor.id}`, payload)
        : apiRequest("POST", "/api/trophy-room/custom-records", payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["/api/personal-records"] });
      setRecordEditor(null);
      toast({ title: "Record saved" });
    },
    onError: () => toast({ title: "Couldn't save record", variant: "destructive" }),
  });

  const deleteRecordMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/trophy-room/custom-records/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["/api/personal-records"] });
      toast({ title: "Custom record removed" });
    },
    onError: () => toast({ title: "Couldn't remove record", variant: "destructive" }),
  });

  const openDefaultRecord = (key: string, title: string) => {
    const defaultRecord = DEFAULT_RECORDS.find((record) => record.key === key);
    const existing = defaultRecord
      ? personalRecords.find((record) => record.metricName === defaultRecord.metricName && record.source !== "trophy_custom")
      : undefined;
    setRecordEditor({ kind: "default", key, title, value: existing ? String(Number(existing.newValue)) : "" });
  };

  const customRecords = personalRecords.filter((record) => record.source === "trophy_custom");
  const defaultMetricNames = new Set<string>(DEFAULT_RECORDS.map((record) => record.metricName));
  const defaultRecordMap = personalRecords
    .filter((record) => defaultMetricNames.has(record.metricName) && record.source !== "trophy_custom")
    .reduce((bestByMetric, record) => {
      const current = bestByMetric.get(record.metricName);
      if (!current || Number(record.newValue) > Number(current.newValue)) {
        bestByMetric.set(record.metricName, record);
      }
      return bestByMetric;
    }, new Map<string, PersonalRecord>());
  const savedPersonalRecords = [...personalRecords
    .filter((record) =>
      record.source !== "trophy_default" &&
      record.source !== "trophy_custom" &&
      !defaultMetricNames.has(record.metricName),
    )
    .reduce((bestByMetric, record) => {
      const current = bestByMetric.get(record.metricName);
      if (!current || Number(record.newValue) > Number(current.newValue)) {
        bestByMetric.set(record.metricName, record);
      }
      return bestByMetric;
    }, new Map<string, PersonalRecord>())
    .values()]
    .sort((a, b) => a.metricName.localeCompare(b.metricName));

  return (
    <section className="space-y-3" aria-labelledby="challenge-personal-records-heading" data-testid="challenge-personal-records">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <RecordMedal />
          <div>
            <h2 id="challenge-personal-records-heading" className="font-heading text-lg font-bold uppercase tracking-wide text-white">Personal Records</h2>
            <p className="mt-0.5 text-[10px] text-zinc-500">Challenge completions, training marks, and custom goals.</p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setRecordEditor({ kind: "custom", title: "", value: "" })}
          className="h-9 rounded-full border border-orange-300/35 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-800 px-4 text-xs font-bold text-white shadow-[0_0_14px_rgba(194,65,12,.2)] transition hover:brightness-110"
          data-testid="button-create-custom-record"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />Create Record
        </Button>
      </div>

      {isLoading ? (
        <div className="divide-y divide-white/10">
          {[0, 1, 2].map((index) => <Skeleton key={index} className="h-16 rounded-none bg-white/[0.03]" />)}
        </div>
      ) : isError ? (
        <p className="py-4 text-sm text-red-200">Personal records couldn’t load. Try again later.</p>
      ) : (
        <div className="divide-y divide-white/10">
          {DEFAULT_RECORDS.map((record) => {
            const saved = defaultRecordMap.get(record.metricName);
            return (
              <article key={record.key} className="flex items-center gap-3 py-3" data-testid={`default-record-${record.key}`}>
                <RecordMedal />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-100">{record.title}</p>
                  <Badge variant="outline" className="mt-1 border-orange-400/20 bg-orange-500/[0.05] text-[8px] uppercase tracking-wider text-orange-200/70">Personal best</Badge>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-xl font-black tabular-nums text-orange-100">
                    {saved ? formatValue(saved.newValue) : <span className="text-sm font-semibold text-zinc-600">—</span>}
                    {saved && <span className="ml-1 text-[9px] font-bold text-orange-300">{record.unit}</span>}
                  </p>
                </div>
                <Button type="button" size="sm" variant="ghost" className="h-8 shrink-0 px-2 text-[10px] text-zinc-400 hover:text-orange-100" onClick={() => openDefaultRecord(record.key, record.title)} data-testid={`button-update-default-record-${record.key}`}>
                  {saved ? "Edit" : "Set"}
                </Button>
              </article>
            );
          })}

          {savedPersonalRecords.map((record) => {
            const sourceLabel = record.source === "challenge"
              ? "Challenge"
              : record.source === "game"
                ? "Game"
                : record.source === "season"
                  ? "Season"
                  : "Training";
            const date = formatDate(record.achievedAt);
            return (
              <article key={record.id} className="flex items-center gap-3 py-3" data-testid={`saved-personal-record-${record.id}`}>
                <RecordMedal />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-100">{record.metricName}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-wider text-zinc-500">{sourceLabel}{date ? ` · ${date}` : ""}</p>
                </div>
                <p className="shrink-0 font-display text-xl font-black tabular-nums text-orange-100">{formatValue(record.newValue)}</p>
              </article>
            );
          })}

          {customRecords.map((record) => (
            <article key={record.id} className="flex items-center gap-3 py-3" data-testid={`custom-record-${record.id}`}>
              <RecordMedal />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-100">{record.metricName}</p>
                <p className="mt-1 text-[9px] uppercase tracking-wider text-zinc-500">Custom record</p>
              </div>
              <p className="shrink-0 font-display text-xl font-black tabular-nums text-orange-100">{formatValue(record.newValue)}</p>
              <div className="flex shrink-0 items-center">
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-zinc-500 hover:text-orange-100" onClick={() => setRecordEditor({ kind: "custom", id: record.id, title: record.metricName, value: String(Number(record.newValue)) })} aria-label={`Edit ${record.metricName}`} data-testid={`button-edit-custom-record-${record.id}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-zinc-500 hover:text-red-300" onClick={() => {
                  if (window.confirm(`Delete the custom record “${record.metricName}”?`)) deleteRecordMutation.mutate(record.id);
                }} aria-label={`Delete ${record.metricName}`} data-testid={`button-delete-custom-record-${record.id}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </article>
          ))}

          {personalRecords.length === 0 && (
            <p className="py-5 text-center text-xs text-zinc-500">Set your first personal best or create a record to track here.</p>
          )}
        </div>
      )}

      <Dialog open={!!recordEditor} onOpenChange={(open) => !open && setRecordEditor(null)}>
        <DialogContent className="max-w-md border-white/10 bg-[#151515] text-zinc-100">
          <DialogHeader>
            <DialogTitle>{recordEditor?.kind === "default" ? "Update Personal Best" : recordEditor?.id ? "Edit Custom Record" : "Create Custom Record"}</DialogTitle>
            <DialogDescription className="text-zinc-500">
              {recordEditor?.kind === "default" ? "Enter your current best for this record. Update it when you beat it." : "Name a record that matters to you and enter your best result."}
            </DialogDescription>
          </DialogHeader>
          {recordEditor && (
            <form className="space-y-4" onSubmit={(event) => {
              event.preventDefault();
              if (!recordEditor.value || Number(recordEditor.value) <= 0 || (recordEditor.kind === "custom" && recordEditor.title.trim().length < 2)) {
                toast({ title: "Enter a record name and a value above zero", variant: "destructive" });
                return;
              }
              saveRecordMutation.mutate(recordEditor);
            }}>
              <div className="space-y-1.5">
                <Label htmlFor="challenge-record-name">{recordEditor.kind === "default" ? "Record" : "Record name"}</Label>
                <Input
                  id="challenge-record-name"
                  value={recordEditor.title}
                  readOnly={recordEditor.kind === "default"}
                  onChange={(event) => setRecordEditor((current) => current?.kind === "custom" ? { ...current, title: event.target.value } : current)}
                  placeholder="e.g. Consecutive layups made"
                  maxLength={80}
                  data-testid="input-trophy-record-name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="challenge-record-value">Best result</Label>
                <Input
                  id="challenge-record-value"
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="any"
                  value={recordEditor.value}
                  onChange={(event) => setRecordEditor((current) => current ? { ...current, value: event.target.value } : current)}
                  placeholder="Enter your best"
                  required
                  data-testid="input-trophy-record-value"
                />
              </div>
              <Button type="submit" disabled={saveRecordMutation.isPending} className="w-full rounded-full bg-gradient-to-br from-orange-500 via-orange-600 to-orange-800 font-bold text-white hover:brightness-110" data-testid="button-save-trophy-record">
                {saveRecordMutation.isPending ? "Saving..." : "Save Record"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
