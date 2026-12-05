import type { WrapContent } from "./wrap-types";

export interface StoredWrap {
  slug: string;
  manageTokenHash: string;
  content: WrapContent;
  disabled: boolean;
  createdAt: string;
}

export interface WrapStore {
  create(record: StoredWrap): Promise<boolean>;
  read(slug: string): Promise<StoredWrap | null>;
  setDisabled(slug: string, tokenHash: string, disabled: boolean): Promise<boolean>;
}

export type StorageBackend = "cloud" | "netlify-blobs";

export function selectStorageBackend(config: {
  backend?: string;
  siteId?: string;
  blobsContext?: boolean;
}): StorageBackend {
  if (config.backend && config.backend !== "cloud" && config.backend !== "netlify-blobs") {
    throw new Error("Unknown CHATWRAP_STORAGE setting.");
  }
  if (config.backend === "cloud" || config.backend === "netlify-blobs") return config.backend;
  return config.siteId || config.blobsContext ? "netlify-blobs" : "cloud";
}

export function hashesMatch(a: string, b: string): boolean {
  if (a.length !== 64 || b.length !== 64) return false;
  let difference = 0;
  for (let i = 0; i < 64; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
