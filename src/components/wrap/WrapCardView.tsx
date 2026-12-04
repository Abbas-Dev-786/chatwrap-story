import { useState } from "react";
import type { Card, Quote } from "@/lib/wrap-types";
import { SECTION_LABELS } from "@/lib/wrap-types";
import { cn } from "@/lib/utils";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function QuoteBubble({ q, side }: { q: Quote; side: "left" | "right" }) {
  return (
    <div className={cn("flex flex-col", side === "right" ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-snug text-foreground shadow-sm",
          side === "right" ? "rounded-br-sm bg-bubble-me" : "rounded-bl-sm bg-bubble-them",
        )}
      >
        {q.text}
      </div>
      <span className="mt-1 px-1 text-xs text-stage-foreground/60">
        {q.author} · {fmtDate(q.date)}
      </span>
    </div>
  );
}

function Quotes({ quotes, participants }: { quotes: Quote[]; participants: string[] }) {
  const first = participants[0];
  return (
    <div className="flex flex-col gap-3">
      {quotes.map((q) => (
        <QuoteBubble key={q.id} q={q} side={q.author === first ? "right" : "left"} />
      ))}
    </div>
  );
}

function QuizView({ card, participants, revealAll }: { card: Card; participants: string[]; revealAll?: boolean }) {
  const [guess, setGuess] = useState<number | null>(null);
  const quiz = card.quiz!;
  const revealed = guess !== null || revealAll;
  const quote = card.quotes.find((q) => q.id === quiz.revealQuoteId);
  return (
    <div className="flex flex-col gap-5">
      <p className="font-display text-2xl leading-snug text-stage-foreground">{quiz.question}</p>
      <div className="grid gap-2">
        {quiz.choices.map((c, i) => {
          const correct = i === quiz.answerIndex;
          return (
            <button
              key={c + i}
              type="button"
              disabled={revealed}
              onClick={() => setGuess(i)}
              className={cn(
                "rounded-xl border border-stage-foreground/25 px-4 py-3 text-left text-base font-medium text-stage-foreground transition-colors hover:bg-stage-foreground/10 disabled:cursor-default",
                revealed && correct && "border-accent bg-accent text-accent-foreground hover:bg-accent",
                revealed && guess === i && !correct && "border-destructive/60 opacity-70",
              )}
            >
              {c}
              {revealed && correct && " ✓"}
            </button>
          );
        })}
      </div>
      {revealed && (
        <div className="animate-in fade-in slide-in-from-bottom-2">
          <p className="mb-2 text-sm text-stage-foreground/70">
            {guess === null ? "Answer" : guess === quiz.answerIndex ? "You got it!" : "Not quite."}
          </p>
          {quote && <QuoteBubble q={quote} side="left" />}
        </div>
      )}
    </div>
  );
}

export function WrapCardView({
  card,
  participants,
  revealAll,
}: {
  card: Card;
  participants: string[];
  revealAll?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{SECTION_LABELS[card.section]}</p>
        {card.section !== "quiz" && (
          <h2 className="mt-2 font-display text-4xl leading-tight text-stage-foreground">{card.title}</h2>
        )}
        {card.section === "quiz" && (
          <h2 className="mt-2 font-display text-xl text-stage-foreground/80">{card.title}</h2>
        )}
        {card.caption && <p className="mt-2 text-base text-stage-foreground/75">{card.caption}</p>}
      </div>

      {card.stat && (
        <div className="grid grid-cols-2 gap-3">
          <Stat big={card.stat.totalMessages.toLocaleString()} label="messages" />
          <Stat big={String(card.stat.activeDays)} label="days you talked" />
          {card.stat.busiestDate && (
            <div className="col-span-2 rounded-2xl bg-stage-foreground/10 p-4">
              <p className="text-sm text-stage-foreground/70">
                {card.stat.busiestTie ? "One of your busiest days" : "Your busiest day"}
              </p>
              <p className="font-display text-2xl text-stage-foreground">
                {fmtDate(card.stat.busiestDate + "T12:00:00")} · {card.stat.busiestCount} messages
              </p>
            </div>
          )}
          <div className="col-span-2 space-y-2">
            {card.stat.perPerson.slice(0, 6).map((p) => (
              <div key={p.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-stage-foreground">
                <div className="min-w-0">
                  <div className="truncate text-sm">{p.name}</div>
                  <div className="mt-1 h-2 rounded-full bg-stage-foreground/10">
                    <div
                      className="h-2 rounded-full bg-accent"
                      style={{ width: `${Math.max(4, (p.count / card.stat!.perPerson[0]!.count) * 100)}%` }}
                    />
                  </div>
                </div>
                <span className="shrink-0 text-sm tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
          <p className="col-span-2 text-xs text-stage-foreground/55">
            Covers {fmtDate(card.stat.firstDate)} – {fmtDate(card.stat.lastDate)} in this export. Photos and other media aren't counted.
          </p>
        </div>
      )}

      {card.section === "dictionary" && card.phraseCount !== undefined && (
        <p className="text-sm text-stage-foreground/70">
          “{card.phrase}” appeared in {card.phraseCount} messages. First seen in this export on{" "}
          {card.quotes[0] ? fmtDate(card.quotes[0].date) : "—"}.
        </p>
      )}

      {card.quiz ? (
        <QuizView key={card.id} card={card} participants={participants} {...(revealAll ? { revealAll } : {})} />
      ) : (
        card.quotes.length > 0 && <Quotes quotes={card.quotes} participants={participants} />
      )}
    </div>
  );
}

function Stat({ big, label }: { big: string; label: string }) {
  return (
    <div className="rounded-2xl bg-stage-foreground/10 p-4">
      <p className="font-display text-4xl text-stage-foreground">{big}</p>
      <p className="text-sm text-stage-foreground/70">{label}</p>
    </div>
  );
}
