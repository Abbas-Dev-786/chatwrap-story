import { analyze } from "./analyze";
import { parseWhatsApp } from "./parse-whatsapp";
import { SAMPLE_CHAT } from "./sample-chat";
import type { WrapContent } from "./wrap-types";

export function exampleWrap(): WrapContent {
  const w = analyze(parseWhatsApp(SAMPLE_CHAT, "dmy").messages, 2026);
  return { ...w, title: "Maya & Dev's 2026" };
}
