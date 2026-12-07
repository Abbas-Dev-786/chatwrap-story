import { z } from "zod";
import type { ParsedMessage } from "./parse-whatsapp";
import type { Card } from "./wrap-types";
import { inPeriod, type PeriodInput } from "./period";

export const LOCAL_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
export const LOCAL_MODEL_F32 = "Llama-3.2-1B-Instruct-q4f32_1-MLC";
export type LocalModel = typeof LOCAL_MODEL | typeof LOCAL_MODEL_F32;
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
export type LocalWorkerRequest =
  | { task: "analyze"; model: LocalModel; windows: LocalWindow[]; hint?: string | undefined }
  | { task: "letter"; model: LocalModel; facts: string[]; hint: string };

/** Split the selected period into bounded chronological chunks without sampling it down. */
export function selectLocalWindows(all: ParsedMessage[], period: PeriodInput): LocalWindow[] {
  const messages = all.filter((m) => inPeriod(m.date, period) && !m.isMedia && m.text.trim())
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const windows: LocalWindow[] = [];
  let current: LocalWindow = { messages: [] };
  for (const m of messages) {
    for (let offset = 0; offset < m.text.length; offset += 800) {
      const item = { id: m.id, author: m.author, date: m.date.toISOString(), text: m.text.slice(offset, offset + 800) };
      if (current.messages.length && JSON.stringify([...current.messages, item]).length > WINDOW_CHAR_LIMIT) {
        windows.push(current);
        current = { messages: [] };
      }
      // Exports with excessively long names/IDs cannot overflow the model context.
      if (JSON.stringify([item]).length <= WINDOW_CHAR_LIMIT) current.messages.push(item);
    }
  }
  if (current.messages.length) windows.push(current);
  return windows;
}

const insightSchema = z.object({
  section: z.enum(["remember", "dictionary", "awards", "little", "quiz"]),
  title: z.string().trim().min(1).max(200),
  caption: z.string().trim().min(1).max(600),
  messageIds: z.array(z.string()).min(1).max(3),
  phrase: z.string().trim().min(1).max(80).optional(),
  question: z.string().trim().min(8).max(200).optional(),
});

export const LOCAL_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    insights: {
      type: "array", maxItems: 1,
      items: {
        type: "object",
        properties: {
          section: { type: "string", enum: ["remember", "dictionary", "awards", "little", "quiz"] },
          title: { type: "string" }, caption: { type: "string" },
          messageIds: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 3 },
          phrase: { type: "string" },
          question: { type: "string" },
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
  const counts = new Map<string, number>();
  for (const m of originals.values()) counts.set(m.author, (counts.get(m.author) ?? 0) + 1);
  const people = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p);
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
        title: sources[0]!.text.trim().slice(0, 120).trim(), caption: "",
        quotes: sources.map((m) => ({ id: m.id, author: m.author, date: m.date.toISOString(), text: m.text.trim() })),
      };
      if (insight.section === "remember") {
        // A story is a plan, build-up and payoff: 2–3 messages within one two-week stretch, shown in order.
        if (sources.length < 2) continue;
        sources.sort((x, y) => x.date.getTime() - y.date.getTime());
        const first = sources[0];
        const last = sources[sources.length - 1];
        if (!first || !last || last.date.getTime() - first.date.getTime() > 14 * 864e5) continue;
        card.quotes = sources.map((m) => ({ id: m.id, author: m.author, date: m.date.toISOString(), text: m.text.trim() }));
      }
      if (insight.section === "quiz") {
        // The model only picks the message and words the question; the answer is that message's author.
        const source = sources[0];
        const question = insight.question;
        if (sources.length !== 1 || !source || !question) continue;
        if (people.some((p) => question.toLocaleLowerCase().includes(p.toLocaleLowerCase()))) continue;
        const quotedText = source.text.trim();
        if (quotedText.length > 580) continue;
        const others = people.filter((p) => p !== source.author).slice(0, 3);
        if (!others.length) continue;
        const choices = [source.author, ...others].sort((x, y) => x.localeCompare(y));
        card.title = "Who said it?";
        card.caption = "";
        card.quiz = { question: `Who said: “${quotedText}”?`, choices, answerIndex: choices.indexOf(source.author), revealQuoteId: source.id };
      }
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
export const LETTER_SCHEMA = {
  type: "object",
  properties: { letter: { type: "string" } },
  required: ["letter"], additionalProperties: false,
};

/** A letter draft is plain prose of bounded length; the creator edits it before anything is published. */
export function validatedLetter(output: string | undefined): string | null {
  if (!output) return null;
  let data: unknown;
  try { data = JSON.parse(output); } catch { return null; }
  const parsed = z.object({ letter: z.string().trim().min(20).max(800) }).safeParse(data);
  return parsed.success ? parsed.data.letter : null;
}
