import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { manageInput } from "./wrap-schema";
import { CAPTION_TONES } from "./caption-suggestions";

export const getCaptionAvailability = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const { captionsEnabled } = await import("./captions.server");
  return { enabled: captionsEnabled() };
});

export const generateCaptionSuggestions = createServerFn({ method: "POST" })
  .inputValidator((input) => manageInput.extend({ consent: z.literal(true), tone: z.enum(CAPTION_TONES).optional() }).parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { getWrapWorkflow } = await import("./wrap-backend.server");
    const workflow = await getWrapWorkflow();
    const content = await workflow.managedContent(data.slug, data.token);
    const { captionsEnabled, suggestCaptions } = await import("./captions.server");
    if (!captionsEnabled())
      throw new Error("Caption suggestions aren't enabled for this site yet.");
    return suggestCaptions(content, data.tone);
  });
