import { describe, expect, it } from "vitest";
import { giftCardFields, giftMessage, giftUrl, whatsappLink } from "@/lib/gift-share";
import { buildPublished, newDraft } from "@/lib/curate";

describe("gift sharing", () => {
  it("builds the wrap link and a WhatsApp link with the message encoded", () => {
    const url = giftUrl("https://chatwrap-story.netlify.app", "abc12345");
    expect(url).toBe("https://chatwrap-story.netlify.app/w/abc12345");
    const msg = giftMessage(url, "Maya");
    expect(msg).toBe(`Maya, I made you something. Open it when you have a minute: ${url}`);
    expect(whatsappLink(msg)).toBe(`https://wa.me/?text=${encodeURIComponent(msg)}`);
  });
  it("card only carries published, name-hidden gift fields", () => {
    const d = newDraft({
      title: "Us 2026", year: 2026, participants: ["Maya", "Dev"],
      recipientName: "Maya", senderName: "Dev", senderNote: "love, Dev",
      cards: [{ id: "c1", section: "remember", title: "t", caption: "c", quotes: [{ id: "q", author: "Maya", date: "2026-01-01", text: "secret" }] }],
    });
    d.aliases = { Maya: "You", Dev: "Me" };
    const f = giftCardFields(buildPublished(d), "https://x/w/abc12345");
    expect(f).toEqual({ title: "Us 2026", url: "https://x/w/abc12345", to: "You", from: "Me", note: "love, Me" });
    expect(JSON.stringify(f)).not.toContain("secret");
  });
});
