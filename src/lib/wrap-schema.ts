import { z } from "zod";
import type { Card } from "./wrap-types";

const quote = z.object({
  id: z.string().max(40),
  author: z.string().max(80),
  date: z.string().max(40),
  text: z.string().max(2000),
});
const card = z
  .object({
    id: z.string().max(40),
    section: z.enum(["stats", "remember", "dictionary", "quiz", "awards", "little"]),
    title: z.string().max(200),
    caption: z.string().max(600),
    quotes: z.array(quote).max(12),
    phrase: z.string().max(80).optional(),
    phraseCount: z.number().optional(),
    stat: z
      .object({
        totalMessages: z.number(),
        activeDays: z.number(),
        busiestDate: z.string().nullable(),
        busiestCount: z.number(),
        busiestTie: z.boolean(),
        perPerson: z.array(z.object({ name: z.string().max(80), count: z.number() })).max(60),
        firstDate: z.string(),
        lastDate: z.string(),
      })
      .optional(),
    quiz: z
      .object({
        question: z.string().max(600),
        choices: z.array(z.string().max(80)).min(2).max(4),
        answerIndex: z.number().int().min(0).max(3),
        revealQuoteId: z.string().max(40),
      })
      .optional(),
  })
  .transform(({ phrase, phraseCount, stat, quiz, ...base }): Card => ({
    ...base,
    ...(phrase !== undefined ? { phrase } : {}),
    ...(phraseCount !== undefined ? { phraseCount } : {}),
    ...(stat !== undefined ? { stat } : {}),
    ...(quiz !== undefined ? { quiz } : {}),
  }));
export const wrapSchema = z.object({
  title: z.string().min(1).max(120),
  year: z.number().int(),
  participants: z.array(z.string().max(80)).max(60),
  cards: z.array(card).min(1).max(40),
});

export const slugSchema = z
  .string()
  .min(8)
  .max(40)
  .regex(/^[A-Za-z0-9_-]+$/);
export const manageInput = z.object({ slug: slugSchema, token: z.string().min(16).max(80) });
