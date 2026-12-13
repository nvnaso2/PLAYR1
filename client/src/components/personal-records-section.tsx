import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { PersonalRecord } from "@shared/schema";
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

const RECORD_FINISHES = [
  { edge: "#e6a72e", light: "#fff1a8", mid: "#8d5112", glow: "rgba(245,190,65,.16)" },
  { edge: "#aab7c5", light: "#ffffff", mid: "#586474", glow: "rgba(203,213,225,.14)" },
  { edge: "#b96537", light: "#ffd0a3", mid: "#67341f", glow: "rgba(199,112,65,.15)" },
  { edge: "#f97316", light: "#ffe2bd", mid: "#8e2d0b", glow: "rgba(249,115,22,.17)" },
  { edge: "#63bce9", light: "#e2f7ff", mid: "#275879", glow: "rgba(125,211,252,.15)" },
] as const;

function RecordPlaque({ index }: { index: number }) {
  const finish = RECORD_FINISHES[index % RECORD_FINISHES.length];
  return (
    <span
      aria-hidden="true"
      className="relative flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-black/30 shadow-[inset_0_1px_0_rgba(255,255,255,.28)]"
      style={{ borderColor: `${finish.edge}88`, boxShadow: `0 0 12px ${finish.glow}, inset 0 1px 0 rgba(255,255,255,.28)` }}
    >
      <span className="absolute inset-x-1.5 top-1 h-px opacity-70" style={{ background: finish.light }} />
      <span className="font-display text-[9px] font-black tracking-[.16em]" style={{ color: finish.edge }}>PR</span>
      <span className="absolute inset-x-1.5 bottom-1 h-px opacity-50" style={{ background: finish.mid }} />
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
  return (
    <section className="flex flex-col" aria-label="Personal records" data-testid="challenge-personal-records">
      <div className="flex shrink-0 justify-end border-b border-white/10 pb-3">
        <Button
          type="button"
          size="sm"
          onClick={() => setRecordEditor({ kind: "custom", title: "", value: "" })}
          aria-label="Create a custom personal record"
          className="h-8 rounded-full border border-orange-300/35 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-800 px-3 text-[10px] font-bold text-white shadow-[0_0_14px_rgba(194,65,12,.16)] transition hover:brightness-110"
          data-testid="button-create-custom-record"
        >
          <Plus className="mr-1 h-3 w-3" />Record
        </Button>
      </div>

      {isLoading ? (
        <div className="divide-y divide-white/10">
          {[0, 1, 2].map((index) => <Skeleton key={index} className="h-16 rounded-none bg-white/[0.03]" />)}
        </div>
      ) : isError ? (
        <p className="py-4 text-sm text-red-200">Personal records couldn’t load. Try again later.</p>
      ) : (
        <div className="divide-y divide-white/10 pr-1">
          {DEFAULT_RECORDS.map((record) => {
            const saved = defaultRecordMap.get(record.metricName);
            return (
              <article key={record.key} className="flex items-center gap-3 py-3" data-testid={`default-record-${record.key}`}>
                <RecordPlaque index={DEFAULT_RECORDS.indexOf(record)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-100">{record.title}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-xl font-black tabular-nums text-orange-100">
                    {saved ? formatValue(saved.newValue) : <span className="text-sm font-semibold text-zinc-600">—</span>}
                  </p>
                </div>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 shrink-0 text-zinc-400 hover:bg-white/[0.06] hover:text-orange-100" aria-label={`${saved ? "Edit" : "Set"} ${record.title}`} title={saved ? "Edit record" : "Set record"} onClick={() => openDefaultRecord(record.key, record.title)} data-testid={`button-update-default-record-${record.key}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </article>
            );
          })}

          {customRecords.map((record, index) => (
            <article key={record.id} className="flex items-center gap-3 py-3" data-testid={`custom-record-${record.id}`}>
              <RecordPlaque index={DEFAULT_RECORDS.length + index} />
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
