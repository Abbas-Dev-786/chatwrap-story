export interface SavedWrap {
  slug: string;
  token: string;
  title: string;
  createdAt: string;
}
const KEY = "chatwrap:my-wraps";

export function loadMyWraps(): SavedWrap[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as SavedWrap[];
  } catch {
    return [];
  }
}
export function saveMyWrap(w: SavedWrap) {
  const all = loadMyWraps().filter((x) => x.slug !== w.slug);
  localStorage.setItem(KEY, JSON.stringify([w, ...all]));
}
