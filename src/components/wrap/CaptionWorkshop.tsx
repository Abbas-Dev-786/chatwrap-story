import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getCaptionAvailability, generateCaptionSuggestions } from "@/lib/captions.functions";
import {
  applyCaptionSuggestions,
  CAPTION_TONES,
  type CaptionSuggestion,
  type CaptionTone,
} from "@/lib/caption-suggestions";
import type { WrapContent } from "@/lib/wrap-types";
import { publishWrap } from "@/lib/wraps.functions";
import { buildPublished, newDraft } from "@/lib/curate";
import { saveMyWrap } from "@/lib/my-wraps";
import { WrapPlayer } from "./WrapPlayer";
import { newPublicationAttempt, type PublicationAttempt } from "@/lib/publication-attempt";

export function CaptionWorkshop({ slug, token }: { slug: string; token: string }) {
  const [enabled, setEnabled] = useState(false);
  const [consent, setConsent] = useState(false);
  const [draft, setDraft] = useState<{
    content: WrapContent;
    captions: CaptionSuggestion[];
  } | null>(null);
  const [copy, setCopy] = useState<{ slug: string; manageToken: string } | null>(null);
  const availability = useServerFn(getCaptionAvailability);
  const generate = useServerFn(generateCaptionSuggestions);
  const publish = useServerFn(publishWrap);
  const attempt = useRef<{ fingerprint: string; credentials: PublicationAttempt } | null>(null);
  useEffect(() => {
    let active = true;
    availability()
      .then((result) => {
        if (active) setEnabled(result.enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [availability]);
  const preview = useMemo(
    () => (draft ? applyCaptionSuggestions(draft.content, draft.captions) : null),
    [draft],
  );
  const suggestions = useMutation({
    mutationFn: (tone: CaptionTone) => generate({ data: { slug, token, consent: true, tone } }),
    onSuccess: (result) => setDraft(result),
    onError: () => toast.error("Suggestions didn't finish. Your original wrap is unchanged."),
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!preview) throw new Error("No captions to save.");
      const content = buildPublished(newDraft(preview));
      const fingerprint = JSON.stringify(content);
      if (attempt.current?.fingerprint !== fingerprint)
        attempt.current = { fingerprint, credentials: newPublicationAttempt() };
      return publish({ data: { content, attempt: attempt.current.credentials } });
    },
    onSuccess: (result) => {
      const saved = saveMyWrap({
        slug: result.slug,
        token: result.manageToken,
        title: preview?.title ?? "My wrap",
        createdAt: new Date().toISOString(),
      });
      setCopy(result);
      if (!saved) toast.warning("Keep the new private link — this browser couldn't save it.");
    },
    onError: () => toast.error("Your edited copy didn't publish. Your captions are still here."),
  });
  if (!enabled) return null;
  return (
    <section className="mt-10 space-y-5 border-t border-border pt-8">
      <h2 className="font-serif text-3xl font-bold text-foreground">A different way to say it</h2>
      {!draft && (
        <>
          <label className="flex items-start gap-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={consent}
              disabled={suggestions.isPending}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1 size-4"
            />
            I agree to send this wrap's approved cards to AI for caption suggestions. My export,
            removed quotes and private evidence stay out. Nothing changes until I review and publish
            a copy.
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Caption tone">
            {CAPTION_TONES.map((tone) => (
              <Button
                key={tone}
                variant={suggestions.variables === tone ? "default" : "outline"}
                disabled={!consent || suggestions.isPending}
                onClick={() => suggestions.mutate(tone)}
                className="rounded-full capitalize"
              >
                {suggestions.isPending && suggestions.variables === tone ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Sparkles />
                )}
                {tone}
              </Button>
            ))}
          </div>
          {suggestions.isPending && (
            <p role="status" className="text-sm text-muted-foreground">Finding the words…</p>
          )}
        </>
      )}
      {draft && preview && !copy && (
        <>
          {draft.captions.map((caption, index) => (
            <div key={caption.cardId} className="space-y-2">
              <label
                htmlFor={`caption-${caption.cardId}`}
                className="text-sm font-medium text-foreground"
              >
                {draft.content.cards.find((card) => card.id === caption.cardId)?.title}
              </label>
              <textarea
                id={`caption-${caption.cardId}`}
                maxLength={600}
                rows={3}
                value={caption.caption}
                disabled={save.isPending}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    captions: draft.captions.map((item, i) =>
                      i === index ? { ...item, caption: event.target.value } : item,
                    ),
                  })
                }
                className="w-full rounded-lg border border-input bg-paper px-3 py-2 text-foreground"
              />
            </div>
          ))}
          <div className="mx-auto max-w-sm">
            <WrapPlayer
              key={JSON.stringify(draft.captions)}
              wrap={preview}
              revealAll
              className="h-[640px]"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={save.isPending}
              onClick={() => save.mutate()}
              className="rounded-full"
            >
              {save.isPending ? "Publishing…" : "Publish edited copy"}
            </Button>
            <Button
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                setDraft(null);
                setConsent(false);
              }}
              className="rounded-full"
            >
              Keep the original
            </Button>
          </div>
        </>
      )}
      {copy && (
        <div className="space-y-3">
          <p className="text-foreground">
            Your edited copy is live. The original link hasn't changed.
          </p>
          <Button asChild className="rounded-full">
            <a href={`/manage/${copy.slug}#${copy.manageToken}`}>Open the new private link</a>
          </Button>
        </div>
      )}
    </section>
  );
}
