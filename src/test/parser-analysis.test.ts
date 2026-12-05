import { describe, expect, it } from "vitest";
import { parseWhatsApp, detectDateOrder } from "@/lib/parse-whatsapp";
import { analyze, coverageFor } from "@/lib/analyze";
import { wrapSchema } from "@/lib/wrap-schema";
import { exampleWrap } from "@/lib/example-wrap";

describe("chat parsing and analysis", () => {
  it("supports Android multiline text, 12-hour time, system notices and omitted media", () => {
    const parsed = parseWhatsApp(
      "13/02/26, 12:05 AM - Maya: first line\nsecond line\n13/02/26, 12:06 AM - Maya changed the subject\n13/02/26, 12:07 PM - Dev: <Media omitted>",
      "dmy",
    );
    expect(parsed.messages).toHaveLength(2);
    expect(parsed.messages[0]?.text).toBe("first line\nsecond line");
    expect(parsed.messages[0]?.date.getHours()).toBe(0);
    expect(parsed.messages[1]?.date.getHours()).toBe(12);
    expect(parsed.messages[1]?.isMedia).toBe(true);
    expect(parsed.systemCount).toBe(1);
  });
  it("identifies month-first dates and rejects invalid time", () => {
    expect(detectDateOrder("[02/13/2026, 10:00] Maya: hi")).toBe("mdy");
    expect(parseWhatsApp("[13/02/2026, 25:90] Maya: hi", "dmy").messages).toHaveLength(0);
  });
  it("orders messages chronologically and computes concrete counts and date coverage", () => {
    const parsed = parseWhatsApp(
      "[14/02/2026, 10:00] Dev: hi\n[13/02/2026, 10:00] Maya: hi\n[13/02/2026, 11:00] Dev: hello",
      "dmy",
    );
    const wrap = analyze(parsed.messages, 2026);
    const stats = wrap.cards[0]?.stat;
    expect(stats?.totalMessages).toBe(3);
    expect(stats?.activeDays).toBe(2);
    expect(stats?.busiestDate).toBe("2026-02-13");
    expect(stats?.busiestCount).toBe(2);
    expect(stats?.perPerson).toEqual([
      { name: "Dev", count: 2 },
      { name: "Maya", count: 1 },
    ]);
    expect(new Date(coverageFor(parsed.messages, 2026).firstDate ?? "").getDate()).toBe(13);
  });
  it("keeps generated and example wraps valid", () => {
    expect(wrapSchema.safeParse(exampleWrap()).success).toBe(true);
  });
  it("rejects missing stats and invalid quiz answer references", () => {
    const wrap = exampleWrap();
    const quiz = wrap.cards.find((card) => card.quiz);
    if (!quiz?.quiz) throw new Error("Example must include a quiz");
    expect(
      wrapSchema.safeParse({
        ...wrap,
        cards: [{ ...quiz, quiz: { ...quiz.quiz, answerIndex: 3, choices: ["One", "Two"] } }],
      }).success,
    ).toBe(false);
    expect(
      wrapSchema.safeParse({
        ...wrap,
        cards: [{ id: "s1", section: "stats", title: "Stats", caption: "", quotes: [] }],
      }).success,
    ).toBe(false);
  });
});
