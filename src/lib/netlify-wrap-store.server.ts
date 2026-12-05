import { getStore } from "@netlify/blobs";
import { z } from "zod";
import { wrapSchema, slugSchema } from "./wrap-schema";
import { hashesMatch, type WrapStore } from "./wrap-store";

const recordSchema = z.object({
  slug: slugSchema,
  manageTokenHash: z.string().regex(/^[a-f0-9]{64}$/),
  content: wrapSchema,
  disabled: z.boolean(),
  createdAt: z.string(),
});

export function createNetlifyWrapStore(): WrapStore {
  // Site-wide, not deploy-specific: redeploys retain links. Strong reads make
  // disabling a link effective immediately, rather than after edge propagation.
  const store = getStore({ name: "chatwrap-wraps", consistency: "strong" });
  return {
    async create(record) {
      const result = await store.setJSON(record.slug, recordSchema.parse(record), {
        onlyIfNew: true,
      });
      return result.modified;
    },
    async read(slug) {
      const value: unknown = await store.get(slug, { type: "json" });
      return value === null ? null : recordSchema.parse(value);
    },
    async setDisabled(slug, tokenHash, disabled) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const current = await store.getWithMetadata(slug, { type: "json" });
        if (!current) return false;
        const record = recordSchema.parse(current.data);
        if (!hashesMatch(record.manageTokenHash, tokenHash)) return false;
        if (!current.etag) throw new Error("The saved wrap could not be updated safely.");
        const result = await store.setJSON(
          slug,
          { ...record, disabled },
          { onlyIfMatch: current.etag },
        );
        if (result.modified) return true;
      }
      throw new Error("The wrap changed while saving. Please try again.");
    },
  };
}
