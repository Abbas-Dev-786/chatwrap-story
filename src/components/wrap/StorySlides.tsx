import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Card, Quote, SectionKey, StatBlock, QuizBlock } from "@/lib/wrap-types";
import { cn } from "@/lib/utils";
import { toneLines, type Relationship } from "@/lib/tone";

/* ------------------------------------------------------------ themes */

export type SlideTheme = SectionKey | "cover" | "end";

/** One bold colour per section. Text colour drives bars and muted text via currentColor. */
export const THEME: Record<
  SlideTheme,
  { bg: string; fg: string; hand: string; note: string; bubble: string }
> = {
  cover: {
    bg: "bg-cream",
    fg: "text-ink",
    hand: "text-flame",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  stats: {
    bg: "bg-ink",
    fg: "text-cream",
    hand: "text-butter",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  months: {
    bg: "bg-cream",
    fg: "text-ink",
    hand: "text-flame",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  remember: {
    bg: "bg-butter",
    fg: "text-ink",
    hand: "text-flame",
    note: "bg-paper",
    bubble: "bg-paper",
  },
  dictionary: {
    bg: "bg-pink",
    fg: "text-ink",
    hand: "text-flame",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  quiz: {
    bg: "bg-flame",
    fg: "text-cream",
    hand: "text-butter",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  awards: {
    bg: "bg-midnight",
    fg: "text-cream",
    hand: "text-butter",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  little: {
    bg: "bg-mint",
    fg: "text-ink",
    hand: "text-flame",
    note: "bg-butter",
    bubble: "bg-paper",
  },
  end: {
    bg: "bg-ink",
    fg: "text-cream",
    hand: "text-butter",
    note: "bg-butter",
    bubble: "bg-paper",
  },
};

const d = (ms: number): CSSProperties => ({ ["--d" as string]: `${ms}ms` });

const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const dayYear = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const time = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    .replace(" ", "")
    .toLowerCase();

/* ------------------------------------------------------------ bits */

function TapeStrip({
  className,
  rotate = -6,
  tone = "bg-sage",
}: {
  className?: string;
  rotate?: number;
  tone?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("tape h-5 w-16", tone, className)}
      style={{ rotate: `${rotate}deg` }}
    />
  );
}

function Hand({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <p
      className={cn("rise-in font-hand text-[28px] font-bold leading-[1.02]", className)}
      style={d(delay)}
    >
      {children}
    </p>
  );
}

export function Bubble({
  q,
  delay = 0,
  align = "left",
  tilt = 0,
  circled = false,
  tapeTone = "bg-butter/70",
}: {
  q: Quote;
  delay?: number;
  align?: "left" | "right";
  tilt?: number;
  circled?: boolean;
  tapeTone?: string;
}) {
  return (
    <div
      className={cn("rise-in relative w-fit max-w-[86%]", align === "right" && "ml-auto")}
      style={d(delay)}
    >
      <div
        className={cn(
          "relative rounded-[18px] bg-paper px-4 py-3 text-ink shadow-[0_3px_0_color-mix(in_oklab,black_10%,transparent)]",
          align === "right" ? "rounded-tr-[4px]" : "rounded-tl-[4px]",
        )}
        style={{ rotate: `${tilt}deg` }}
      >
        <TapeStrip
          tone={tapeTone}
          className={cn("-top-2.5 h-4 w-12", align === "right" ? "right-6" : "left-6")}
          rotate={align === "right" ? 5 : -6}
        />
        <p className="text-[11px] font-semibold text-ink/55">{q.author}</p>
        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15px] leading-snug">
          {q.text}
        </p>
        {circled && (
          <svg
            aria-hidden
            className="pointer-events-none absolute -inset-x-4 -inset-y-4 h-[calc(100%+32px)] w-[calc(100%+32px)] overflow-visible"
            viewBox="0 0 300 110"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M40 12C110 0 250 2 288 30c14 30-20 66-110 72C80 108 8 94 10 54 12 26 60 10 130 8"
              stroke="var(--flame)"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="draw-in"
              style={{ animationDelay: `${delay + 350}ms` }}
            />
          </svg>
        )}
      </div>
    </div>
  );
}

function Sticky({
  children,
  className,
  tone,
  delay = 0,
  rotate = 3,
}: {
  children: ReactNode;
  className?: string;
  tone: string;
  delay?: number;
  rotate?: number;
}) {
  return (
    <div
      className={cn("stick-in relative", className)}
      style={{ ...d(delay), ["--r" as string]: `${rotate}deg` }}
    >
      <div
        className={cn(
          "relative rounded-[4px] px-5 pb-5 pt-7 text-ink shadow-[0_12px_22px_-10px_color-mix(in_oklab,black_55%,transparent)]",
          tone,
        )}
      >
        <TapeStrip className="-top-3 left-1/2 w-24 -translate-x-1/2" tone="bg-sage" rotate={-5} />
        {children}
      </div>
    </div>
  );
}

function useCountUp(target: number, ms = 1100) {
  const [n, setN] = useState(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

/* ------------------------------------------------------------ slides */

export function CoverSlide({
  title,
  year,
  people,
  to,
  from,
  note,
  relationship,
}: {
  title: string;
  year: number;
  people: string[];
  relationship?: Relationship | undefined;
  to?: string | undefined;
  from?: string | undefined;
  note?: string | undefined;
}) {
  const idx = title.lastIndexOf(String(year));
  const head = idx >= 0 ? title.slice(0, idx) : title;
  const tail = idx >= 0 ? title.slice(idx) : "";
  return (
    <div className="flex h-full flex-col justify-center">
      {to || from ? (
        <div
          className="gift-tag relative w-fit max-w-full -rotate-2 rounded-lg bg-cream px-5 pb-4 pt-5 text-ink shadow-paper"
          style={d(80)}
        >
          <span aria-hidden className="absolute -top-2.5 left-6 h-5 w-16 rotate-[-4deg] bg-butter/80" />
          <p className="font-mono text-[11px] uppercase tracking-wider opacity-60">gift tag</p>
          {to && <p className="mt-1 break-words font-hand text-[30px] leading-none">for {to}</p>}
          {from && <p className="mt-1 break-words font-hand text-[22px] leading-tight opacity-80">from {from}</p>}
          {note && <p className="mt-3 max-w-[26ch] break-words text-[15px] leading-snug">{note}</p>}
        </div>
      ) : (
        <Hand className="text-flame -rotate-3 w-max whitespace-pre-line" delay={100}>
          {toneLines(relationship).cover}
        </Hand>
      )}
      <h1
        className="rise-in mt-8 break-words [overflow-wrap:anywhere] font-serif text-[48px] sm:text-[56px] font-extrabold leading-[0.92]"
        style={d(250)}
      >
        {head}
        {tail && <span className="marker">{tail}</span>}
      </h1>
      <p
        className="rise-in mt-6 font-mono text-xs uppercase tracking-wider opacity-60"
        style={d(450)}
      >
        {people.join(" · ")}
      </p>
    </div>
  );
}

export function EndSlide({
  year,
  custom,
  from,
  letter,
  relationship,
  onReplay,
}: {
  letter?: string | undefined;
  relationship?: Relationship | undefined;
  year: number;
  custom?: boolean;
  from?: string | undefined;
  onReplay: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-center">
      <h2 className="rise-in font-numeric text-[64px] leading-[0.88] tracking-[-0.05em]">
        that was
        <br />
        {custom ? "us." : `${year}.`}
      </h2>
      <Hand className="mt-6 -rotate-2 text-butter" delay={250}>
        {from ? `made for you by ${from}.` : custom ? "more of this, please." : toneLines(relationship).end}
      </Hand>
      {letter && (
        <div
          className="pop-in relative mt-7 max-w-[30ch] rotate-1 rounded-md bg-cream px-5 py-4 text-ink shadow-paper"
          style={d(350)}
        >
          <span aria-hidden className="absolute -top-2.5 right-6 h-5 w-14 rotate-6 bg-butter/80" />
          <p className="whitespace-pre-line break-words font-hand text-[22px] leading-snug">{letter}</p>
          {from && <p className="mt-2 text-right font-hand text-[20px] opacity-70">— {from}</p>}
        </div>
      )}
      <div className="mt-10 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onReplay}
        className="pop-in w-fit rounded-full bg-cream px-6 py-3.5 font-semibold text-ink transition-transform hover:-rotate-2 active:scale-95"
        style={d(450)}
      >
        ↺ play it again
      </button>
      <a
        href="/create"
        className="pop-in w-fit rounded-full border-2 border-current px-6 py-3 font-semibold transition-transform hover:rotate-2 active:scale-95"
        style={d(550)}
      >
        make one back →
      </a>
      </div>
    </div>
  );
}

function StatsSlide({
  stat: s,
  people,
  scope,
  relationship,
}: {
  stat: StatBlock;
  people: string[];
  scope: string;
  relationship?: Relationship | undefined;
}) {
  const n = useCountUp(s.totalMessages);
  const lines = toneLines(relationship);
  const aside = people.length === 2 ? lines.stats2 : lines.statsN;
  return (
    <div className="flex h-full flex-col">
      <Hand className="w-max -rotate-3 whitespace-pre-line text-butter" delay={80}>
        {aside}
      </Hand>
      <div className="mt-8">
        <p
          className="rise-in break-words font-numeric text-[72px] sm:text-[96px] leading-[0.85] tabular-nums"
          style={d(180)}
        >
          {n.toLocaleString()}
        </p>
        <div className="relative mt-3 w-max">
          <p className="rise-in text-[22px] font-semibold tracking-tight" style={d(300)}>
            messages {scope}
          </p>
          <svg
            aria-hidden
            className="absolute -bottom-2 left-0 w-full"
            height="8"
            viewBox="0 0 200 8"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M2 5 C60 1, 140 8, 198 3"
              stroke="var(--flame)"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="draw-in"
              style={{ animationDelay: "600ms" }}
            />
          </svg>
        </div>
      </div>
      {s.sinceYear !== undefined && (
        <p
          className="pop-in mt-7 w-fit -rotate-2 rounded-md bg-butter px-3 py-1 font-hand text-[22px] leading-tight text-ink"
          style={d(520)}
        >
          talking since {s.sinceYear}
        </p>
      )}
      {s.perPerson.length > 1 && (
        <div className="rise-in mt-8 space-y-1.5 font-mono text-xs" style={d(420)}>
          {s.perPerson.slice(0, 4).map((p) => (
            <div
              key={p.name}
              className="grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)_auto] items-center gap-2"
            >
              <span className="truncate opacity-80">{p.name}</span>
              <span className="h-1.5 rounded-full bg-current/15">
                <span
                  className="block h-full rounded-full bg-butter"
                  style={{
                    width: `${Math.min(100, Math.max(4, (p.count / Math.max(1, s.perPerson[0]?.count ?? 1)) * 100))}%`,
                  }}
                />
              </span>
              <span className="tabular-nums opacity-80">{p.count}</span>
            </div>
          ))}
        </div>
      )}
      {s.busiestDate && (
        <Sticky tone="bg-butter" className="ml-auto mr-1 mt-9 w-[220px]" delay={600}>
          <p className="font-hand text-[25px] font-bold leading-[1.05]">
            {s.busiestTie ? "one of your busiest days" : "busiest day"}:{" "}
            {day(s.busiestDate + "T12:00:00")}.
            <br />
            {s.busiestCount} messages.
          </p>
          <p className="mt-1 font-hand text-[20px] leading-[1.1] opacity-75">
            ({s.activeDays} days you talked at all)
          </p>
        </Sticky>
      )}
      <p className="mt-auto pt-6 font-mono text-[11px] opacity-60">
        Covers {dayYear(s.firstDate)} – {dayYear(s.lastDate)}
      </p>
    </div>
  );
}

function RememberSlide({ card }: { card: Card }) {
  const last = card.quotes.length - 1;
  return (
    <div className="flex h-full flex-col">
      <p className="rise-in font-mono text-[11px] uppercase tracking-wider opacity-70">
        {card.title}
      </p>
      <h2
        className="rise-in mt-2 font-serif text-[60px] font-extrabold leading-[0.9] tracking-[-0.03em]"
        style={d(80)}
      >
        Remember when?
      </h2>
      <div className="relative mt-8 flex flex-col gap-7 border-l-2 border-dashed border-current/30 pl-5">
        {card.quotes.map((q, i) => (
          <div key={q.id}>
            <p
              className="rise-in mb-2 font-mono text-[11px] uppercase tracking-wide"
              style={d(220 + i * 220)}
            >
              {day(q.date)}
            </p>
            <Bubble
              q={q}
              delay={260 + i * 220}
              tilt={i % 2 ? 1 : -1}
              align={i % 2 ? "right" : "left"}
              circled={i === last && last > 0}
              tapeTone="bg-cream/80"
            />
          </div>
        ))}
      </div>
      {card.caption && (
        <div
          className="rise-in mt-auto flex items-end gap-2 pt-6"
          style={d(400 + card.quotes.length * 220)}
        >
          <svg
            aria-hidden
            width="48"
            height="40"
            viewBox="0 0 70 60"
            fill="none"
            stroke="var(--flame)"
            strokeWidth="3"
            strokeLinecap="round"
            className="shrink-0 -scale-x-100 rotate-180"
          >
            <path d="M8 50C20 30 40 18 60 10" />
            <path d="M48 8l12 2-5 11" />
          </svg>
          <p className="font-hand text-[30px] font-bold leading-none text-flame">{card.caption}</p>
        </div>
      )}
    </div>
  );
}

function DictionarySlide({ card }: { card: Card }) {
  const phrase = card.phrase ?? card.title.replace(/[“”]/g, "");
  return (
    <div className="flex h-full flex-col">
      <p className="rise-in font-mono text-[11px] uppercase tracking-wider opacity-70">
        Our dictionary
      </p>
      <h2
        className="rise-in mt-3 break-words font-serif text-[72px] font-extrabold leading-[0.88] tracking-[-0.04em]"
        style={d(100)}
      >
        {phrase}
      </h2>
      <p className="rise-in mt-2 font-hand text-2xl" style={d(220)}>
        (n.) ·{" "}
        <span className="font-mono text-xs not-italic">
          said {card.phraseCount ?? card.quotes.length} times
        </span>
      </p>
      {card.caption && (
        <Sticky tone="bg-butter" className="mt-7 w-[88%]" delay={350} rotate={-2}>
          <p className="font-hand text-[24px] font-bold leading-[1.1]">{card.caption}</p>
        </Sticky>
      )}
      <div className="mt-8 flex flex-col gap-4">
        {card.quotes.slice(0, 3).map((q, i) => (
          <div key={q.id}>
            {i === 0 && (
              <p className="rise-in mb-1.5 font-mono text-[11px] uppercase" style={d(550)}>
                first seen · {day(q.date)}
              </p>
            )}
            <Bubble
              q={q}
              delay={600 + i * 160}
              align={i % 2 ? "right" : "left"}
              tilt={i % 2 ? 1 : -1}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function QuizSlide({
  card,
  quiz,
  number,
  of,
  revealAll,
}: {
  card: Card;
  quiz: QuizBlock;
  number: number;
  of: number;
  revealAll?: boolean;
}) {
  const [guess, setGuess] = useState<number | null>(null);
  const revealed = guess !== null || !!revealAll;
  const quote = card.quotes.find((q) => q.id === quiz.revealQuoteId);
  return (
    <div className="flex h-full flex-col">
      <p className="rise-in text-xs font-semibold uppercase tracking-[0.18em] opacity-75">
        Quiz · {number} of {of}
      </p>
      <h2
        className="rise-in mt-3 font-serif text-[30px] font-extrabold leading-[1.08]"
        style={{ ...d(80), textWrap: "balance" }}
      >
        Who said {quiz.question}?
      </h2>
      <div className="mt-6 flex flex-col gap-3">
        {quiz.choices.map((c, i) => {
          const right = i === quiz.answerIndex;
          const picked = guess === i;
          return (
            <button
              key={c + i}
              type="button"
              disabled={revealed}
              onClick={() => setGuess(i)}
              className={cn(
                "rise-in relative flex h-14 items-center justify-between rounded-[22px] border-2 border-cream/60 px-6 text-left font-serif text-[19px] font-bold transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:border-cream enabled:active:scale-[0.98]",
                revealed && right && "border-cream bg-cream text-ink",
                revealed && !right && "opacity-55",
                picked && !right && "line-through decoration-2",
              )}
              style={d(200 + i * 80)}
            >
              <span className="min-w-0 truncate">{c}</span>
              {revealed && right && (
                <span className="relative shrink-0">
                  <svg
                    aria-hidden
                    width="34"
                    height="30"
                    viewBox="0 0 34 30"
                    fill="none"
                    stroke="var(--flame)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M3 16l8 9L31 3"
                      className="draw-in"
                      style={{ animationDelay: "0ms", animationDuration: "0.4s" }}
                    />
                  </svg>
                  {picked && (
                    <svg
                      aria-hidden
                      className="pop-in absolute -right-7 -top-8"
                      width="40"
                      height="40"
                      viewBox="0 0 40 40"
                      stroke="var(--butter)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    >
                      <path d="M20 4v7M33 9l-5 5M36 22h-7M33 34l-5-5" />
                    </svg>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {revealed && quote && (
        <Sticky tone="bg-butter" className="mt-8" rotate={-2} delay={150}>
          <p className="font-serif text-lg font-extrabold">
            {guess === null ? "" : guess === quiz.answerIndex ? "yep. " : "nope — "}
            {quote.author}, {day(quote.date)}, {time(quote.date)}
          </p>
          <p
            className="mt-3 w-fit max-w-full rounded-2xl bg-paper px-4 py-3 text-[15px] leading-snug"
            style={{ rotate: "-1deg" }}
          >
            {quote.text}
          </p>
        </Sticky>
      )}
    </div>
  );
}

function AwardSlide({ card }: { card: Card }) {
  return (
    <div className="flex h-full flex-col">
      <div
        className="pop-in grid size-16 -rotate-6 place-items-center rounded-full bg-butter text-3xl shadow-lg"
        style={d(60)}
      >
        🏆
      </div>
      <p
        className="rise-in mt-6 text-xs font-semibold uppercase tracking-[0.18em] opacity-75"
        style={d(120)}
      >
        Chat awards · and the award goes to
      </p>
      <h2
        className="rise-in mt-3 font-numeric text-[56px] leading-[0.9] tracking-[-0.04em]"
        style={d(200)}
      >
        {card.title}
      </h2>
      {card.caption && (
        <Hand className="mt-4 -rotate-2 text-butter" delay={320}>
          {card.caption}
        </Hand>
      )}
      <div className="mt-8 flex flex-col gap-4">
        {card.quotes.map((q, i) => (
          <Bubble
            key={q.id}
            q={q}
            delay={420 + i * 160}
            align={i % 2 ? "right" : "left"}
            tilt={i % 2 ? 1.2 : -1}
          />
        ))}
      </div>
    </div>
  );
}

function LittleSlide({ card }: { card: Card }) {
  return (
    <div className="flex h-full flex-col">
      <p className="rise-in font-mono text-[11px] uppercase tracking-wider opacity-70">
        Little things
      </p>
      <h2
        className="rise-in mt-3 font-serif text-[52px] font-extrabold leading-[0.92] tracking-[-0.03em]"
        style={d(100)}
      >
        {card.title}
      </h2>
      <div className="mt-9 flex flex-col gap-6">
        {card.quotes.map((q, i) => (
          <div key={q.id}>
            <p className="rise-in mb-2 font-mono text-[11px] uppercase" style={d(250 + i * 260)}>
              {day(q.date)} · {time(q.date)}
            </p>
            <Bubble
              q={q}
              delay={290 + i * 260}
              align={i % 2 ? "right" : "left"}
              tilt={i % 2 ? 1 : -1.2}
            />
          </div>
        ))}
      </div>
      {card.caption && (
        <Hand className="mt-auto pt-6 -rotate-2 text-flame" delay={500 + card.quotes.length * 260}>
          {card.caption}
        </Hand>
      )}
    </div>
  );
}

export function CardSlide({
  card,
  people,
  quizNumber,
  quizTotal,
  revealAll,
  scope = "this year",
  relationship,
}: {
  card: Card;
  people: string[];
  quizNumber: number;
  quizTotal: number;
  revealAll?: boolean;
  scope?: string;
  relationship?: Relationship | undefined;
}) {
  if (card.quiz)
    return (
      <QuizSlide
        card={card}
        quiz={card.quiz}
        number={quizNumber}
        of={quizTotal}
        {...(revealAll ? { revealAll } : {})}
      />
    );
  switch (card.section) {
    case "stats":
      return card.stat ? <StatsSlide stat={card.stat} people={people} scope={scope} relationship={relationship} /> : null;
    case "months":
      return card.series ? <MonthsSlide card={card} series={card.series} /> : null;
    case "remember":
      return <RememberSlide card={card} />;
    case "dictionary":
      return <DictionarySlide card={card} />;
    case "awards":
      return <AwardSlide card={card} />;
    default:
      return <LittleSlide card={card} />;
  }
}

function MonthsSlide({ card, series }: { card: Card; series: NonNullable<Card["series"]> }) {
  const max = Math.max(1, ...series.map((s) => s.count));
  const moods = series.filter((s) => s.mood);
  return (
    <div className="flex h-full flex-col">
      <p className="rise-in font-mono text-[11px] uppercase tracking-wider opacity-70">Our months</p>
      <h2
        className="rise-in mt-3 font-serif text-[44px] font-extrabold leading-[0.92] tracking-[-0.03em]"
        style={d(100)}
      >
        {card.title}
      </h2>
      <div className="mt-8 flex h-44 items-end gap-[3px]" aria-hidden>
        {series.map((s, i) => (
          <div key={s.key} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div
              className={cn("grow-up w-full rounded-t-sm", s.mood ? "bg-flame" : "bg-ink/80")}
              style={{ height: `${Math.max(3, (s.count / max) * 100)}%`, ...d(200 + i * 40) }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] font-mono text-[9px] uppercase opacity-60" aria-hidden>
        {series.map((s, i) => (
          <span key={s.key} className="min-w-0 flex-1 truncate text-center">
            {series.length <= 12 || i % 3 === 0 ? s.label.slice(0, 3) : ""}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {series.map((s) => (
          <li key={s.key}>
            {s.label}: {s.count} messages{s.mood ? `, ${s.mood}` : ""}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-col gap-3">
        {moods.map((s, i) => (
          <p
            key={s.key}
            className={cn("pop-in w-fit rounded-md px-3 py-1 font-hand text-[24px]", i ? "rotate-2 bg-mint" : "-rotate-2 bg-butter")}
            style={d(700 + i * 200)}
          >
            {s.label}: {s.mood} · {s.count.toLocaleString()}
          </p>
        ))}
      </div>
    </div>
  );
}
