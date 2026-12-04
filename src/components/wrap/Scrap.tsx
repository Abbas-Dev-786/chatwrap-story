import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "tomato" | "sage" | "butter";
const toneClass: Record<Tone, string> = { tomato: "bg-tomato", sage: "bg-sage", butter: "bg-butter" };

/** A strip of washi tape. Position it with className (absolute). */
export function Tape({ tone = "sage", className, rotate = -6 }: { tone?: Tone; className?: string; rotate?: number }) {
  return <span aria-hidden className={cn("tape", toneClass[tone], className)} style={{ rotate: `${rotate}deg` }} />;
}

/** Inline CSS vars for rotation (--r) and entrance delay (--d). */
export const tilt = (r: number, d = 0): CSSProperties => ({ ["--r" as string]: `${r}deg`, ["--d" as string]: `${d}ms` });

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("group inline-flex items-center gap-2", className)}>
      <span className="grid size-7 -rotate-6 place-items-center rounded-[8px] bg-ink text-sm font-bold text-butter transition-transform duration-300 group-hover:rotate-6">
        c
      </span>
      <span className="text-xl font-bold tracking-tight text-ink">Chatwrap</span>
    </span>
  );
}

export function HandNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-hand leading-none text-tomato", className)}>{children}</p>;
}
