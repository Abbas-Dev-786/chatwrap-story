import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ChevronDown, Eye, FileText, Trash2, Undo2, Upload } from "lucide-react";
import { GiftActions } from "@/components/wrap/GiftActions";
import { giftCardFields, giftMessage } from "@/lib/gift-share";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { WrapPlayer } from "@/components/wrap/WrapPlayer";
import { LocalAnalysis } from "@/components/wrap/LocalAnalysis";
import { analyze, coverageFor } from "@/lib/analyze";
import { dayKey, isFullYear, validPeriod, yearPeriod, type Period } from "@/lib/period";
import { applyTone, defaultRelationship, RELATIONSHIPS } from "@/lib/tone";
import { LetterBox } from "@/components/wrap/LetterBox";
import { buildPublished, cardDropReason, newDraft, type Draft } from "@/lib/curate";
import { saveMyWrap } from "@/lib/my-wraps";
import {
  detectDateOrder,
  parseWhatsApp,
  yearsIn,
  type DateOrder,
  type ParsedMessage,
} from "@/lib/parse-whatsapp";
import { SAMPLE_CHAT } from "@/lib/sample-chat";
import { SECTION_LABELS, SECTION_ORDER, type Card } from "@/lib/wrap-types";
import { publishWrap } from "@/lib/wraps.functions";
import { cn } from "@/lib/utils";
import { wrapSchema } from "@/lib/wrap-schema";
import { newPublicationAttempt, type PublicationAttempt } from "@/lib/publication-attempt";
import { importChat, type ImportedChat } from "@/lib/import-chat";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "Make your wrap · Chatwrap" },
      {
        name: "description",
        content: "Import a WhatsApp chat export and turn your year into a shareable wrap. Free.",
      },
      { property: "og:title", content: "Make your wrap · Chatwrap" },
      {
        property: "og:description",
        content: "Import a WhatsApp chat export and turn your year into a shareable wrap.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreatePage,
});

type Step = "import" | "curate" | "preview" | "done";
const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

