/** A wrap covers either a whole calendar year or a custom, day-inclusive date range. */
export interface Period {
  /** YYYY-MM-DD, inclusive */
  from: string;
  /** YYYY-MM-DD, inclusive */
  to: string;
  label?: string | undefined;
}
export type PeriodInput = number | Period;

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const yearPeriod = (year: number): Period => ({ from: `${year}-01-01`, to: `${year}-12-31` });

export function toPeriod(p: PeriodInput): Period {
  return typeof p === "number" ? yearPeriod(p) : p;
}

export function inPeriod(d: Date, p: PeriodInput): boolean {
  const { from, to } = toPeriod(p);
  const k = dayKey(d);
  return k >= from && k <= to;
}

export function isFullYear(p: PeriodInput): boolean {
  const { from, to } = toPeriod(p);
  return from.slice(0, 4) === to.slice(0, 4) && from.endsWith("-01-01") && to.endsWith("-12-31");
}

export const endYear = (p: PeriodInput) => Number(toPeriod(p).to.slice(0, 4));

/** A creator's period is usable: valid dates, in order, at most ten years. */
export function validPeriod(p: Period): boolean {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(p.from) || !re.test(p.to) || p.from > p.to) return false;
  return Number(p.to.slice(0, 4)) - Number(p.from.slice(0, 4)) <= 10;
}

const fmtDay = (k: string) =>
  new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Short name for the period: the year, the creator's label, or the dates. */
export function periodText(p: PeriodInput): string {
  const period = toPeriod(p);
  if (period.label?.trim()) return period.label.trim();
  if (isFullYear(period)) return period.from.slice(0, 4);
  return period.from === period.to ? fmtDay(period.from) : `${fmtDay(period.from)} – ${fmtDay(period.to)}`;
}

/** "this year" for whole years, otherwise wording that fits any span. */
export const scopePhrase = (p: PeriodInput) => (isFullYear(p) ? "this year" : "in these months");
