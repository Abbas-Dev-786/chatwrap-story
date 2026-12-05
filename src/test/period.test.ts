import { describe, expect, it } from "vitest";
import { analyze } from "@/lib/analyze";
import { buildPublished, newDraft } from "@/lib/curate";
import { validPeriod } from "@/lib/period";
import { wrapSchema } from "@/lib/wrap-schema";
import type { ParsedMessage } from "@/lib/parse-whatsapp";

let n = 0;
const msg = (iso: string, author: string, text = "hello there friend"): ParsedMessage =>
  ({ id: `m${++n}`, author, date: new Date(iso), text, isMedia: false }) as ParsedMessage;
const chat = [
  msg("2019-05-01T10:00:00", "Maya"),
  msg("2024-03-11T10:00:00", "Dev"),
  msg("2024-03-12T10:00:00", "Maya"),
  msg("2024-12-31T22:00:00", "Dev"),
  msg("2025-01-02T09:00:00", "Maya"),
  msg("2025-03-12T09:00:00", "Dev"),
];
const stats = (w: ReturnType<typeof analyze>) => w.cards.find((c) => c.stat)?.stat;

describe("custom period", () => {
  it("excludes messages outside the range, across a year boundary", () => {
    const w = analyze(chat, { from: "2024-03-12", to: "2025-03-11" });
    expect(stats(w)?.totalMessages).toBe(3);
    expect(w.year).toBe(2025);
    expect(w.period).toEqual({ from: "2024-03-12", to: "2025-03-11" });
  });
  it("a one-day range includes that whole day", () => {
    expect(stats(analyze(chat, { from: "2024-12-31", to: "2024-12-31" }))?.totalMessages).toBe(1);
  });
  it("a whole year keeps the old shape without a period", () => {
    expect(analyze(chat, 2024).period).toBeUndefined();
  });
  it("reversed or over-long ranges are rejected", () => {
    expect(validPeriod({ from: "2025-01-02", to: "2025-01-01" })).toBe(false);
    expect(validPeriod({ from: "2010-01-01", to: "2025-01-01" })).toBe(false);
    expect(validPeriod({ from: "2025-01-01", to: "2025-01-01" })).toBe(true);
  });
});

describe("talking since", () => {
  it("is set when the chat began before the period", () => {
    expect(stats(analyze(chat, 2024))?.sinceYear).toBe(2019);
  });
  it("is absent when the chat began inside the period", () => {
    expect(stats(analyze(chat, { from: "2019-01-01", to: "2025-12-31" }))?.sinceYear).toBeUndefined();
  });
  it("hideSince removes it from the published wrap", () => {
    const d = newDraft(analyze(chat, 2024));
    expect(stats(buildPublished(d))?.sinceYear).toBe(2019);
    d.hideSince = true;
    expect(stats(buildPublished(d))?.sinceYear).toBeUndefined();
  });
  it("published custom wraps validate; a since year after the wrap does not", () => {
    const w = buildPublished(newDraft(analyze(chat, { from: "2024-03-12", to: "2025-03-11", label: "our first year" })));
    expect(wrapSchema.safeParse(w).success).toBe(true);
    const bad = structuredClone(w);
    const s = bad.cards.find((c) => c.stat)?.stat;
    if (s) s.sinceYear = 2030;
    expect(wrapSchema.safeParse(bad).success).toBe(false);
  });
});