function CreatePage() {
  const [step, setStep] = useState<Step>("import");
  const [raw, setRaw] = useState<{ name: string; text: string } | null>(null);
  const [order, setOrder] = useState<DateOrder | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [custom, setCustom] = useState<{ from: string; to: string; label: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [published, setPublished] = useState<{ slug: string; manageToken: string } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [chatChoices, setChatChoices] = useState<ImportedChat[]>([]);
  const importAttempt = useRef(0);
  useEffect(() => () => { importAttempt.current += 1; }, []);

  const detected = useMemo(() => (raw ? detectDateOrder(raw.text) : null), [raw]);
  const effectiveOrder: DateOrder | null = detected && detected !== "ambiguous" ? detected : order;
  const parsed = useMemo(
    () => (raw && effectiveOrder ? parseWhatsApp(raw.text, effectiveOrder) : null),
    [raw, effectiveOrder],
  );
  const years = useMemo(() => (parsed ? yearsIn(parsed.messages) : []), [parsed]);
  const chosenYear =
    year ??
    years.find((y) => y.year === 2026)?.year ??
    (years.length ? Math.max(...years.map((y) => y.year)) : null);
  const bounds = useMemo(() => {
    const dated = parsed?.messages.filter((m) => !m.isMedia) ?? [];
    if (!dated.length) return null;
    const times = dated.map((m) => m.date.getTime());
    return { min: dayKey(new Date(Math.min(...times))), max: dayKey(new Date(Math.max(...times))) };
  }, [parsed]);
  const period: Period | null = useMemo(() => {
    if (custom) {
      const label = custom.label.trim();
      return { from: custom.from, to: custom.to, ...(label ? { label } : {}) };
    }
    return chosenYear ? yearPeriod(chosenYear) : null;
  }, [custom, chosenYear]);
  const periodOk = period ? validPeriod(period) : false;
  const coverage = parsed && period && periodOk ? coverageFor(parsed.messages, period) : null;

  const loadText = (name: string, text: string) => {
    setRaw({ name, text });
    setOrder(null);
    setYear(null);
    setCustom(null);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const attempt = ++importAttempt.current;
    setImporting(true);
    setImportError(null);
    setChatChoices([]);
    setRaw(null);
    try {
      const chats = await importChat(f);
      if (attempt !== importAttempt.current) return;
      const chat = chats[0];
      if (chats.length === 1 && chat) loadText(chat.name, chat.text);
      else setChatChoices(chats);
    } catch (error) {
      if (attempt === importAttempt.current) {
        setImportError(error instanceof Error ? error.message : "We couldn't open that file. Please choose it again.");
      }
    } finally {
      if (attempt === importAttempt.current) setImporting(false);
    }
  };

  const generate = (
    msgs: ParsedMessage[],
    p: Period,
    extraCards: Card[] = [],
    sampled = 0,
    moods: Map<string, string> = new Map(),
  ) => {
    const content = analyze(msgs, p);
    if (content.cards.length === 0) {
      toast.error("We couldn't find readable messages in that period.");
      return;
    }
    const when = isFullYear(p) ? String(content.year) : p.label?.trim() || "story";
    content.title = (
      content.participants.length === 2 ? `${content.participants.join(" & ")}'s ${when}` : `Our ${when}`
    ).slice(0, 120);
    for (const c of content.cards)
      if (c.series) c.series = c.series.map((s) => (moods.has(s.key) ? { ...s, mood: moods.get(s.key) } : s));
    // On-device quiz and story suggestions sit beside their sections; others go at the end.
    for (const extra of extraCards) {
      const at = content.cards.map((c) => c.section).lastIndexOf(extra.quiz ? "quiz" : extra.section);
      if (at >= 0) content.cards.splice(at + 1, 0, extra);
      else content.cards.push(extra);
    }
    if (extraCards.length) toast.success(
      `${extraCards.length} local AI suggestions from ${sampled} sampled messages. Check them against their quotes.`,
    );
    setDraft(newDraft(applyTone(content, defaultRelationship(content.participants))));
    setStep("curate");
    window.scrollTo(0, 0);
  };

  return (
    <div className="dots min-h-screen bg-board text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-24">
        <Steps step={step} />

        {step === "import" && (
          <section className="space-y-6">
            <div>
              <h1 className="text-4xl font-bold tracking-[-0.02em] text-foreground">
                Bring one conversation
              </h1>
              <p className="mt-2 text-muted-foreground">
                Export a chat from WhatsApp <b>without media</b> and choose the .txt or .zip file. It's read
                right here in your browser — nothing is uploaded.
              </p>
            </div>
            <label className="group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border bg-card px-6 py-12 text-center hover:border-ink hover:bg-paper transition-colors">
              <Upload className="text-tomato transition-transform group-hover:-translate-y-1" />
              <span className="font-medium text-foreground">
                {importing ? "Opening your export…" : raw ? raw.name : "Choose your WhatsApp export (.txt or .zip)"}
              </span>
              <span className="text-sm text-muted-foreground">
                We read only the text. Any photos, voice notes and videos in a ZIP are ignored.
              </span>
              <input
                type="file"
                accept=".txt,.zip,text/plain,application/zip,application/x-zip-compressed"
                className="sr-only"
                aria-label="WhatsApp chat export file"
                disabled={importing}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void onFile(file);
                }}
              />
            </label>
            {importing && <p role="status" className="text-sm text-muted-foreground">Reading your export on this device…</p>}
            {importError && <p role="alert" className="text-sm text-destructive">{importError}</p>}
            {chatChoices.length > 1 && (
              <div className="space-y-2">
                <label htmlFor="zip-chat" className="font-medium">Which conversation should we use?</label>
                <select id="zip-chat" defaultValue="" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground" onChange={(e) => {
                  const chat = chatChoices[Number(e.target.value)];
                  if (!chat) return;
                  loadText(chat.name, chat.text);
                  setChatChoices([]);
                }}>
                  <option value="" disabled>Choose a chat from the ZIP</option>
                  {chatChoices.map((chat, index) => <option key={chat.name} value={index}>{chat.name}</option>)}
                </select>
              </div>
            )}
            {!raw && !importing && chatChoices.length === 0 && (
              <button
                type="button"
                onClick={() => loadText("Sample chat (Maya & Dev)", SAMPLE_CHAT)}
                className="font-hand text-2xl text-tomato underline decoration-2 underline-offset-4"
              >
                No export handy? Try a sample chat
              </button>
            )}

            {raw && detected === "ambiguous" && (
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="font-medium text-foreground">How are dates written in this chat?</p>
                <p className="text-sm text-muted-foreground">
                  We couldn't tell from the file. Pick the one that matches your phone.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["dmy", "mdy"] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setOrder(o)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm",
                        order === o ? "border-ink bg-butter text-ink" : "border-border",
                      )}
                    >
                      {o === "dmy" ? "Day / Month (31/12)" : "Month / Day (12/31)"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {parsed && parsed.messages.length === 0 && (
              <div className="flex gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 text-foreground">
                <AlertTriangle className="shrink-0 text-destructive" />
                <div>
                  <p className="font-medium">We couldn't read any messages from this file.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    In WhatsApp, open the chat, tap the name (or ⋮ → More), choose{" "}
                    <b>Export chat → Without media</b>, then pick the .txt or .zip file.
                  </p>
                </div>
              </div>
            )}

            {parsed && years.length > 0 && period && bounds && (
              <div className="space-y-5 rounded-3xl bg-paper shadow-paper p-6">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Period">
                  <span className="text-sm text-muted-foreground">Period:</span>
                  {[...years].sort((a, b) => b.year - a.year).map((y) => (
                    <button
                      key={y.year}
                      type="button"
                      aria-pressed={!custom && y.year === chosenYear}
                      onClick={() => {
                        setCustom(null);
                        setYear(y.year);
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm",
                        !custom && y.year === chosenYear
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-foreground",
                      )}
                    >
                      {y.year}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={!!custom}
                    onClick={() =>
                      setCustom(
                        custom ?? {
                          from: period.from < bounds.min ? bounds.min : period.from,
                          to: period.to > bounds.max ? bounds.max : period.to,
                          label: "",
                        },
                      )
                    }
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm",
                      custom
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-dashed border-border text-foreground",
                    )}
                  >
                    Custom dates
                  </button>
                </div>
                {custom && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(["from", "to"] as const).map((k) => (
                      <div key={k}>
                        <label className="text-sm font-medium text-foreground" htmlFor={`period-${k}`}>
                          {k === "from" ? "From" : "To"}
                        </label>
                        <input
                          id={`period-${k}`}
                          type="date"
                          min={bounds.min}
                          max={bounds.max}
                          value={custom[k]}
                          onChange={(e) => setCustom({ ...custom, [k]: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
                        />
                      </div>
                    ))}
                    <div>
                      <label className="text-sm font-medium text-foreground" htmlFor="period-label">
                        Call it <span className="font-normal text-muted-foreground">(optional)</span>
                      </label>
                      <input
                        id="period-label"
                        maxLength={60}
                        placeholder="our first year"
                        value={custom.label}
                        onChange={(e) => setCustom({ ...custom, label: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
                      />
                    </div>
                  </div>
                )}
                {!periodOk && (
                  <p role="alert" className="text-sm text-destructive">
                    Pick an end date on or after the start date (up to ten years).
                  </p>
                )}
                {coverage && coverage.readable === 0 && (
                  <p role="alert" className="text-sm text-destructive">
                    There are no messages in these dates. Try a wider range.
                  </p>
                )}
                {coverage && coverage.readable > 0 && (<>
                <dl className="grid gap-4 sm:grid-cols-3">
                  <Fact label="Readable messages" value={coverage.readable.toLocaleString()} />
                  <Fact
                    label="Covers"
                    value={`${fmt(coverage.firstDate)} – ${fmt(coverage.lastDate)}`}
                  />
                  <Fact label="People" value={coverage.participants.join(", ")} />
                </dl>
                {(coverage.media > 0 || parsed.skippedLines > 0) && (
                  <p className="text-sm text-muted-foreground">
                    {coverage.media > 0 &&
                      `${coverage.media} photo/media placeholders aren't counted. `}
                    {parsed.skippedLines > 0 &&
                      `${parsed.skippedLines} lines couldn't be read and were skipped.`}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  Wrong chat, or are messages missing? Exports can be incomplete — choose another
                  file anytime.
                </p>
                <LocalAnalysis key={`${raw?.name}-${period.from}-${period.to}-${effectiveOrder}`}
                  messages={parsed.messages} year={period}
                  onComplete={(cards, sampled, moods) => generate(parsed.messages, period, cards, sampled, moods)}
                  onInstant={() => generate(parsed.messages, period)} />
                </>)}
              </div>
            )}
          </section>
        )}

        {step === "curate" && draft && (
          <Curate
            draft={draft}
            setDraft={setDraft}
            onBack={() => setStep("import")}
            onPreview={() => {
              setStep("preview");
              window.scrollTo(0, 0);
            }}
          />
        )}

        {step === "preview" && draft && (
          <PreviewAndPublish
            draft={draft}
            onBack={() => setStep("curate")}
            onPublished={(r) => {
              setPublished(r);
              setStep("done");
            }}
          />
        )}

        {step === "done" && published && <Done {...published} {...(draft ? { content: buildPublished(draft) } : {})} />}
      </main>
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const all: [Step, string][] = [
    ["import", "Import"],
    ["curate", "Curate"],
    ["preview", "Preview & share"],
  ];
  const idx = step === "done" ? 3 : all.findIndex(([s]) => s === step);
  return (
    <ol className="mb-8 flex gap-2 text-sm">
      {all.map(([s, label], i) => (
        <li
          key={s}
          className={cn(
            "flex-1 border-t-4 pt-2",
            i <= idx ? "border-ink text-ink font-semibold" : "border-border text-muted-foreground",
          )}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}

function Curate({
  draft,
  setDraft,
  onBack,
  onPreview,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onBack: () => void;
  onPreview: () => void;
}) {
  const sections = SECTION_ORDER.map((s) => ({
    s,
    cards: draft.content.cards.filter((c) => c.section === s),
  })).filter((x) => x.cards.length > 0);
  const missing = SECTION_ORDER.filter((s) => !sections.some((x) => x.s === s));
  const live = draft.content.cards.filter((c) => !cardDropReason(c, draft)).length;
  const publishable = wrapSchema.safeParse(buildPublished(draft));

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-foreground">Pick what goes in</h1>
        <p className="mt-2 text-muted-foreground">
          Nothing here is shared yet. Edit, hide names, or remove anything.
        </p>
      </div>

      <div className="rounded-3xl bg-paper shadow-paper p-6">
        <label className="text-sm font-medium text-foreground" htmlFor="wrap-title">
          Wrap title
        </label>
        <input
          id="wrap-title"
          maxLength={120}
          value={draft.content.title}
          onChange={(e) =>
            setDraft({ ...draft, content: { ...draft.content, title: e.target.value } })
          }
          className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-foreground"
        />
        <fieldset className="mt-5">
          <legend className="text-sm font-medium text-foreground">Who are they to you?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {RELATIONSHIPS.map((r) => {
              const on = (draft.content.relationship ?? "friend") === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDraft({ ...draft, content: applyTone(draft.content, r.key) })}
                  className={cn(
                    "press rounded-full border px-3.5 py-1.5 text-sm transition-transform hover:-rotate-1",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground",
                  )}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Changes the wording on the cards. Anything you rewrote yourself stays.
          </p>
        </fieldset>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {(
            [
              ["recipientName", "Who's it for?", "their name, or a nickname", 60],
              ["senderName", "From", "you", 60],
            ] as const
          ).map(([key, label, ph, max]) => (
            <div key={key}>
              <label className="text-sm font-medium text-foreground" htmlFor={`gift-${key}`}>
                {label} <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input
                id={`gift-${key}`}
                maxLength={max}
                placeholder={ph}
                value={draft.content[key] ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, content: { ...draft.content, [key]: e.target.value } })
                }
                className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-foreground"
              />
            </div>
          ))}
        </div>
        <label className="mt-4 block text-sm font-medium text-foreground" htmlFor="gift-note">
          A note on the tag <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id="gift-note"
          maxLength={280}
          rows={2}
          placeholder="no need to be long"
          value={draft.content.senderNote ?? ""}
          onChange={(e) =>
            setDraft({ ...draft, content: { ...draft.content, senderNote: e.target.value } })
          }
          className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-foreground"
        />
        {draft.content.cards.some((c) => c.stat?.sinceYear !== undefined) && (
          <label className="mt-4 flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={!draft.hideSince}
              onChange={(e) => setDraft({ ...draft, hideSince: !e.target.checked })}
            />
            Show “talking since{" "}
            {draft.content.cards.find((c) => c.stat?.sinceYear !== undefined)?.stat?.sinceYear}” on the
            stats card
          </label>
        )}
        <LetterBox draft={draft} setDraft={setDraft} />
        <p className="mt-5 text-sm font-medium text-foreground">Names</p>
        <div className="mt-2 space-y-2">
          {draft.content.participants.map((p, i) => {
            const hidden = p in draft.aliases;
            return (
              <div
                key={p}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex"
              >
                <span className="min-w-0 truncate text-foreground sm:w-40">{p}</span>
                {hidden && (
                  <input
                    aria-label={`Show ${p} as`}
                    maxLength={80}
                    value={draft.aliases[p] ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, aliases: { ...draft.aliases, [p]: e.target.value } })
                    }
                    className="col-span-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm sm:order-none sm:flex-1"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...draft.aliases };
                    if (hidden) delete next[p];
                    else next[p] = `Person ${i + 1}`;
                    setDraft({ ...draft, aliases: next });
                  }}
                  className="shrink-0 rounded-full border border-border px-3 py-1 text-sm text-foreground sm:ml-auto"
                >
                  {hidden ? "Show name" : "Hide name"}
                </button>
              </div>
            );
          })}
        </div>
        {Object.keys(draft.aliases).length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Hidden names are replaced in quotes, captions and quiz answers too.
          </p>
        )}
      </div>

      {sections.map(({ s, cards }) => (
        <div key={s}>
          <h2 className="mb-3 text-2xl font-bold tracking-[-0.02em] text-foreground">
            {SECTION_LABELS[s]}
          </h2>
          <div className="space-y-4">
            {cards.map((c) => (
              <CardEditor key={c.id} card={c} draft={draft} setDraft={setDraft} />
            ))}
          </div>
        </div>
      ))}
      {missing.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Skipped (not enough in the chat to back them up):{" "}
          {missing.map((m) => SECTION_LABELS[m]).join(", ")}.
        </p>
      )}

      <div className="sticky bottom-4 flex gap-3 rounded-full border border-border bg-card/95 p-2 shadow-lg backdrop-blur">
        <button type="button" onClick={onBack} className="rounded-full px-5 py-3 text-foreground">
          Back
        </button>
        <button
          type="button"
          disabled={live === 0 || !publishable.success}
          onClick={onPreview}
          className="flex-1 press rounded-full bg-primary py-3 font-medium text-primary-foreground disabled:opacity-40"
        >
          Preview as recipient ({live} cards)
        </button>
      </div>
      {!publishable.success && live > 0 && (
        <p role="alert" className="text-sm text-destructive">
          {publishable.error.issues[0]?.message ?? "Check your title and cards before sharing."}
        </p>
      )}
    </section>
  );
}

function CardEditor({
  card,
  draft,
  setDraft,
}: {
  card: Card;
  draft: Draft;
  setDraft: (d: Draft) => void;
}) {
  const [showEvidence, setShowEvidence] = useState(false);
  const reason = cardDropReason(card, draft);
  const removed = draft.removedCards.includes(card.id);
  const edit = draft.edits[card.id] ?? {};
  const setEdit = (patch: { title?: string; caption?: string }) =>
    setDraft({ ...draft, edits: { ...draft.edits, [card.id]: { ...edit, ...patch } } });
  const toggleQuote = (id: string) =>
    setDraft({
      ...draft,
      removedQuotes: draft.removedQuotes.includes(id)
        ? draft.removedQuotes.filter((x) => x !== id)
        : [...draft.removedQuotes, id],
    });

  return (
    <article
      data-testid="card-editor"
      className={cn("rounded-3xl bg-paper shadow-paper p-5", reason && "opacity-60")}
    >
      {card.id.startsWith("local-") && (
        <p className="mb-3 text-xs font-medium text-tomato">On-device AI suggestion · review against the quotes</p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0 space-y-2">
          {card.section === "quiz" && card.quiz ? (
            <p className="text-lg font-bold tracking-[-0.02em] text-foreground">
              {card.quiz.question}
            </p>
          ) : (
            <input
              aria-label="Card title"
              maxLength={200}
              value={edit.title ?? card.title}
              onChange={(e) => setEdit({ title: e.target.value })}
              className="w-full rounded-lg border border-transparent bg-transparent px-1 text-xl font-bold tracking-[-0.02em] text-foreground hover:border-input focus:border-input"
            />
          )}
          {card.section !== "quiz" && (
            <textarea
              aria-label="Caption"
              maxLength={600}
              rows={2}
              value={edit.caption ?? card.caption}
              onChange={(e) => setEdit({ caption: e.target.value })}
              className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
          )}
          {card.quiz && (
            <p className="text-sm text-muted-foreground">
              Choices: {card.quiz.choices.join(" · ")} — answer:{" "}
              <b>{card.quiz.choices[card.quiz.answerIndex]}</b>
            </p>
          )}
          {card.stat && (
            <p className="text-sm text-muted-foreground">
              {card.stat.totalMessages} messages over {card.stat.activeDays} days · busiest{" "}
              {card.stat.busiestDate}
              {card.stat.busiestTie ? " (tied)" : ""} with {card.stat.busiestCount}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            setDraft({
              ...draft,
              removedCards: removed
                ? draft.removedCards.filter((x) => x !== card.id)
                : [...draft.removedCards, card.id],
            })
          }
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm text-foreground"
        >
          {removed ? (
            <>
              <Undo2 className="size-4" /> Restore
            </>
          ) : (
            <>
              <Trash2 className="size-4" /> Remove card
            </>
          )}
        </button>
      </div>

      {card.quotes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {card.quotes.map((q) => {
            const qRemoved = draft.removedQuotes.includes(q.id);
            return (
              <li
                key={q.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-xl bg-muted px-3 py-2"
              >
                <div className={cn("min-w-0", qRemoved && "line-through opacity-50")}>
                  <p className="whitespace-pre-wrap text-sm text-foreground">{q.text}</p>
                  <p className="text-xs text-muted-foreground">
                    {q.author} · {fmt(q.date)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleQuote(q.id)}
                  aria-label={qRemoved ? "Restore quote" : "Remove quote"}
                  className="shrink-0 text-xs font-semibold text-tomato hover:underline"
                >
                  {qRemoved ? "Restore" : "Remove quote"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {card.evidence && card.evidence.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowEvidence((v) => !v)}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground"
          >
            <FileText className="size-4" /> Busiest day's messages (private)
            <ChevronDown
              className={cn("size-4 transition-transform", showEvidence && "rotate-180")}
            />
          </button>
          {showEvidence && (
            <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-xl bg-muted p-3 text-sm">
              {card.evidence.map((q) => (
                <li key={q.id} className="text-foreground">
                  <b>{q.author}:</b> {q.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {reason && !removed && (
        <p className="mt-3 inline-flex items-center gap-1 text-sm text-destructive">
          <AlertTriangle className="size-4" /> Won't be shared: {reason.toLowerCase()}.
        </p>
      )}
    </article>
  );
}

function PreviewAndPublish({
  draft,
  onBack,
  onPublished,
}: {
  draft: Draft;
  onBack: () => void;
  onPublished: (r: { slug: string; manageToken: string }) => void;
}) {
  const content = useMemo(() => buildPublished(draft), [draft]);
  const [ack, setAck] = useState(false);
  const publish = useServerFn(publishWrap);
  const attempt = useRef<PublicationAttempt | null>(null);
  const m = useMutation({
    mutationFn: () => {
      attempt.current ??= newPublicationAttempt();
      return publish({ data: { content, attempt: attempt.current } });
    },
    onSuccess: (r) => {
      const saved = saveMyWrap({
        slug: r.slug,
        token: r.manageToken,
        title: content.title,
        createdAt: new Date().toISOString(),
      });
      onPublished(r);
      if (!saved)
        toast.warning(
          "Your wrap is live, but this browser couldn't save your private link. Keep a copy now.",
        );
    },
    onError: () => toast.error("Publishing didn't finish. Your edits are safe — try again."),
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold tracking-[-0.02em] text-foreground">
          This is what they'll see
        </h1>
        <p className="mt-2 text-muted-foreground">
          <Eye className="mr-1 inline size-4" /> Quiz answers are shown here so you can check them.
          Recipients guess first.
        </p>
      </div>
      <div className="mx-auto max-w-sm">
        <WrapPlayer wrap={content} revealAll className="h-[640px] shadow-2xl" />
      </div>
      <div className="space-y-4 rounded-3xl bg-paper shadow-paper p-6">
        <label className="flex items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            className="mt-1 size-4 accent-[var(--ink)]"
          />
          I understand anyone who has or is forwarded the link can view this wrap. Only these{" "}
          {content.cards.length} cards are saved — not my chat.
        </label>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={m.isPending}
            onClick={onBack}
            className="rounded-full border border-border px-5 py-3 text-foreground disabled:opacity-40"
          >
            Keep editing
          </button>
          <button
            type="button"
            disabled={!ack || m.isPending || !wrapSchema.safeParse(content).success}
            onClick={() => m.mutate()}
            className="flex-1 press rounded-full bg-primary py-3 font-medium text-primary-foreground disabled:opacity-40"
          >
            {m.isPending
              ? "Wrapping…"
              : m.isError
                ? "Try publishing again"
                : "Wrap it up & get the link"}
          </button>
        </div>
      </div>
    </section>
  );
}

function Done({ slug, manageToken, content }: { slug: string; manageToken: string; content?: Pick<import("@/lib/wrap-types").WrapContent, "title" | "recipientName" | "senderName" | "senderNote"> }) {
  const origin = window.location.origin;
  const view = `${origin}/w/${slug}`;
  const manage = `${origin}/manage/${slug}#${manageToken}`;
  const message = giftMessage(view, content?.recipientName);
  const copy = async (t: string) => {
    try {
      await navigator.clipboard.writeText(t);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy automatically. Select the link and copy it.");
    }
  };
  return (
    <section className="space-y-6">
      <h1 className="text-5xl font-bold tracking-[-0.02em] text-foreground">
        It's wrapped.
      </h1>
      <LinkBox label="Send this to them" value={view} onCopy={() => copy(view)} />
      <LinkBox
        label="Keep this one for you (it lets you turn it off)"
        value={manage}
        onCopy={() => copy(manage)}
      />
      <GiftActions gift={giftCardFields(content ?? { title: "A gift for you" }, view)} />
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">A message to send with it</p>
        <p className="mt-2 break-words text-foreground">{message}</p>
        <button
          type="button"
          onClick={() => copy(message)}
          className="press mt-3 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
        >
          Copy message
        </button>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/w/$slug"
          params={{ slug }}
          className="press rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground"
        >
          Open wrap
        </Link>
        <Link to="/" className="rounded-full border border-border px-6 py-3 text-foreground">
          Home
        </Link>
      </div>
    </section>
  );
}

function LinkBox({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <input
          aria-label={label}
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 w-full bg-transparent font-mono text-sm text-foreground"
        />
        <button
          type="button"
          onClick={onCopy}
          className="shrink-0 rounded-full bg-butter px-4 py-2 text-sm font-semibold text-ink transition-transform hover:-rotate-2 active:scale-95"
        >
          Copy
        </button>
      </div>
    </div>
  );
}
