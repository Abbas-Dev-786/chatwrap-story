import { wrapSchema } from "./wrap-schema";
import { hashesMatch, type WrapStore } from "./wrap-store";
import type { WrapContent } from "./wrap-types";
import type { PublicationAttempt } from "./publication-attempt";

function randomToken(bytes: number) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...data))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function hashManageToken(token: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createWrapWorkflow(store: WrapStore) {
  return {
    async publish(input: WrapContent, retryAttempt?: PublicationAttempt) {
      // Parse again at the persistence boundary: evidence/unknown fields are
      // stripped even if a caller bypasses the browser's approved-content builder.
      const content = wrapSchema.parse(input);
      const manageToken = retryAttempt?.manageToken ?? randomToken(24);
      const manageTokenHash = await hashManageToken(manageToken);
      for (let attempt = 0; attempt < 3; attempt++) {
        const slug = retryAttempt?.slug ?? randomToken(12);
        if (
          await store.create({
            slug,
            content,
            manageTokenHash,
            disabled: false,
            createdAt: new Date().toISOString(),
          })
        ) {
          return { slug, manageToken };
        }
        if (retryAttempt) {
          const existing = await store.read(slug);
          if (
            existing &&
            hashesMatch(existing.manageTokenHash, manageTokenHash) &&
            JSON.stringify(existing.content) === JSON.stringify(content)
          )
            return { slug, manageToken };
          throw new Error("This publication attempt conflicts with a saved wrap.");
        }
      }
      throw new Error("We couldn't publish your wrap. Please try again.");
    },
    async view(slug: string) {
      const record = await store.read(slug);
      return record && !record.disabled ? record.content : null;
    },
    async manage(slug: string, token: string) {
      const record = await store.read(slug);
      if (!record || !hashesMatch(record.manageTokenHash, await hashManageToken(token)))
        return { found: false as const };
      return {
        found: true as const,
        title: record.content.title,
        disabled: record.disabled,
        createdAt: record.createdAt,
      };
    },
    async managedContent(slug: string, token: string) {
      const record = await store.read(slug);
      if (!record || !hashesMatch(record.manageTokenHash, await hashManageToken(token))) {
        throw new Error("That management link isn't valid.");
      }
      return record.content;
    },
    async setDisabled(slug: string, token: string, disabled: boolean) {
      if (!(await store.setDisabled(slug, await hashManageToken(token), disabled))) {
        throw new Error("That management link isn't valid.");
      }
      return { disabled };
    },
  };
}
