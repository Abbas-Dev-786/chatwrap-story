import { describe, expect, it } from "vitest";
import { analyze, monthSeries } from "@/lib/analyze";
import { buildPublished, newDraft } from "@/lib/curate";
import { applyTone, toneLines, type Relationship } from "@/lib/tone";
import { validatedLetter, validatedLocalCards, validatedMoods, type LocalWindow } from "@/lib/local-analysis";
import { wrapSchema } from "@/lib/wrap-schema";
import type { ParsedMessage } from "@/lib/parse-whatsapp";
import type { WrapContent } from "@/lib/wrap-types";

let n = 0;
const msg = (iso: string, author: string, text: string): ParsedMessage =>
  ({ id: `m${++n}`, author, date: new Date(iso), text, isMedia: false }) as ParsedMessage;

const base = (): WrapContent => ({
  title: "Maya & Dev 2026",
  year: 2026,
  participants: ["Maya", "Dev"],
  cards: [
    { id: "a1", section: "awards", title: "Night Owl", caption: "x", quotes: [{ id: "q1", author: "Dev", date: "2026-01-01", text: "up" }], kind: "nightowl", vars: { name: "Dev", count: "9" } },
  ],
});

const ROMANTIC = /lovebird|babe|darling|romance|date night|😘|❤️‍🔥|\bx\b|together\b/i;

describe("relationship tone", () => {
  it("each relationship picks its own wording", () => {
    const rels: Relationship[] = ["partner", "family-parent", "family-child", "friend", "group"];
    const titles = rels.map((r) => applyTone(base(), r).cards[0]?.title);
    expect(new Set(titles).size).toBeGreaterThan(2);
    expect(applyTone(base(), "partner").cards[0]?.caption).toBe("Dev sent 9 messages after midnight.");
  });
  it("family wraps contain no partner wording", () => {
    for (const r of ["family-parent", "family-child"] as const) {
      const lines = toneLines(r);
      const text = [lines.cover, lines.stats2, lines.statsN, lines.end, ...Object.values(lines.kinds).flatMap((k) => [k.title ?? "", k.caption])].join(" ");
      expect(text).not.toMatch(ROMANTIC);
    }
  });
  it("creator edits survive a relationship change", () => {
    const d = newDraft(applyTone(base(), "friend"));
    d.edits = { a1: { caption: "my words" } };
    d.content = applyTone(d.content, "partner");
    expect(buildPublished(d).cards[0]?.caption).toBe("my words");
    expect(buildPublished(d).relationship).toBe("partner");
  });
  it("draft-only tone fields are not published", () => {
    const out = buildPublished(newDraft(base()));
    expect(out.cards[0]).not.toHaveProperty("kind");
    expect(out.cards[0]).not.toHaveProperty("vars");
  });
  it("letter goes through name hiding", () => {
    const d = newDraft({ ...base(), letter: "Dev, thanks for the late nights." });
    d.aliases = { Dev: "You" };
    expect(buildPublished(d).letter).toBe("You, thanks for the late nights.");
  });
});

describe("months card", () => {
  const chat = [
    msg("2026-01-05T10:00:00", "Maya", "hi"),
    msg("2026-01-06T10:00:00", "Dev", "hey"),
    msg("2026-03-02T10:00:00", "Maya", "yo"),
    ...Array.from({ length: 6 }, (_, i) => msg(`2026-07-0${i + 1}T10:00:00`, i % 2 ? "Dev" : "Maya", "summer")),
  ];
  it("bars equal the real counts", () => {
    const s = monthSeries(chat, "2026-01-01", "2026-12-31");
    expect(s).toHaveLength(12);
    expect(s.map((b) => b.count)).toEqual([2, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0]);
    expect(s.find((b) => b.key === "2026-07")?.mood).toBe("chaotic");
  });
  it("short periods use weeks", () => {
    expect(monthSeries(chat, "2026-07-01", "2026-07-31")[0]?.label).toBe("Wk 1");
  });
  it("is published and validates", () => {
    const w = buildPublished(newDraft(analyze(chat, 2026)));
    expect(w.cards.some((c) => c.section === "months")).toBe(true);
    expect(wrapSchema.safeParse(w).success).toBe(true);
  });
  it("mood labels must name real buckets in a few words", () => {
    const months = [{ key: "2026-01", label: "Jan", count: 2 }];
    const m = validatedMoods(JSON.stringify({ moods: [{ key: "2026-01", mood: "Quiet Spell" }, { key: "nope", mood: "x" }, { key: "2026-01", mood: "a b c d e" }] }), months);
    expect([...m.entries()]).toEqual([["2026-01", "quiet spell"]]);
    expect(validatedMoods("not json", months).size).toBe(0);
  });
});

describe("on-device quiz and stories", () => {
  const all = [
    msg("2026-04-01T10:00:00", "Maya", "we should go to goa"),
    msg("2026-04-03T10:00:00", "Dev", "booked the tickets"),
    msg("2026-05-20T10:00:00", "Dev", "I will definitely be on time"),
    msg("2026-06-20T10:00:00", "Maya", "much later"),
  ];
  const ids = all.map((m) => m.id);
  const windows: LocalWindow[] = [{ messages: all.map((m) => ({ id: m.id, author: m.author, date: m.date.toISOString(), text: m.text })) }];
  const run = (insight: object) => validatedLocalCards([JSON.stringify({ insights: [insight] })], windows, all, 2026);

  it("quiz answer is always the cited author", () => {
    const [card] = run({ section: "quiz", title: "t", caption: "c", messageIds: [ids[2]], question: "Who promised to be on time?" });
    expect(card?.quiz?.choices[card.quiz.answerIndex]).toBe("Dev");
    expect(card?.quiz?.revealQuoteId).toBe(ids[2]);
  });
  it("quiz questions that name someone are rejected", () => {
    expect(run({ section: "quiz", title: "t", caption: "c", messageIds: [ids[2]], question: "Did Dev say this one?" })).toHaveLength(0);
  });
  it("stories need 2–3 messages in one stretch, in date order", () => {
    const [card] = run({ section: "remember", title: "Goa", caption: "c", messageIds: [ids[1], ids[0]] });
    expect(card?.quotes.map((q) => q.id)).toEqual([ids[0], ids[1]]);
    expect(run({ section: "remember", title: "x", caption: "c", messageIds: [ids[0], ids[3]] })).toHaveLength(0);
    expect(run({ section: "remember", title: "x", caption: "c", messageIds: [ids[0]] })).toHaveLength(0);
  });
  it("letter drafts are bounded prose", () => {
    expect(validatedLetter(JSON.stringify({ letter: "Thanks for every late night and every plan we made." }))).toMatch(/^Thanks/);
    expect(validatedLetter(JSON.stringify({ letter: "hi" }))).toBeNull();
    expect(validatedLetter("{")).toBeNull();
  });
});
