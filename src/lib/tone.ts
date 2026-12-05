import type { Card, WrapContent } from "./wrap-types";

/** Who the wrap is for, from the creator's side. Drives wording only, never facts. */
export type Relationship = "partner" | "family-parent" | "family-child" | "friend" | "group";

export const RELATIONSHIPS: { key: Relationship; label: string }[] = [
  { key: "partner", label: "Partner" },
  { key: "family-parent", label: "My kid" },
  { key: "family-child", label: "My parent" },
  { key: "friend", label: "A friend" },
  { key: "group", label: "Friend group" },
];

export const isFamily = (r: Relationship | undefined) => r === "family-parent" || r === "family-child";

/** Card kinds whose default wording follows the relationship. */
export type ToneKind =
  | "remember-done"
  | "remember-idea"
  | "dict"
  | "punchline"
  | "nightowl"
  | "storyteller"
  | "beforeafter"
  | "care";

interface Lines {
  cover: string;
  stats2: string;
  statsN: string;
  end: string;
  kinds: Record<ToneKind, { title?: string; caption: string }>;
}

const FRIEND: Lines = {
  cover: "someone made you\na little something.",
  stats2: "ok so. you two\ntalked a lot.",
  statsN: "ok so. you lot\ntalked a lot.",
  end: "same time next year?",
  kinds: {
    "remember-done": { caption: "and then it actually happened." },
    "remember-idea": { caption: "One of the plans you floated {scope}." },
    dict: { caption: "kept turning up, again and again." },
    punchline: { title: "Best Punchline", caption: "Awarded to {name}." },
    nightowl: { title: "Night Owl", caption: "{name} sent {count} messages between midnight and 4am." },
    storyteller: { title: "The Storyteller", caption: "The longest message, from {name}." },
    beforeafter: { caption: "a nudge before, a check-in after." },
    care: { caption: "Said {count} times {scope}." },
  },
};

const TONES: Record<Relationship, Lines> = {
  friend: FRIEND,
  group: {
    ...FRIEND,
    cover: "the group chat\nmade you something.",
    end: "same chaos next year?",
    kinds: {
      ...FRIEND.kinds,
      punchline: { title: "Funniest In The Group", caption: "The room lost it. Awarded to {name}." },
      beforeafter: { caption: "someone always checks back in." },
    },
  },
  partner: {
    cover: "for you.\nfrom me.",
    stats2: "ok so. we never\nshut up.",
    statsN: "ok so. we never\nshut up.",
    end: "same time next year? x",
    kinds: {
      "remember-done": { caption: "we said it, then we did it." },
      "remember-idea": { caption: "one of our plans {scope}." },
      dict: { caption: "our word. nobody else gets it." },
      punchline: { title: "Made Me Laugh The Most", caption: "Awarded to {name}." },
      nightowl: { title: "Up Too Late Together", caption: "{name} sent {count} messages after midnight." },
      storyteller: { title: "The Long Message", caption: "The longest one, from {name}." },
      beforeafter: { caption: "the little ways you looked after me." },
      care: { caption: "Said {count} times {scope}. I noticed." },
    },
  },
  "family-parent": {
    cover: "made by your\nbiggest fan.",
    stats2: "we kept in\ntouch. a lot.",
    statsN: "the family chat,\nby the numbers.",
    end: "proud of you. always.",
    kinds: {
      "remember-done": { caption: "we planned it, then we did it." },
      "remember-idea": { caption: "one of the plans we talked about {scope}." },
      dict: { caption: "a family word now." },
      punchline: { title: "Made The Family Laugh", caption: "Awarded to {name}." },
      nightowl: { title: "Should've Been Asleep", caption: "{name} sent {count} messages after midnight." },
      storyteller: { title: "The Long Update", caption: "The longest message, from {name}." },
      beforeafter: { caption: "always checking in." },
      care: { caption: "Said {count} times {scope}." },
    },
  },
  "family-child": {
    cover: "for the one who\nraised me.",
    stats2: "we kept in\ntouch. a lot.",
    statsN: "the family chat,\nby the numbers.",
    end: "thank you. call me.",
    kinds: {
      "remember-done": { caption: "we planned it, then we did it." },
      "remember-idea": { caption: "one of the plans we talked about {scope}." },
      dict: { caption: "a family word now." },
      punchline: { title: "Made The Family Laugh", caption: "Awarded to {name}." },
      nightowl: { title: "Should've Been Asleep", caption: "{name} sent {count} messages after midnight." },
      storyteller: { title: "The Long Update", caption: "The longest message, from {name}." },
      beforeafter: { caption: "always checking in." },
      care: { caption: "Said {count} times {scope}." },
    },
  },
};

export const toneLines = (r: Relationship | undefined) => TONES[r ?? "friend"];

export const defaultRelationship = (participants: string[]): Relationship =>
  participants.length > 2 ? "group" : "friend";

const fill = (t: string, vars: Record<string, string> = {}) =>
  t.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

/** Rewrite default wording for the relationship; cards without a kind keep theirs. Creator edits live in draft.edits and still win. */
export function applyTone(content: WrapContent, r: Relationship): WrapContent {
  const lines = TONES[r];
  const cards = content.cards.map((c): Card => {
    if (!c.kind) return c;
    const l = lines.kinds[c.kind];
    return { ...c, ...(l.title ? { title: fill(l.title, c.vars) } : {}), caption: fill(l.caption, c.vars) };
  });
  return { ...content, cards, relationship: r };
}

/** Text the AI tasks use to match the creator's voice. */
export const toneHint = (r: Relationship | undefined) =>
  ({
    partner: "The creator is writing for their partner. Warm and personal is fine.",
    "family-parent": "A parent is writing for their child. Warm, proud, never romantic.",
    "family-child": "A child is writing for their parent. Warm, grateful, never romantic.",
    friend: "Friends. Playful and easy.",
    group: "A friend group. Playful, inclusive of everyone.",
  })[r ?? "friend"];
