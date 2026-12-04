import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import type { WrapContent } from "./wrap-types";

const quote = z.object({ id: z.string().max(40), author: z.string().max(80), date: z.string().max(40), text: z.string().max(2000) });
const card = z.object({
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
});
const wrapSchema = z.object({
  title: z.string().min(1).max(120),
  year: z.number().int(),
  participants: z.array(z.string().max(80)).max(60),
  cards: z.array(card).min(1).max(40),
});

function randomToken(bytes: number) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const publishWrap = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ content: wrapSchema }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const slug = randomToken(12);
    const manageToken = randomToken(24);
    const { error } = await supabaseAdmin.from("wraps").insert({
      slug,
      manage_token_hash: await sha256(manageToken),
      title: data.content.title,
      content: data.content,
    });
    if (error) {
      console.error("publish failed", error);
      throw new Error("We couldn't publish your wrap. Please try again.");
    }
    return { slug, manageToken };
  });

export const getWrap = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(8).max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("wraps")
      .select("content, disabled")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!row || row.disabled) throw notFound();
    return row.content as unknown as WrapContent;
  });

const manageInput = z.object({ slug: z.string().min(8).max(40), token: z.string().min(16).max(80) });

export const getManagedWrap = createServerFn({ method: "POST" })
  .inputValidator((d) => manageInput.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("wraps")
      .select("title, disabled, created_at")
      .eq("slug", data.slug)
      .eq("manage_token_hash", await sha256(data.token))
      .maybeSingle();
    if (!row) return { found: false as const };
    return { found: true as const, title: row.title, disabled: row.disabled, createdAt: row.created_at };
  });

export const setWrapDisabled = createServerFn({ method: "POST" })
  .inputValidator((d) => manageInput.extend({ disabled: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("wraps")
      .update({ disabled: data.disabled })
      .eq("slug", data.slug)
      .eq("manage_token_hash", await sha256(data.token))
      .select("slug");
    if (error || !rows?.length) throw new Error("That management link isn't valid.");
    return { disabled: data.disabled };
  });
