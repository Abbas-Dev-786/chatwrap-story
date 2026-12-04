import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { WrapContent } from "@/lib/wrap-types";
import { WrapCardView } from "./WrapCardView";
import { cn } from "@/lib/utils";

export function WrapPlayer({
  wrap,
  revealAll,
  className,
}: {
  wrap: WrapContent;
  revealAll?: boolean;
  className?: string;
}) {
  // slide 0 is the cover, last slide is the ending
  const total = wrap.cards.length + 2;
  const [i, setI] = useState(0);
  const [round, setRound] = useState(0);
  const next = useCallback(() => setI((v) => Math.min(total - 1, v + 1)), [total]);
  const prev = useCallback(() => setI((v) => Math.max(0, v - 1)), []);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const card = i > 0 && i <= wrap.cards.length ? wrap.cards[i - 1] : undefined;

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label="Wrap player. Use left and right arrow keys to move between cards."
      className={cn(
        "dots-dark relative flex flex-col overflow-hidden rounded-[1.75rem] bg-stage text-stage-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        className,
      )}
      onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touch.current;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        if (start - end > 50) next();
        if (end - start > 50) prev();
      }}
    >
      <div className="flex gap-1 px-5 pt-5">
        {Array.from({ length: total }).map((_, k) => (
          <div key={k} className={cn("h-1 flex-1 rounded-full", k <= i ? "bg-butter" : "bg-stage-foreground/20")} />
        ))}
      </div>

      <div key={`${i}-${round}`} className="flex-1 overflow-y-auto px-6 py-8 animate-in fade-in slide-in-from-right-4 duration-300">
        {i === 0 && (
          <div className="flex h-full flex-col justify-center gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-butter">Chatwrap · {wrap.year}</p>
            <h1 className="text-5xl font-bold leading-[1.02] tracking-[-0.03em]">{wrap.title}</h1>
            <p className="text-lg text-stage-foreground/75">{wrap.participants.join(" & ")}</p>
            <p className="mt-6 font-hand text-2xl text-butter">tap next or swipe to start →</p>
          </div>
        )}
        {card && <WrapCardView card={card} participants={wrap.participants} {...(revealAll ? { revealAll } : {})} />}
        {i === total - 1 && (
          <div className="flex h-full flex-col items-start justify-center gap-4">
            <h2 className="text-5xl font-bold leading-[1.02] tracking-[-0.03em]">That was {wrap.year}.</h2>
            <p className="text-lg text-stage-foreground/75">Same time next year?</p>
            <button
              type="button"
              onClick={() => {
                setI(0);
                setRound((r) => r + 1);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 font-medium text-accent-foreground"
            >
              <RotateCcw className="size-4" /> Replay
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-5 pb-5">
        <button
          type="button"
          onClick={prev}
          disabled={i === 0}
          aria-label="Previous card"
          className="inline-flex size-12 items-center justify-center rounded-full bg-stage-foreground/10 transition-transform hover:scale-105 active:scale-95 disabled:opacity-30"
        >
          <ChevronLeft />
        </button>
        <span className="text-xs text-stage-foreground/60 tabular-nums">
          {i + 1} / {total}
        </span>
        <button
          type="button"
          onClick={next}
          disabled={i === total - 1}
          aria-label={card?.quiz ? "Next card (skip question)" : "Next card"}
          className="inline-flex size-12 items-center justify-center rounded-full bg-butter text-ink transition-transform hover:scale-105 active:scale-95 disabled:opacity-30"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
