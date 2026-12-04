import { describe, expect, it } from "vitest";
import { buildPublished, newDraft } from "@/lib/curate";
import type { WrapContent } from "@/lib/wrap-types";

const content: WrapContent = {
  title: "Our 2026",
  year: 2026,
  participants: ["Maya Rao", "Dev"],
  cards: [
    {
      id: "r1",
      section: "remember",
      title: "Goa plan",
      caption: "Maya made it happen",
      quotes: [{ id: "q1", author: "Maya Rao", date: "2026-02-01T00:00:00Z", text: "we should go to Goa" }],
      evidence: [{ id: "e1", author: "Dev", date: "2026-02-01T00:00:00Z", text: "secret context" }],
    },
    {
      id: "z1",
      section: "quiz",
      title: "Who said it?",
      caption: "",
      quotes: [{ id: "q1", author: "Maya Rao", date: "2026-02-01T00:00:00Z", text: "we should go to Goa" }],
      quiz: { question: "“we should go to Goa”", choices: ["Maya Rao", "Dev"], answerIndex: 0, revealQuoteId: "q1" },
    },
  ],
};

describe("buildPublished", () => {
  it("removing a quote also removes the quiz that reveals it", () => {
    const d = { ...newDraft(content), removedQuotes: ["q1"] };
    const out = buildPublished(d);
    expect(JSON.stringify(out)).not.toContain("Goa");
    expect(out.cards).toHaveLength(0);
  });

  it("hidden names are replaced everywhere, including first-name mentions", () => {
    const d = { ...newDraft(content), aliases: { "Maya Rao": "Partner" } };
    const s = JSON.stringify(buildPublished(d));
    expect(s).not.toContain("Maya");
    expect(s).toContain("Partner");
  });

  it("never publishes supporting evidence", () => {
    expect(JSON.stringify(buildPublished(newDraft(content)))).not.toContain("secret context");
  });
});
