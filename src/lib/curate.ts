import type { Card, WrapContent } from "./wrap-types";

export interface Draft {
  content: WrapContent;
  removedCards: string[];
  removedQuotes: string[];
  aliases: Record<string, string>;
  edits: Record<string, { title?: string; caption?: string }>;
  /** Leave the "talking since" note out of the published wrap */
  hideSince?: boolean;
}

export function newDraft(content: WrapContent): Draft {
  return { content, removedCards: [], removedQuotes: [], aliases: {}, edits: {} };
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replace every mention of a hidden name (full name and first name) with its alias. */
export function applyAliases(text: string, aliases: Record<string, string>): string {
  const entries = Object.entries(aliases);
  // longest names first so "Ana Maria" is replaced before "Ana"
  const variants: [string, string][] = [];
  for (const [index, [name, rawAlias]] of entries.entries()) {
    if (!name) continue;
    const alias = rawAlias.trim() || `Person ${index + 1}`;
    variants.push([name, alias]);
    const first = name.split(/\s+/)[0];
    if (first && first !== name && first.length > 1) variants.push([first, alias]);
  }
  variants.sort((a, b) => b[0].length - a[0].length);
  if (variants.length === 0) return text;
  const replacements = new Map(variants.map(([name, alias]) => [name.toLocaleLowerCase(), alias]));
  const pattern = variants.map(([name]) => escapeRe(name)).join("|");
  return text.replace(
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "giu"),
    (name) => replacements.get(name.toLocaleLowerCase()) ?? name,
  );
}

/** Why a card will not be published, or null if it will. */
export function cardDropReason(card: Card, d: Draft): string | null {
  if (d.removedCards.includes(card.id)) return "Removed";
  const quotes = card.quotes.filter((q) => !d.removedQuotes.includes(q.id));
  if (card.quiz && d.removedQuotes.includes(card.quiz.revealQuoteId))
    return "Its quote was removed";
  if (!card.stat && !card.series && quotes.length === 0) return "All its quotes were removed";
  return null;
}

/** Build exactly what recipients will see. Evidence and removed material never leave this function. */
export function buildPublished(d: Draft): WrapContent {
  const a = (t: string) => applyAliases(t, d.aliases);
  const removed = new Set(d.removedQuotes);
  // also drop any card whose quote text matches a removed quote (a paraphrase reveal)
  const removedTexts = new Set(
    d.content.cards
      .flatMap((c) => c.quotes)
      .filter((q) => removed.has(q.id))
      .map((q) => q.text.trim().toLowerCase()),
  );
  const cards: Card[] = [];
  for (const c of d.content.cards) {
    if (cardDropReason(c, d)) continue;
    const edit = d.edits[c.id] ?? {};
    const quotes = c.quotes
      .filter((q) => !removed.has(q.id))
      .map((q) => ({ ...q, author: a(q.author), text: a(q.text) }));
    const out: Card = {
      id: c.id,
      section: c.section,
      title: a(edit.title ?? c.title),
      caption: a(edit.caption ?? c.caption),
      quotes,
    };
    if (c.phrase) out.phrase = a(c.phrase);
    if (c.phraseCount !== undefined) out.phraseCount = c.phraseCount;
    if (c.series) out.series = c.series.map((s) => (s.mood ? { ...s, mood: a(s.mood) } : { ...s }));
    if (c.stat) {
      const { sinceYear, ...stat } = c.stat;
      out.stat = {
        ...stat,
        ...(sinceYear !== undefined && !d.hideSince ? { sinceYear } : {}),
        perPerson: c.stat.perPerson.map((p) => ({ ...p, name: a(p.name) })),
      };
    }
    if (c.quiz) {
      if (removedTexts.has(c.quiz.question.replace(/^“|”$/g, "").trim().toLowerCase())) continue;
      out.quiz = {
        ...c.quiz,
        question: a(edit.title && c.section === "quiz" ? c.quiz.question : c.quiz.question),
        choices: c.quiz.choices.map(a),
      };
    }
    cards.push(out);
  }
  const out: WrapContent = {
    title: a(d.content.title),
    year: d.content.year,
    participants: d.content.participants.map(a),
    cards,
  };
  if (d.content.period) {
    const { label, ...range } = d.content.period;
    const cleaned = label?.trim();
    out.period = cleaned ? { ...range, label: a(cleaned) } : range;
  }
  if (d.content.relationship) out.relationship = d.content.relationship;
  for (const key of ["recipientName", "senderName", "senderNote", "letter"] as const) {
    const v = d.content[key]?.trim();
    if (v) out[key] = a(v);
  }
  return out;
}
