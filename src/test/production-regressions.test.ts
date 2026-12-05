import { describe, expect, it, vi, afterEach } from "vitest";
import { parseWhatsApp } from "@/lib/parse-whatsapp";
import { applyAliases, buildPublished, newDraft } from "@/lib/curate";
import { loadMyWraps, saveMyWrap } from "@/lib/my-wraps";
import type { WrapContent } from "@/lib/wrap-types";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("production regressions", () => {
  it("skips impossible calendar dates instead of silently rolling into another month", () => {
    expect(parseWhatsApp("[31/02/2026, 10:00] Maya: hello", "dmy").messages).toHaveLength(0);
  });
  it("handles the UTF-8 byte-order mark in exported text", () => {
    expect(parseWhatsApp("\ufeff[13/02/2026, 10:00] Maya: hello", "dmy").messages).toHaveLength(1);
  });
  it("blank aliases still hide names", () => {
    expect(applyAliases("Maya said hello", { Maya: "  " })).not.toContain("Maya");
  });
  it("aliases are literal, not replacement patterns, and never get replaced twice", () => {
    expect(applyAliases("Maya and Dev", { Maya: "Dev", Dev: "$&" })).toBe("Dev and $&");
  });
  it("returns no saved links for malformed browser-storage data", () => {
    localStorage.setItem("chatwrap:my-wraps", "{}");
    expect(loadMyWraps()).toEqual([]);
  });
  it("publishing completion survives unavailable browser storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() =>
      saveMyWrap({
        slug: "test-slug",
        token: "test-secret-token",
        title: "Our year",
        createdAt: "2026-12-05",
      }),
    ).not.toThrow();
  });
  it("hides dictionary phrases as well as captions and quotes", () => {
    const wrap: WrapContent = {
      title: "Our 2026",
      year: 2026,
      participants: ["Maya"],
      cards: [
        {
          id: "d1",
          section: "dictionary",
          title: "Maya",
          caption: "Maya",
          phrase: "Maya",
          quotes: [{ id: "q1", author: "Maya", text: "Maya", date: "2026-01-01" }],
        },
      ],
    };
    expect(
      JSON.stringify(buildPublished({ ...newDraft(wrap), aliases: { Maya: "Friend" } })),
    ).not.toContain("Maya");
  });
});
