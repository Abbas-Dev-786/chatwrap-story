import { z } from "zod";
import type { ParsedMessage } from "./parse-whatsapp";
import type { Card } from "./wrap-types";
import { inPeriod, type PeriodInput } from "./period";

export const LOCAL_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
export const MAX_LOCAL_WINDOWS = 8;
const WINDOW_CHAR_LIMIT = 2200;

export interface LocalWindow {
  messages: { id: string; author: string; date: string; text: string }[];
}
export interface LocalProgress {
  phase: "loading" | "analyzing";
  progress: number;
  completed: number;
  total: number;
}
export type LocalWorkerReply =
  | { type: "progress"; value: LocalProgress }
  | { type: "result"; outputs: string[] }
  | { type: "error" };

/** Bounded, chronological conversations sampled across the year, not isolated keywords. */
export function selectLocalWindows(all: ParsedMessage[], period: PeriodInput): LocalWindow[] {
  const messages = all.filter((m) => inPeriod(m.date, period) && !m.isMedia && m.text.trim())
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const windows: LocalWindow[] = [];
  let current: LocalWindow = { messages: [] };
  let previous = 0;
  for (const m of messages) {
    const item = { id: m.id, author: m.author, date: m.date.toISOString(), text: m.text.slice(0, 800) };
    if (current.messages.length && (m.date.getTime() - previous > 90 * 60_000 ||
      JSON.stringify([...current.messages, item]).length > WINDOW_CHAR_LIMIT)) {
      windows.push(current);
      current = { messages: [] };
    }
    // Exports with excessively long names/IDs cannot overflow the model context.
    if (JSON.stringify([item]).length <= WINDOW_CHAR_LIMIT) current.messages.push(item);
    previous = m.date.getTime();
  }
  if (current.messages.length) windows.push(current);
  if (windows.length <= MAX_LOCAL_WINDOWS) return windows;
  // One multi-person, substantial window from each chronological slice.
  return Array.from({ length: MAX_LOCAL_WINDOWS }, (_, index) => {
    const start = Math.floor(index * windows.length / MAX_LOCAL_WINDOWS);
    const end = Math.floor((index + 1) * windows.length / MAX_LOCAL_WINDOWS);
    return windows.slice(start, end).sort((a, b) => score(b) - score(a))[0];
  }).filter((window): window is LocalWindow => Boolean(window));
}

function score(window: LocalWindow): number {
  return new Set(window.messages.map((m) => m.author)).size * 100 +
    window.messages.reduce((sum, m) => sum + Math.min(m.text.length, 160), 0);
}

const insightSchema = z.object({
  section: z.enum(["remember", "dictionary", "awards", "little"]),
  title: z.string().trim().min(1).max(200),
  caption: z.string().trim().min(1).max(600),
  messageIds: z.array(z.string()).min(1).max(3),
  phrase: z.string().trim().min(1).max(80).optional(),
});

export const LOCAL_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    insights: {
      type: "array", maxItems: 1,
      items: {
        type: "object",
        properties: {
          section: { type: "string", enum: ["remember", "dictionary", "awards", "little"] },
          title: { type: "string" }, caption: { type: "string" },
          messageIds: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 },
          phrase: { type: "string" },
        },
        required: ["section", "title", "caption", "messageIds"], additionalProperties: false,
      },
    },
  },
  required: ["insights"], additionalProperties: false,
};

/** The model may reference messages, but never supplies quote text, authors, counts or answers. */
export function validatedLocalCards(outputs: string[], windows: LocalWindow[], all: ParsedMessage[], period: PeriodInput): Card[] {
  const originals = new Map(all.filter((m) => inPeriod(m.date, period) && !m.isMedia).map((m) => [m.id, m]));
  const cards: Card[] = [];
  const seen = new Set<string>();
  outputs.slice(0, windows.length).forEach((output, index) => {
    let data: unknown;
    try { data = JSON.parse(output); } catch { return; }
    const envelope = z.object({ insights: z.array(z.unknown()).max(1) }).safeParse(data);
    if (!envelope.success) return;
    const allowed = new Set(windows[index]?.messages.map((m) => m.id));
    for (const candidate of envelope.data.insights) {
      const result = insightSchema.safeParse(candidate);
      if (!result.success) continue;
      const insight = result.data;
      const ids = [...new Set(insight.messageIds)];
      if (ids.some((id) => !allowed.has(id) || !originals.has(id))) continue;
      const sources = ids.map((id) => originals.get(id)).filter((m): m is ParsedMessage => Boolean(m));
      if (sources.some((m) => m.text.length > 2000 || m.author.length > 80 || m.id.length > 40)) continue;
      const key = `${insight.section}:${ids.slice().sort().join(",")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const card: Card = {
        id: `local-${index}-${cards.length}`, section: insight.section,
        title: insight.title, caption: insight.caption,
        quotes: sources.map((m) => ({ id: m.id, author: m.author, date: m.date.toISOString(), text: m.text.trim() })),
      };
      if (insight.section === "dictionary") {
        const phrase = insight.phrase;
        if (!phrase || !sources.some((m) => m.text.toLocaleLowerCase().includes(phrase.toLocaleLowerCase()))) continue;
        card.phrase = phrase;
        card.phraseCount = [...originals.values()].filter((m) => m.text.toLocaleLowerCase().includes(phrase.toLocaleLowerCase())).length;
      }
      cards.push(card);
    }
  });
  return cards;
}