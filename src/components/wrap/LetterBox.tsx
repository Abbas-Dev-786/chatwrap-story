import { useEffect, useRef, useState } from "react";
import { Loader2, PenLine, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildPublished, type Draft } from "@/lib/curate";
import { toneHint } from "@/lib/tone";

/** Optional note for the last card. On capable devices the local model can draft it from approved cards only. */
export function LetterBox({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  const [supported, setSupported] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    void import("@/lib/local-analysis-engine")
      .then(({ localGPUAvailable }) => localGPUAvailable())
      .then((ok) => active && setSupported(ok))
      .catch(() => undefined);
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, []);

  const set = (letter: string) => setDraft({ ...draft, content: { ...draft.content, letter } });

  const write = async () => {
    const attempt = new AbortController();
    controller.current = attempt;
    setBusy(true);
    setError(null);
    try {
      // Only what recipients would see: approved cards after names are hidden.
      const shown = buildPublished(draft);
      const facts = shown.cards.flatMap((c) => [
        `${c.title}${c.caption ? ` — ${c.caption}` : ""}`,
        ...c.quotes.slice(0, 2).map((q) => `${q.author}: ${q.text}`),
      ]);
      if (shown.recipientName) facts.unshift(`Recipient: ${shown.recipientName}`);
      if (shown.senderName) facts.unshift(`Creator: ${shown.senderName}`);
      const { runLocalLetter } = await import("@/lib/local-analysis-engine");
      const letter = await runLocalLetter(facts, toneHint(draft.content.relationship), attempt.signal, () => {});
      if (attempt.signal.aborted) return;
      if (letter) set(letter);
      else setError("The draft didn't come out right. Write your own, or try again.");
    } catch {
      if (!attempt.signal.aborted) setError("This device couldn't write a draft. You can still write your own.");
    } finally {
      if (controller.current === attempt) controller.current = null;
      setBusy(false);
    }
  };

  return (
    <div className="mt-5">
      <label className="text-sm font-medium text-foreground" htmlFor="gift-letter">
        A note for the last card <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <textarea
        id="gift-letter"
        maxLength={800}
        rows={4}
        placeholder="what this stretch looked like, from you to them"
        value={draft.content.letter ?? ""}
        disabled={busy}
        onChange={(e) => set(e.target.value)}
        className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-2.5 font-hand text-xl text-foreground"
      />
      {supported && (
        <div className="mt-2 space-y-2">
          {!busy && (
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
              Draft it on this device (uses the local model; downloads it first if it isn't saved yet). Only the cards
              above are used.
            </label>
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!consent || busy}
              onClick={() => void write()}
              className="rounded-full"
            >
              {busy ? <Loader2 className="motion-safe:animate-spin" /> : <PenLine />}
              {busy ? "Writing a draft…" : "Draft it for me"}
            </Button>
            {busy && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Stop drafting"
                onClick={() => controller.current?.abort()}
              >
                <X />
              </Button>
            )}
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}
