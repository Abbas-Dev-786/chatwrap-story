export interface SavedWrap {
  slug: string;
  token: string;
  title: string;
  createdAt: string;
}
const KEY = "chatwrap:my-wraps";

export function loadMyWraps(): SavedWrap[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedWrap =>
        item !== null &&
        typeof item === "object" &&
        typeof item.slug === "string" &&
        /^[A-Za-z0-9_-]{8,40}$/.test(item.slug) &&
        typeof item.token === "string" &&
        item.token.length >= 16 &&
        typeof item.title === "string" &&
        typeof item.createdAt === "string",
    );
  } catch {
    return [];
  }
}
export function saveMyWrap(w: SavedWrap): boolean {
  try {
    const all = loadMyWraps().filter((x) => x.slug !== w.slug);
    localStorage.setItem(KEY, JSON.stringify([w, ...all]));
    return true;
  } catch {
    return false;
  }
}
