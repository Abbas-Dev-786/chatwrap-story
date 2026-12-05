import { z } from "zod";
import type { WrapContent } from "./wrap-types";
import { wrapSchema } from "./wrap-schema";

export const captionSuggestionsSchema = z.object({
  captions: z.array(z.object({ cardId: z.string().max(40), caption: z.string().max(600) })).max(40),
});
export type CaptionSuggestion = z.infer<typeof captionSuggestionsSchema>["captions"][number];

export function applyCaptionSuggestions(
  content: WrapContent,
  suggestions: CaptionSuggestion[],
): WrapContent {
  const valid = captionSuggestionsSchema.parse({ captions: suggestions }).captions;
  const ids = new Set(
    content.cards.filter((card) => !card.quiz && !card.stat).map((card) => card.id),
  );
  if (
    valid.some((suggestion) => !ids.has(suggestion.cardId)) ||
    new Set(valid.map((s) => s.cardId)).size !== valid.length
  ) {
    throw new Error("The suggested captions don't match this wrap.");
  }
  const edits = new Map(valid.map((suggestion) => [suggestion.cardId, suggestion.caption]));
  return wrapSchema.parse({
    ...content,
    cards: content.cards.map((card) => ({ ...card, caption: edits.get(card.id) ?? card.caption })),
  });
}

export const CAPTION_TONES = ["sweet", "funny", "dry", "heartfelt"] as const;
export type CaptionTone = (typeof CAPTION_TONES)[number];
