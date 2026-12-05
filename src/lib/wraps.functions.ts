import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { manageInput, slugSchema, wrapSchema } from "./wrap-schema";

export const publishWrap = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        content: wrapSchema,
        attempt: z
          .object({
            slug: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
            manageToken: z.string().regex(/^[A-Za-z0-9_-]{32}$/),
          })
          .optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    try {
      const { getWrapWorkflow } = await import("./wrap-backend.server");
      return await (await getWrapWorkflow()).publish(data.content, data.attempt);
    } catch {
      // Never log chat content, management tokens, or provider credentials.
      console.error("Wrap publication failed.");
      throw new Error("We couldn't publish your wrap. Please try again.");
    }
  });

export const getWrap = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: slugSchema }).parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { getWrapWorkflow } = await import("./wrap-backend.server");
    const content = await (await getWrapWorkflow()).view(data.slug);
    if (!content) throw notFound();
    return content;
  });

export const getManagedWrap = createServerFn({ method: "POST" })
  .inputValidator((input) => manageInput.parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { getWrapWorkflow } = await import("./wrap-backend.server");
    return (await getWrapWorkflow()).manage(data.slug, data.token);
  });

export const setWrapDisabled = createServerFn({ method: "POST" })
  .inputValidator((input) => manageInput.extend({ disabled: z.boolean() }).parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { getWrapWorkflow } = await import("./wrap-backend.server");
    return (await getWrapWorkflow()).setDisabled(data.slug, data.token, data.disabled);
  });
