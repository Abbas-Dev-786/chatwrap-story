export interface ParsedMessage {
  id: string;
  author: string;
  date: Date;
  text: string;
  isMedia: boolean;
}

export type DateOrder = "dmy" | "mdy";

export interface ParseResult {
  messages: ParsedMessage[];
  systemCount: number;
  skippedLines: number;
  dateOrder: DateOrder | "ambiguous";
}

// [31/12/26, 21:41:05] Name: text   (iOS)
// 31/12/26, 21:41 - Name: text      (Android)
const IOS =
  /^\u200e?\[(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([APap]\.?\s?[Mm]\.?)?\]\s(.*)$/;
const ANDROID =
  /^\u200e?(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([APap]\.?\s?[Mm]\.?)?\s[-–]\s(.*)$/;

const MEDIA =
  /(<media omitted>|image omitted|video omitted|audio omitted|sticker omitted|gif omitted|document omitted|<attached:|\.(jpg|jpeg|png|webp|opus|mp4) \(file attached\))/i;
const SYSTEM_HINTS =
  /(end-to-end encrypted|created group|added|left$|removed|changed the subject|changed this group|changed the group|security code changed|joined using this group|deleted this message|this message was deleted)/i;

interface RawHeader {
  a: number;
  b: number;
  y: number;
  h: number;
  m: number;
  s: number;
  ampm: string | undefined;
  rest: string;
}

function matchHeader(line: string): RawHeader | null {
  const normalized = line.replace(/^\ufeff/, "").replace(/[\u202f\u00a0]/g, " ");
  const m = IOS.exec(normalized) ?? ANDROID.exec(normalized);
  if (!m) return null;
  return {
    a: Number(m[1]),
    b: Number(m[2]),
    y: Number(m[3]),
    h: Number(m[4]),
    m: Number(m[5]),
    s: Number(m[6] ?? 0),
    ampm: m[7],
    rest: m[8] ?? "",
  };
}

export function detectDateOrder(text: string): DateOrder | "ambiguous" {
  let dmy = false;
  let mdy = false;
  for (const line of text.split(/\r?\n/)) {
    const h = matchHeader(line);
    if (!h) continue;
    if (h.a > 12) dmy = true;
    if (h.b > 12) mdy = true;
  }
  if (dmy && !mdy) return "dmy";
  if (mdy && !dmy) return "mdy";
  return "ambiguous";
}

export function parseWhatsApp(text: string, order: DateOrder): ParseResult {
  const lines = text.replace(/\u202f/g, " ").split(/\r?\n/);
  const messages: ParsedMessage[] = [];
  let systemCount = 0;
  let skippedLines = 0;
  let current: ParsedMessage | null = null;
  let seen = false;

  for (const line of lines) {
    const h = matchHeader(line);
    if (!h) {
      if (current) current.text += "\n" + line;
      else if (line.trim()) skippedLines++;
      continue;
    }
    seen = true;
    const day = order === "dmy" ? h.a : h.b;
    const month = order === "dmy" ? h.b : h.a;
    const year = h.y < 100 ? 2000 + h.y : h.y;
    let hour = h.h;
    if (h.ampm) {
      const pm = /p/i.test(h.ampm);
      if (pm && hour < 12) hour += 12;
      if (!pm && hour === 12) hour = 0;
    }
    const date = new Date(year, month - 1, day, hour, h.m, h.s);
    if (
      Number.isNaN(date.getTime()) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > 31 ||
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      h.m > 59 ||
      h.s > 59 ||
      hour > 23 ||
      (h.ampm && (h.h < 1 || h.h > 12))
    ) {
      skippedLines++;
      current = null;
      continue;
    }
    const sep = h.rest.indexOf(": ");
    if (sep <= 0) {
      systemCount++;
      current = null;
      continue;
    }
    const author = h.rest
      .slice(0, sep)
      .replace(/^\u200e/, "")
      .trim();
    const body = h.rest.slice(sep + 2).replace(/\u200e/g, "");
    if (SYSTEM_HINTS.test(body) && body.length < 60 && /deleted/i.test(body)) {
      systemCount++;
      current = null;
      continue;
    }
    current = {
      id: `m${messages.length}`,
      author,
      date,
      text: body,
      isMedia: MEDIA.test(body),
    };
    messages.push(current);
  }

  return {
    messages,
    systemCount,
    skippedLines,
    dateOrder: seen ? order : "ambiguous",
  };
}

export function yearsIn(messages: ParsedMessage[]): { year: number; count: number }[] {
  const map = new Map<number, number>();
  for (const m of messages) {
    if (m.isMedia) continue;
    const y = m.date.getFullYear();
    map.set(y, (map.get(y) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);
}
