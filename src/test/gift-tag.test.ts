import { describe, expect, it } from "vitest";
import { buildPublished, newDraft } from "@/lib/curate";
import { wrapSchema } from "@/lib/wrap-schema";
import type { WrapContent } from "@/lib/wrap-types";

const base: WrapContent = {
  title: "Maya & Dev 2026",
  year: 2026,
  participants: ["Maya", "Dev"],
  cards: [{ id: "c1", section: "remember", title: "Goa", caption: "x", quotes: [{ id: "q1", author: "Maya", date: "2026-01-01", text: "hi" }] }],
};

describe("gift tag", () => {
  it("older wraps without gift fields still validate", () => {
    expect(wrapSchema.safeParse(base).success).toBe(true);
  });
  it("hidden names are replaced in recipient, sender and note", () => {
    const d = newDraft({ ...base, recipientName: "Maya", senderName: "Dev", senderNote: "Dev says hi Maya" });
    d.aliases = { Maya: "Partner", Dev: "Me" };
    const out = buildPublished(d);
    expect(out.recipientName).toBe("Partner");
    expect(out.senderName).toBe("Me");
    expect(out.senderNote).toBe("Me says hi Partner");
  });
  it("blank gift fields are left out", () => {
    const out = buildPublished(newDraft({ ...base, recipientName: "  ", senderNote: "" }));
    expect(out.recipientName).toBeUndefined();
    expect(out.senderNote).toBeUndefined();
  });
});
