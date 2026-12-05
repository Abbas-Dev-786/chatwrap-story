// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from "vitest";
import { applyCaptionSuggestions } from "@/lib/caption-suggestions";
import { createWrapWorkflow, hashManageToken } from "@/lib/wrap-workflow.server";
import { suggestCaptions, captionsEnabled } from "@/lib/captions.server";
import type { WrapContent } from "@/lib/wrap-types";

const gateway = vi.hoisted(() => ({ streamResponse: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({
  streamResponse: gateway.streamResponse,
  GatewayError: class extends Error {},
}));

const content: WrapContent = {
  title: "Our year",
  year: 2026,
  participants: ["Friend"],
  cards: [
    {
      id: "r1",
      section: "remember",
      title: "The plan",
      caption: "It happened.",
      quotes: [{ id: "q1", author: "Friend", text: "booked the train", date: "2026-01-01" }],
      evidence: [
        { id: "e1", author: "Private name", text: "private evidence", date: "2026-01-01" },
      ],
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("reviewed AI captions", () => {
  it("changes only captions, preserving the approved quote and original wrap", () => {
    const result = applyCaptionSuggestions(content, [
      { cardId: "r1", caption: "Train booked. Plan on." },
    ]);
    expect(result.cards[0]?.caption).toBe("Train booked. Plan on.");
    expect(result.cards[0]?.quotes).toEqual(content.cards[0]?.quotes);
    expect(content.cards[0]?.caption).toBe("It happened.");
    expect(JSON.stringify(result)).not.toContain("private evidence");
  });
  it("rejects unknown or duplicate card edits", () => {
    expect(() =>
      applyCaptionSuggestions(content, [{ cardId: "unknown", caption: "invented" }]),
    ).toThrow();
    expect(() =>
      applyCaptionSuggestions(content, [
        { cardId: "r1", caption: "one" },
        { cardId: "r1", caption: "two" },
      ]),
    ).toThrow();
  });
  it("requires the management secret even for a disabled wrap", async () => {
    const hash = await hashManageToken("real-test-token");
    const workflow = createWrapWorkflow({
      create: async () => true,
      setDisabled: async () => false,
      read: async () => ({
        slug: "test-slug",
        content,
        manageTokenHash: hash,
        disabled: true,
        createdAt: "2026-01-01",
      }),
    });
    await expect(workflow.managedContent("test-slug", "wrong-test-token")).rejects.toThrow(
      "isn't valid",
    );
    expect(await workflow.managedContent("test-slug", "real-test-token")).toEqual(content);
  });
  it("never sends private evidence to the model and requires a completed stream", async () => {
    gateway.streamResponse.mockResolvedValue(
      (async function* () {
        yield {
          type: "response.output_text.delta",
          delta: JSON.stringify({ captions: [{ cardId: "r1", caption: "The train was booked." }] }),
        };
        yield { type: "response.completed" };
      })(),
    );
    const result = await suggestCaptions(content);
    const request = gateway.streamResponse.mock.calls[0]?.[0];
    expect(request?.model).toBe("openai/gpt-6-astra");
    expect(request?.input).toContain("booked the train");
    expect(request?.input).not.toContain("private evidence");
    expect(request?.input).not.toContain("Private name");
    expect(result.captions).toEqual([{ cardId: "r1", caption: "The train was booked." }]);
  });
  it("preserves the original when generation stops or returns invalid data", async () => {
    gateway.streamResponse.mockResolvedValue(
      (async function* () {
        yield { type: "response.output_text.delta", delta: "unfinished" };
      })(),
    );
    await expect(suggestCaptions(content)).rejects.toThrow("original wrap hasn't changed");
    expect(content.cards[0]?.caption).toBe("It happened.");
  });
  it("keeps paid AI off on Netlify until explicitly enabled", () => {
    vi.stubEnv("SITE_ID", "test-site");
    vi.stubEnv("CHATWRAP_AI_ENABLED", "");
    expect(captionsEnabled()).toBe(false);
    vi.stubEnv("CHATWRAP_AI_ENABLED", "true");
    expect(captionsEnabled()).toBe(true);
  });
});
