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
    section: z.enum(["stats", "months", "remember", "dictionary", "quiz", "awards", "little"]),
    title: z.string().max(200),
    caption: z.string().max(600),
    quotes: z.array(quote).max(12),
    phrase: z.string().max(80).optional(),
    series: z
      .array(
        z.object({
          key: z.string().max(12),
          label: z.string().max(16),
          count: z.number().int().min(0),
          mood: z.string().max(24).optional(),
        }),
      )
      .max(60)
      .optional(),
    phraseCount: z.number().optional(),
    stat: z
      .object({
        sinceYear: z.number().int().min(1990).max(2100).optional(),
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
  .superRefine((value, ctx) => {
    if (value.section === "stats" && !value.stat)
      ctx.addIssue({ code: "custom", message: "A stats card needs its message counts." });
    if (value.section === "months" && !value.series?.length)
      ctx.addIssue({ code: "custom", message: "A months card needs its counts." });
    if (value.section === "quiz" && !value.quiz)
      ctx.addIssue({ code: "custom", message: "A quiz card needs its question and answer." });
    if (
      value.quiz &&
      (value.quiz.answerIndex >= value.quiz.choices.length ||
        !value.quotes.some((q) => q.id === value.quiz?.revealQuoteId))
    ) {
      ctx.addIssue({
        code: "custom",
        message: "The quiz answer must match an included quote and choice.",
      });
    }
  })
  .transform(({ phrase, phraseCount, stat, quiz, series, ...base }): Card => ({
    ...base,
    ...(series !== undefined ? { series } : {}),
    ...(phrase !== undefined ? { phrase } : {}),
    ...(phraseCount !== undefined ? { phraseCount } : {}),
    ...(stat !== undefined ? { stat } : {}),
    ...(quiz !== undefined ? { quiz } : {}),
  }));
export const wrapSchema = z
  .object({
    title: z.string().trim().min(1, "Give your wrap a title.").max(120),
    year: z.number().int(),
    participants: z.array(z.string().max(80)).max(60),
    cards: z.array(card).min(1).max(40),
    period: z
      .object({
        from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        label: z.string().trim().max(60).optional(),
      })
      .refine((p) => p.from <= p.to && Number(p.to.slice(0, 4)) - Number(p.from.slice(0, 4)) <= 10, {
        message: "The period must run forward and span at most ten years.",
      })
      .optional(),
    relationship: z.enum(["partner", "family-parent", "family-child", "friend", "group"]).optional(),
    letter: z.string().trim().max(800).optional(),
    recipientName: z.string().trim().max(60).optional(),
    senderName: z.string().trim().max(60).optional(),
    senderNote: z.string().trim().max(280).optional(),
  })
  .superRefine((value, ctx) => {
    if (new Set(value.cards.map((item) => item.id)).size !== value.cards.length)
      ctx.addIssue({ code: "custom", message: "Each card must have a unique ID." });
    for (const c of value.cards)
      if (c.stat?.sinceYear !== undefined && c.stat.sinceYear > value.year)
        ctx.addIssue({ code: "custom", message: "The chat can't start after the wrap's year." });
  });

export const slugSchema = z
  .string()
  .min(8)
  .max(40)
  .regex(/^[A-Za-z0-9_-]+$/);
export const manageInput = z.object({ slug: slugSchema, token: z.string().min(16).max(80) });
