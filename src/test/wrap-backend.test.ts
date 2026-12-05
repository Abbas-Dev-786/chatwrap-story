// @vitest-environment node
import { describe, expect, it, vi, beforeEach } from "vitest";
import { createWrapWorkflow, hashManageToken } from "@/lib/wrap-workflow.server";
import {
  hashesMatch,
  selectStorageBackend,
  type StoredWrap,
  type WrapStore,
} from "@/lib/wrap-store";
import type { WrapContent } from "@/lib/wrap-types";

const content: WrapContent = {
  title: "Our 2026",
  year: 2026,
  participants: ["Maya", "Dev"],
  cards: [
    {
      id: "r1",
      section: "remember",
      title: "The plan",
      caption: "It happened.",
      quotes: [{ id: "q1", author: "Maya", date: "2026-02-01", text: "let's go" }],
      evidence: [{ id: "e1", author: "Dev", date: "2026-02-01", text: "private context" }],
    },
  ],
};

// Durable-store substitute only in tests; production never persists to memory.
function fixture() {
  const records = new Map<string, StoredWrap>();
  const store: WrapStore = {
    async create(record) {
      if (records.has(record.slug)) return false;
      records.set(record.slug, record);
      return true;
    },
    async read(slug) {
      return records.get(slug) ?? null;
    },
    async setDisabled(slug, hash, disabled) {
      const row = records.get(slug);
      if (!row || !hashesMatch(row.manageTokenHash, hash)) return false;
      records.set(slug, { ...row, disabled });
      return true;
    },
  };
  return { records, store, workflow: createWrapWorkflow(store) };
}

describe("Netlify backend selection", () => {
  it("uses native Netlify storage on a deployed Netlify site without a Cloud private key", () => {
    expect(selectStorageBackend({ siteId: "test-site" })).toBe("netlify-blobs");
  });
  it("preserves Lovable Cloud storage in the Lovable preview", () => {
    expect(selectStorageBackend({})).toBe("cloud");
  });
  it("fails closed on a mistyped storage setting", () => {
    expect(() => selectStorageBackend({ backend: "netlifly" })).toThrow();
  });
});

describe("wrap publishing and management", () => {
  it("stores only approved content without supporting evidence or a plaintext token", async () => {
    const { records, workflow } = fixture();
    const result = await workflow.publish(content);
    const row = records.get(result.slug);
    expect(row?.manageTokenHash).toBe(await hashManageToken(result.manageToken));
    expect(JSON.stringify(row)).not.toContain(result.manageToken);
    expect(JSON.stringify(row)).not.toContain("private context");
    expect(row?.content.cards[0]?.quotes[0]?.text).toBe("let's go");
  });
  it("returns only approved content to recipients", async () => {
    const { workflow } = fixture();
    const { slug } = await workflow.publish(content);
    const viewed = await workflow.view(slug);
    expect(viewed?.title).toBe("Our 2026");
    expect(viewed).not.toHaveProperty("manageTokenHash");
    expect(viewed).not.toHaveProperty("createdAt");
  });
  it("allows management only with the matching secret link", async () => {
    const { workflow } = fixture();
    const { slug, manageToken } = await workflow.publish(content);
    expect(await workflow.manage(slug, "wrong-token-for-test")).toEqual({ found: false });
    expect(await workflow.manage(slug, manageToken)).toMatchObject({
      found: true,
      title: "Our 2026",
      disabled: false,
    });
    await expect(workflow.setDisabled(slug, "wrong-token-for-test", true)).rejects.toThrow(
      "isn't valid",
    );
    expect(await workflow.view(slug)).not.toBeNull();
  });
  it("turns off recipient access while retaining secret-link management and allows re-enabling", async () => {
    const { workflow } = fixture();
    const { slug, manageToken } = await workflow.publish(content);
    await workflow.setDisabled(slug, manageToken, true);
    expect(await workflow.view(slug)).toBeNull();
    expect(await workflow.manage(slug, manageToken)).toMatchObject({ found: true, disabled: true });
    await workflow.setDisabled(slug, manageToken, false);
    expect((await workflow.view(slug))?.title).toBe("Our 2026");
  });
  it("does not turn backend failures into missing wraps", async () => {
    const { store } = fixture();
    store.read = async () => {
      throw new Error("Storage unavailable");
    };
    await expect(createWrapWorkflow(store).view("test-slug")).rejects.toThrow(
      "Storage unavailable",
    );
  });
  it("never overwrites a wrap if the random share slug collides", async () => {
    const { store } = fixture();
    store.create = vi.fn().mockResolvedValue(false);
    await expect(createWrapWorkflow(store).publish(content)).rejects.toThrow("couldn't publish");
    expect(store.create).toHaveBeenCalledTimes(3);
  });
  it("returns the same private link on a retried publication without creating another wrap", async () => {
    const { workflow, records } = fixture();
    const attempt = { slug: "testretry12345678", manageToken: "test-management-secret-for-retry1" };
    const first = await workflow.publish(content, attempt);
    expect(await workflow.publish(content, attempt)).toEqual(first);
    expect(records.size).toBe(1);
    await expect(workflow.publish({ ...content, title: "Changed" }, attempt)).rejects.toThrow(
      "conflicts",
    );
    expect(records.get(first.slug)?.content.title).toBe("Our 2026");
  });
});

const blobs = vi.hoisted(() => ({ get: vi.fn(), getWithMetadata: vi.fn(), setJSON: vi.fn() }));
vi.mock("@netlify/blobs", () => ({ getStore: vi.fn(() => blobs) }));
import { getStore } from "@netlify/blobs";
import { createNetlifyWrapStore } from "@/lib/netlify-wrap-store.server";

describe("Netlify native storage", () => {
  beforeEach(() => vi.clearAllMocks());
  it("uses site-wide, strongly consistent storage and never overwrites existing links on creation", async () => {
    const store = createNetlifyWrapStore();
    const record: StoredWrap = {
      slug: "test-slug",
      manageTokenHash: "a".repeat(64),
      content,
      disabled: false,
      createdAt: "2026-12-05T00:00:00Z",
    };
    blobs.setJSON.mockResolvedValue({ modified: true });
    expect(await store.create(record)).toBe(true);
    expect(getStore).toHaveBeenCalledWith({ name: "chatwrap-wraps", consistency: "strong" });
    expect(blobs.setJSON).toHaveBeenCalledWith("test-slug", expect.any(Object), {
      onlyIfNew: true,
    });
  });
  it("verifies the token before a conditional state update", async () => {
    const store = createNetlifyWrapStore();
    blobs.getWithMetadata.mockResolvedValue({
      data: {
        slug: "test-slug",
        manageTokenHash: "a".repeat(64),
        content,
        disabled: false,
        createdAt: "2026-12-05T00:00:00Z",
      },
      etag: "revision-1",
    });
    expect(await store.setDisabled("test-slug", "b".repeat(64), true)).toBe(false);
    expect(blobs.setJSON).not.toHaveBeenCalled();
    blobs.setJSON.mockResolvedValue({ modified: true });
    expect(await store.setDisabled("test-slug", "a".repeat(64), true)).toBe(true);
    expect(blobs.setJSON).toHaveBeenCalledWith(
      "test-slug",
      expect.objectContaining({ disabled: true }),
      { onlyIfMatch: "revision-1" },
    );
  });
});
