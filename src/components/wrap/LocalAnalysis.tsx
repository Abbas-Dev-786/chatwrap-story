import type { PeriodInput } from "@/lib/period";
import { useEffect, useRef, useState } from "react";
import { Brain, Download, Loader2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ParsedMessage } from "@/lib/parse-whatsapp";
import type { Card } from "@/lib/wrap-types";
import type { LocalProgress } from "@/lib/local-analysis";

export function LocalAnalysis({ messages, year, onComplete, onInstant }: {
  messages: ParsedMessage[];
  year: PeriodInput;
  onComplete: (cards: Card[], sampled: number, moods: Map<string, string>) => void;
  onInstant: () => void;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<LocalProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const busy = progress !== null;

  useEffect(() => {
    let active = true;
    void import("@/lib/local-analysis-engine").then(async ({ localGPUAvailable }) => {
      const available = await localGPUAvailable();
      if (active) setSupported(available);
    }).catch(() => { if (active) setSupported(false); });
    return () => { active = false; controller.current?.abort(); };
  }, [messages, year]);

  const cancel = () => {
    controller.current?.abort();
    controller.current = null;
    setProgress(null);
    setError(null);
  };

  const start = async () => {
    if (!consent || busy || !supported) return;
    const attempt = new AbortController();
    controller.current = attempt;
    setError(null);
    setProgress({ phase: "loading", progress: 0, completed: 0, total: 0 });
    try {
      const { runLocalAnalysis } = await import("@/lib/local-analysis-engine");
      const result = await runLocalAnalysis(messages, year, attempt.signal, (value) => {
        if (!attempt.signal.aborted) setProgress(value);
      });
      if (attempt.signal.aborted) return;
      if (!result.cards.length) {
        setError("No extra moments were backed by the chat. Your instant wrap is still ready.");
        return;
      }
      onComplete(result.cards, result.sampled, result.moods ?? new Map());
    } catch {
      if (!attempt.signal.aborted)
        setError("This device couldn't finish local analysis. Try again, or use your instant wrap below.");
    } finally {
      if (controller.current === attempt) {
        controller.current = null;
        setProgress(null);
      }
    }
  };

  return (
    <div className="space-y-4 border-t border-border pt-5">
      <div className="flex items-start gap-3">
        <Brain className="mt-1 size-5 shrink-0 text-tomato" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-ink">A closer look, just on your device</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Local AI reads the selected period in small sections. Large chats can take a long time.
            It may miss connections or pick unimportant moments, so review each suggestion before sharing.
          </p>
        </div>
      </div>

      {supported === null && <p role="status" className="text-sm text-muted-foreground">Checking this device…</p>}
      {supported === false && (
        <p role="status" className="text-sm text-muted-foreground">
          Local AI isn't available in this browser. You can still make your wrap with instant analysis.
        </p>
      )}
      {supported === true && !busy && (
        <>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-primary" />
            <span>
              Download a local model (around 1 GB or more). It may take several minutes and uses
              device memory and battery. The browser keeps it for next time when storage allows.
            </span>
          </label>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-ink" />
            Model files download from an external host. On-device analysis does not send your chat to a server.
          </p>
          <Button type="button" disabled={!consent} onClick={() => void start()}
            className="h-auto min-h-11 w-full whitespace-normal rounded-full bg-ink px-5 py-3 text-board hover:bg-ink/90">
            <Download /> Find deeper moments on this device
          </Button>
        </>
      )}
      {progress && (
        <div className="space-y-3" aria-busy="true">
          <div className="flex items-center justify-between gap-3">
            <p role="status" className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
              <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" />
              {progress.phase === "loading" ? "Getting the model ready…" :
                `Reading section ${progress.completed + 1} of ${progress.total}…`}
            </p>
            <Button type="button" variant="ghost" size="icon" onClick={cancel}
              aria-label="Cancel local analysis" title="Cancel local analysis"><X /></Button>
          </div>
          <progress max={1} value={Math.max(0, Math.min(1, progress.progress))}
            aria-label={progress.phase === "loading" ? "Model loading" : "Conversation analysis"}
            className="h-2 w-full accent-primary" />
          <p className="text-xs text-muted-foreground">Keep this tab open. Nothing is being uploaded.</p>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="button" variant="outline" onClick={() => { cancel(); onInstant(); }}
        className="h-auto min-h-11 w-full whitespace-normal rounded-full px-5 py-3">
        {busy ? "Skip AI & use instant analysis" : "Find our moments"}
      </Button>
    </div>
  );
}
