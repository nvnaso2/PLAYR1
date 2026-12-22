import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

type SyncSummary = {
  sourceCount: number;
  updateCount: number;
  insertCount: number;
  conflictCount: number;
  conflicts: string[];
  unchangedProductionCount: number;
  mode: string;
};

export function AdminDrillCatalogSync() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [summary, setSummary] = useState<SyncSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const preview = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest("POST", "/api/admin/drill-catalog-sync/preview");
      setSummary(await response.json() as SyncSummary);
    } catch (cause) {
      setSummary(null);
      setError(cause instanceof Error ? cause.message : "Could not preview the live drill update.");
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest("POST", "/api/admin/drill-catalog-sync/apply");
      const result = await response.json() as SyncSummary;
      setSummary(result);
      setConfirmOpen(false);
      setOpen(false);
      toast({ title: `Updated ${result.updateCount + result.insertCount} live drills` });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update live drills.");
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  if (!import.meta.env.DEV) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => { setSummary(null); setError(""); setOpen(true); }}
        className="h-10 shrink-0 border-white/15 bg-black/60 px-3 text-xs font-bold text-zinc-100 hover:border-orange-500/60 hover:bg-white/[0.04]"
        data-testid="button-sync-drills-to-live"
      >
        <Upload className="mr-2 h-4 w-4 text-orange-400" />
        Sync to live
      </Button>

      <Dialog open={open} onOpenChange={(nextOpen) => { if (!busy) setOpen(nextOpen); }}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto border-white/10 bg-[#171615] p-4 text-zinc-100 sm:max-w-xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-black uppercase">Sync drills to live</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Preview and copy only the 164 canonical player-catalog drills. Other production drills, accounts, workout history, and all other data stay untouched.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Button onClick={preview} disabled={busy} className="w-full bg-orange-500 font-bold text-black hover:bg-orange-400">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Preview live update
            </Button>
            {summary ? (
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
                <p className="font-bold text-zinc-100">Live catalog preview</p>
                <p className="text-zinc-300">{summary.sourceCount} canonical drills · {summary.updateCount} updates · {summary.insertCount} additions</p>
                <p className="text-zinc-400">{summary.unchangedProductionCount} other production drills remain unchanged.</p>
                {summary.conflictCount > 0 ? <p className="text-amber-300">{summary.conflictCount} catalog ID conflicts will be skipped: {summary.conflicts.join(", ")}</p> : null}
                <Button
                  onClick={() => setConfirmOpen(true)}
                  disabled={busy || (!summary.updateCount && !summary.insertCount)}
                  className="mt-2 w-full bg-red-600 font-bold text-white hover:bg-red-500"
                >
                  Apply one-time drill sync
                </Button>
              </div>
            ) : null}
            {error ? <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-200">{error}</p> : null}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={(nextOpen) => { if (!busy) setConfirmOpen(nextOpen); }}>
        <AlertDialogContent overlayClassName="z-[120]" className="z-[120] border-white/10 bg-[#171615] text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-black uppercase">Update only live drills?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              This copies the previewed drill details and diagrams into production. No other production records will be changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy} className="border-white/15 bg-transparent text-zinc-200 hover:bg-white/5">Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(event) => { event.preventDefault(); void apply(); }} className="bg-red-600 text-white hover:bg-red-500">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sync drills
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
