import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import type { WrapContent } from "@/lib/wrap-types";
import { CardSlide, CoverSlide, EndSlide, THEME, type SlideTheme } from "./StorySlides";
import { UnwrapIntro } from "./UnwrapIntro";
import { cn } from "@/lib/utils";
import { isFullYear, periodText, scopePhrase } from "@/lib/period";

export function WrapPlayer({
  wrap,
  revealAll,
  className,
}: {
  wrap: WrapContent;
  revealAll?: boolean;
  className?: string;
}) {
  // slide 0 is the cover, the last slide is the ending
  const total = wrap.cards.length + 2;
  const span = wrap.period ?? wrap.year;
  const custom = !isFullYear(span);
  const [i, setI] = useState(0);
  const [opened, setOpened] = useState(false);
  const [round, setRound] = useState(0);
  const next = useCallback(() => setI((v) => Math.min(total - 1, v + 1)), [total]);
  const prev = useCallback(() => setI((v) => Math.max(0, v - 1)), []);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const quizIds = useMemo(() => wrap.cards.filter((c) => c.quiz).map((c) => c.id), [wrap.cards]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!opened) return;
      if (e.target instanceof HTMLElement && e.target.closest("button, a, input, textarea, select"))
        return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      }
      if (e.key === "ArrowLeft") prev();
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [next, prev, opened]);

  const card = i > 0 && i <= wrap.cards.length ? wrap.cards[i - 1] : undefined;
  const themeKey: SlideTheme =
    i === 0 ? "cover" : card ? (card.quiz ? "quiz" : card.section) : "end";
  const t = THEME[themeKey];

  // Story-style tap zones: left third goes back, the rest goes forward. Ignore taps on controls.
  const onTap = (e: MouseEvent<HTMLDivElement>) => {
    if (!opened) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea")) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width / 3) prev();
    else next();
  };

  return (
    <div
      ref={root}
      tabIndex={0}
      role="region"
      aria-roledescription="story"
      aria-label={`${wrap.title}. Card ${i + 1} of ${total}. Use the arrow keys or tap to move.`}
      className={cn(
        "grain relative flex select-none flex-col overflow-hidden rounded-[1.75rem] outline-hidden transition-colors duration-500 focus-visible:ring-3 focus-visible:ring-butter",
        t.bg,
        t.fg,
        className,
      )}
      onTouchStart={(e) => {
        if (!opened) return;
        if (e.target instanceof HTMLElement && e.target.closest("button, a, input, textarea")) {
          touch.current = null;
          return;
        }
        const p = e.touches[0];
        touch.current = p ? { x: p.clientX, y: p.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        const p = e.changedTouches[0];
        if (!s || !p) return;
        const dx = p.clientX - s.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(p.clientY - s.y)) {
          e.preventDefault();
          if (dx < 0) next();
          else prev();
        }
      }}
    >
      {!opened && <UnwrapIntro wrap={wrap} onOpen={() => setOpened(true)} />}
      <div className="contents" inert={!opened}>
      {/* progress */}
      <div className="relative z-10 px-4 pt-3">
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: total }).map((_, k) => (
            <div key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25">
              {k < i && <div className="h-full w-full rounded-full bg-current" />}
              {k === i && (
                <div
                  key={`${i}-${round}`}
                  className="bar-fill h-full w-full rounded-full bg-current"
                />
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 truncate text-[13px] font-semibold tracking-tight opacity-90">
          {wrap.participants.join(" & ")} · {periodText(span)}
        </p>
      </div>

      {/* slide */}
      <div
        key={`${i}-${round}`}
        onClick={onTap}
        className="relative flex-1 cursor-pointer overflow-y-auto px-6 pb-4 pt-6 [scrollbar-width:none]"
      >
        {i === 0 && <CoverSlide
            title={wrap.title}
            year={wrap.year}
            people={wrap.participants}
            to={wrap.recipientName}
            from={wrap.senderName}
            note={wrap.senderNote}
            relationship={wrap.relationship}
          />}
        {card && (
          <CardSlide
            card={card}
            people={wrap.participants}
            quizNumber={quizIds.indexOf(card.id) + 1}
            quizTotal={quizIds.length}
            relationship={wrap.relationship}
            scope={custom ? (wrap.period?.label?.trim() ? "in that time" : "in these months") : scopePhrase(span)}
            {...(revealAll ? { revealAll } : {})}
          />
        )}
        {i === total - 1 && (
          <EndSlide
            year={wrap.year}
            custom={custom}
            from={wrap.senderName}
            letter={wrap.letter}
            relationship={wrap.relationship}
            onReplay={() => {
              setI(0);
              setRound((r) => r + 1);
            }}
          />
        )}
      </div>

      {/* controls */}
      <div className="relative z-10 flex items-center justify-between px-5 pb-5 pt-2">
        {card?.quiz ? (
          <button
            type="button"
            onClick={next}
            className="text-base underline underline-offset-4 opacity-80 hover:opacity-100"
          >
            skip
          </button>
        ) : (
          <button
            type="button"
            onClick={prev}
            disabled={i === 0}
            aria-label="Previous card"
            className="text-base underline underline-offset-4 opacity-70 hover:opacity-100 disabled:invisible"
          >
            ← back
          </button>
        )}
        {i < total - 1 &&
          (card?.quiz ? (
            <button
              type="button"
              onClick={next}
              aria-label="Next card"
              className="rounded-full bg-cream px-7 py-3.5 text-lg font-semibold text-flame transition-transform hover:-rotate-2 active:scale-95"
            >
              next →
            </button>
          ) : (
            <button
              type="button"
              onClick={next}
              aria-label="Next card"
              className={cn(
                "font-hand text-[24px] font-bold transition-transform hover:translate-x-1",
                t.hand,
              )}
            >
              {i === 0 ? "tap to unwrap →" : "tap to keep going →"}
            </button>
          ))}
      </div>
      </div>
    </div>
  );
}
