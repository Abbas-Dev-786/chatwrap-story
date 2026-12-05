import type { WrapContent } from "./wrap-types";

/** Only these published, already-curated fields may appear on shares, QR cards and PDFs. */
export interface GiftCardFields {
  title: string;
  url: string;
  to?: string;
  from?: string;
  note?: string;
}

export function giftUrl(origin: string, slug: string) {
  return `${origin}/w/${slug}`;
}

export function giftMessage(url: string, to?: string) {
  const name = to?.trim();
  return `${name ? `${name}, I` : "I"} made you something. Open it when you have a minute: ${url}`;
}

export function whatsappLink(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function giftCardFields(
  wrap: Pick<WrapContent, "title" | "recipientName" | "senderName" | "senderNote">,
  url: string,
): GiftCardFields {
  const f: GiftCardFields = { title: wrap.title, url };
  if (wrap.recipientName?.trim()) f.to = wrap.recipientName.trim();
  if (wrap.senderName?.trim()) f.from = wrap.senderName.trim();
  if (wrap.senderNote?.trim()) f.note = wrap.senderNote.trim();
  return f;
}
