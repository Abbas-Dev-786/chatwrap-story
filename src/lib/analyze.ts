import type { ParsedMessage } from "./parse-whatsapp";
import type { Card, Quote, StatBlock, WrapContent } from "./wrap-types";
import { dayKey, endYear, inPeriod, isFullYear, scopePhrase, toPeriod, type PeriodInput } from "./period";

export interface Coverage {
  year: number;
  readable: number;
  media: number;
  participants: string[];
  firstDate: string | null;
  lastDate: string | null;
}


const toQuote = (m: ParsedMessage): Quote => ({
  id: m.id,
  author: m.author,
  date: m.date.toISOString(),
  text: m.text.trim(),
});

export function coverageFor(messages: ParsedMessage[], period: PeriodInput): Coverage {
  const year = endYear(period);
  const inYear = messages.filter((m) => inPeriod(m.date, period));
  const readable = inYear
    .filter((m) => !m.isMedia && m.text.trim())
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const participants = [...new Set(readable.map((m) => m.author))];
  return {
    year,
    readable: readable.length,
    media: inYear.length - readable.length,
    participants,
    firstDate: readable[0]?.date.toISOString() ?? null,
    lastDate: readable[readable.length - 1]?.date.toISOString() ?? null,
  };
}

const STOP = new Set(
  "the a an and or but if then so to of in on at for with from by is are was were be been am i you he she it we they me him her us them my your our their this that these those what which who whom how when where why not no yes ok okay just like get got go going went come came do did does done have has had will would can could should shall may might im ive id youre dont cant wont didnt doesnt isnt its thats theres lets also too very really more most much many some any all one two out up down over about into than there here now well yeah yea haha hahaha lol lmao omg oh ah hmm hey hi hello bye thanks thank please sure good great nice cool fine time day today tomorrow tonight night morning know think want need see say said make made take back still even only way thing things something anything nothing ill youll were weve theyre hes shes whats dont gonna wanna also message deleted omitted media image video audio sticker".split(
    " ",
  ),
);

const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/'/g, "")
    .split(/\s+/)
    .filter(Boolean);

const LAUGH = /(😂|🤣|haha|hehe|lol|lmao|💀|dead|i can't|i cant)/i;
const PLAN = /\b(we should|let'?s|lets|shall we|plan(ning)?|wanna go|want to go|how about)\b/i;
const OUTCOME =
  /\b(booked|tickets?|confirmed|landed|we'?re here|made it|finally|reached|checked in|it'?s happening|done!?)\b/i;
const CHEER =
  /\b(you'?ve got this|you got this|good luck|all the best|proud of you|you'?ll do great|best of luck|fingers crossed)\b/i;
const FOLLOW = /\b(how did it go|how was it|how'?d it go|how did (the|your)|how was (the|your))\b/i;
const CARE =
  /\b(get home safe|text me when you|reached home\??|take care|drink water|did you eat|have you eaten|sleep well|good ?night|good ?morning)\b/i;

function pickDistinct<T extends { date: Date }>(items: T[], n: number, minGapDays = 14): T[] {
  const out: T[] = [];
  for (const it of items) {
    if (out.every((o) => Math.abs(o.date.getTime() - it.date.getTime()) > minGapDays * 864e5))
      out.push(it);
    if (out.length >= n) break;
  }
  return out;
}

let seq = 0;
const cid = (p: string) => `${p}-${++seq}`;

export function analyze(all: ParsedMessage[], periodInput: PeriodInput): WrapContent {
  seq = 0;
  const period = toPeriod(periodInput);
  const year = endYear(period);
  const custom = !isFullYear(period);
  const scope = scopePhrase(period);
  const extra = custom ? { period } : {};
  const msgs = all
    .filter((m) => inPeriod(m.date, period) && !m.isMedia && m.text.trim())
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const participants = [...new Set(msgs.map((m) => m.author))];
  const cards: Card[] = [];
  if (msgs.length === 0) return { title: `Our ${year}`, year, participants, cards, ...extra };
  const firstMessage = msgs[0];
  const lastMessage = msgs[msgs.length - 1];
  if (!firstMessage || !lastMessage) return { title: `Our ${year}`, year, participants, cards, ...extra };

  // ---------- Stats
  const byDay = new Map<string, ParsedMessage[]>();
  for (const m of msgs) {
    const k = dayKey(m.date);
    const arr = byDay.get(k) ?? [];
    arr.push(m);
    byDay.set(k, arr);
  }
  let busiest: string | null = null;
  let busiestCount = 0;
  let tie = false;
  for (const [k, arr] of byDay) {
    if (arr.length > busiestCount) {
      busiest = k;
      busiestCount = arr.length;
      tie = false;
    } else if (arr.length === busiestCount) tie = true;
  }
  const per = new Map<string, number>();
  for (const m of msgs) per.set(m.author, (per.get(m.author) ?? 0) + 1);
  const earliest = all.reduce<Date | null>(
    (min, m) => (!m.isMedia && (!min || m.date < min) ? m.date : min),
    null,
  );
  const startedBefore = earliest && dayKey(earliest) < period.from ? earliest.getFullYear() : null;
  const stat: StatBlock = {
    ...(startedBefore ? { sinceYear: startedBefore } : {}),
    totalMessages: msgs.length,
    activeDays: byDay.size,
    busiestDate: busiest,
    busiestCount,
    busiestTie: tie,
    perPerson: [...per.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    firstDate: firstMessage.date.toISOString(),
    lastDate: lastMessage.date.toISOString(),
  };
  const busiestMsgs = busiest ? (byDay.get(busiest) ?? []) : [];
  cards.push({
    id: cid("stats"),
    section: "stats",
    title: custom ? "Our messages" : `${year} in messages`,
    caption: tie
      ? "Your busiest day is tied with at least one other day."
      : custom ? "Here's how those months looked in this export." : "Here's how the year looked in this export.",
    quotes: [],
    stat,
    evidence: busiestMsgs.slice(0, 40).map(toQuote),
  });

  // ---------- Our months: exact counts per month (or per week for short periods)
  const series = monthSeries(msgs, period.from, period.to);
  if (series.length >= 3)
    cards.push({
      id: cid("months"),
      section: "months",
      title: custom ? "How it went" : "How the year went",
      caption: "",
      quotes: [],
      series,
    });

  // ---------- Remember When?
  const plans = msgs.filter((m) => PLAN.test(m.text) && m.text.length < 220 && m.text.length > 12);
  const used = new Set<string>();
  const remember: Card[] = [];
  for (const p of plans) {
    if (remember.length >= 3) break;
    const keys = words(p.text).filter((w) => w.length >= 3 && !STOP.has(w));
    if (keys.length === 0) continue;
    const later = msgs.find(
      (m) =>
        m.date.getTime() - p.date.getTime() > 2 * 864e5 &&
        OUTCOME.test(m.text) &&
        keys.some((k) => words(m.text).includes(k)) &&
        m.text.length < 260,
    );
    if (!later || used.has(later.id)) continue;
    if (
      remember.some(
        (c) =>
          c.quotes[0] &&
          Math.abs(new Date(c.quotes[0].date).getTime() - p.date.getTime()) < 21 * 864e5,
      )
    )
      continue;
    used.add(later.id);
    const topic = keys.find((k) => words(later.text).includes(k)) ?? keys[0];
    if (!topic) continue;
    remember.push({
      id: cid("remember"),
      section: "remember",
      title: `The ${topic.charAt(0).toUpperCase() + topic.slice(1)} plan`,
      caption: "and then it actually happened.",
      kind: "remember-done",
      quotes: [toQuote(p), toQuote(later)],
    });
  }
  if (remember.length === 0) {
    const idea = pickDistinct(
      plans.filter((m) => m.text.length > 20),
      1,
    )[0];
    if (idea)
      remember.push({
        id: cid("remember"),
        section: "remember",
        title: "An idea worth remembering",
        caption: `One of the plans you floated ${scope}.`,
        kind: "remember-idea",
        vars: { scope },
        quotes: [toQuote(idea)],
      });
  }
  cards.push(...remember);

  // ---------- Our Dictionary
  const wordDays = new Map<string, Set<string>>();
  const wordCount = new Map<string, number>();
  const wordMsgs = new Map<string, ParsedMessage[]>();
  for (const m of msgs) {
    const ws = new Set(
      words(m.text).filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)),
    );
    for (const w of ws) {
      const d = wordDays.get(w) ?? new Set();
      d.add(dayKey(m.date));
      wordDays.set(w, d);
      wordCount.set(w, (wordCount.get(w) ?? 0) + 1);
      const arr = wordMsgs.get(w) ?? [];
      if (arr.length < 30) arr.push(m);
      wordMsgs.set(w, arr);
    }
  }
  const nameParts = new Set(participants.flatMap((p) => words(p)));
  const candidates = [...wordDays.entries()]
    .filter(([w, d]) => d.size >= 3 && !nameParts.has(w))
    .map(([w, d]) => ({ w, days: d.size, count: wordCount.get(w) ?? 0 }))
    // distinctive: repeated across days but not used in a huge share of messages
    .filter((c) => msgs.length < 400 || c.count / msgs.length < 0.04)
    .sort((a, b) => b.days - a.days || b.count - a.count)
    .slice(0, 3);
  for (const c of candidates) {
    const ex = wordMsgs.get(c.w) ?? [];
    const first = ex[0];
    if (!first) continue;
    const examples = [
      first,
      ...pickDistinct(
        ex.slice(1).filter((m) => Math.abs(m.date.getTime() - first.date.getTime()) > 7 * 864e5),
        2,
        7,
      ),
    ].slice(0, 3);
    cards.push({
      id: cid("dict"),
      section: "dictionary",
      title: `“${c.w}”`,
      phrase: c.w,
      phraseCount: c.count,
      caption: custom ? "kept turning up, again and again." : "kept turning up, all year long.",
      kind: "dict",
      quotes: examples.map(toQuote),
    });
  }

  // ---------- Quiz (who said it?)
  if (participants.length >= 2) {
    const pool = msgs.filter(
      (m) =>
        m.text.length >= 25 &&
        m.text.length <= 140 &&
        !/https?:/.test(m.text) &&
        !m.text.includes("\n"),
    );
    const picks = pickDistinct(
      pool.filter((_, i) => i % Math.max(1, Math.floor(pool.length / 40)) === 0),
      3,
      30,
    );
    const choices = stat.perPerson.slice(0, 4).map((p) => p.name);
    for (const q of picks) {
      if (!choices.includes(q.author)) continue;
      cards.push({
        id: cid("quiz"),
        section: "quiz",
        title: "Who said it?",
        caption: "",
        quotes: [toQuote(q)],
        quiz: {
          question: `“${q.text}”`,
          choices,
          answerIndex: choices.indexOf(q.author),
          revealQuoteId: q.id,
        },
      });
    }
  }

  // ---------- Chat Awards
  const awards: Card[] = [];
  // Best plot twist / punchline: message followed by laughter from someone else
  let best: { m: ParsedMessage; laughs: number } | null = null;
  const quietest = stat.perPerson[stat.perPerson.length - 1]?.name;
  for (let i = 0; i < msgs.length - 1; i++) {
    const m = msgs[i];
    if (!m) continue;
    if (m.text.length < 8 || m.text.length > 160) continue;
    let laughs = 0;
    for (let j = i + 1; j < Math.min(i + 4, msgs.length); j++) {
      const r = msgs[j];
      if (!r) continue;
      if (r.author !== m.author && LAUGH.test(r.text)) laughs++;
    }
    const bonus = m.author === quietest && participants.length > 2 ? 1 : 0;
    if (laughs + bonus > (best?.laughs ?? 0)) best = { m, laughs: laughs + bonus };
  }
  if (best) {
    const idx = msgs.indexOf(best.m);
    awards.push({
      id: cid("award"),
      section: "awards",
      title: "Best Punchline",
      caption: `Awarded to ${best.m.author}.`,
      kind: "punchline",
      vars: { name: best.m.author },
      quotes: msgs.slice(idx, idx + 3).map(toQuote),
    });
  }
  // Night owl
  const late = msgs.filter((m) => m.date.getHours() < 4);
  if (late.length >= 5) {
    const c = new Map<string, number>();
    for (const m of late) c.set(m.author, (c.get(m.author) ?? 0) + 1);
    const top = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
    const sample = top ? late.find((m) => m.author === top[0] && m.text.length > 10) : undefined;
    if (top && sample)
      awards.push({
        id: cid("award"),
        section: "awards",
        title: "Night Owl",
        caption: `${top[0]} sent ${top[1]} messages between midnight and 4am.`,
        kind: "nightowl",
        vars: { name: top[0], count: String(top[1]) },
        quotes: [toQuote(sample)],
      });
  }
  // Storyteller: longest message
  const longest = [...msgs].sort((a, b) => b.text.length - a.text.length)[0];
  if (longest && longest.text.length > 200 && longest.text.length < 900)
    awards.push({
      id: cid("award"),
      section: "awards",
      title: "The Storyteller",
      caption: `The longest message ${custom ? "of the stretch" : "of the year"}, from ${longest.author}.`,
      kind: "storyteller",
      vars: { name: longest.author },
      quotes: [toQuote(longest)],
    });
  cards.push(...awards);

  // ---------- Little Things
  const little: Card[] = [];
  for (const m of msgs) {
    if (little.length >= 2) break;
    if (!CHEER.test(m.text) || m.text.length > 200) continue;
    const follow = msgs.find(
      (r) =>
        r.author === m.author &&
        FOLLOW.test(r.text) &&
        r.date.getTime() > m.date.getTime() &&
        r.date.getTime() - m.date.getTime() < 4 * 864e5,
    );
    if (!follow) continue;
    if (
      little.some(
        (c) =>
          c.quotes[0] &&
          Math.abs(new Date(c.quotes[0].date).getTime() - m.date.getTime()) < 14 * 864e5,
      )
    )
      continue;
    little.push({
      id: cid("little"),
      section: "little",
      title: "Before and after",
      caption: "a nudge before, a check-in after.",
      kind: "beforeafter",
      quotes: [toQuote(m), toQuote(follow)],
    });
  }
  if (little.length < 2) {
    const care = msgs.filter((m) => CARE.test(m.text) && m.text.length < 120);
    const counts = new Map<string, number>();
    for (const m of care) {
      const k = (CARE.exec(m.text)?.[0] ?? "").toLowerCase();
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 3) {
      const ex = pickDistinct(
        care.filter((m) => m.text.toLowerCase().includes(top[0])),
        3,
        20,
      );
      little.push({
        id: cid("little"),
        section: "little",
        title: `“${top[0]}”`,
        caption: `Said ${top[1]} times ${scope}.`,
        kind: "care",
        vars: { count: String(top[1]), scope },
        quotes: ex.map(toQuote),
      });
    }
  }
  cards.push(...little);

  return { title: `Our ${year}`, year, participants, cards, ...extra };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Buckets messages by month, or by week when the period is under ~2 months. Labels come from rules; on-device AI may reword them later. */
export function monthSeries(msgs: ParsedMessage[], from: string, to: string) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T23:59:59`);
  const weekly = end.getTime() - start.getTime() < 62 * 864e5;
  const buckets: { key: string; label: string; count: number; mood?: string }[] = [];
  const index = new Map<string, number>();
  if (weekly) {
    for (let t = start.getTime(), i = 0; t <= end.getTime() && i < 60; t += 7 * 864e5, i++) {
      const k = `w${i + 1}`;
      index.set(k, buckets.length);
      buckets.push({ key: k, label: `Wk ${i + 1}`, count: 0 });
    }
  } else {
    const c = new Date(start.getFullYear(), start.getMonth(), 1);
    while (c <= end && buckets.length < 60) {
      const k = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, "0")}`;
      index.set(k, buckets.length);
      const span = start.getFullYear() !== end.getFullYear();
      buckets.push({ key: k, label: `${MONTHS[c.getMonth()]}${span ? ` ’${String(c.getFullYear()).slice(2)}` : ""}`, count: 0 });
      c.setMonth(c.getMonth() + 1);
    }
  }
  for (const m of msgs) {
    const k = weekly
      ? `w${Math.floor((m.date.getTime() - start.getTime()) / (7 * 864e5)) + 1}`
      : `${m.date.getFullYear()}-${String(m.date.getMonth() + 1).padStart(2, "0")}`;
    const i = index.get(k);
    const b = i === undefined ? undefined : buckets[i];
    if (b) b.count++;
  }
  if (buckets.length >= 3) {
    const avg = buckets.reduce((s, b) => s + b.count, 0) / buckets.length;
    const top = buckets.reduce((a, b) => (b.count > a.count ? b : a));
    const low = buckets.reduce((a, b) => (b.count < a.count ? b : a));
    if (top.count > 0) top.mood = top.count >= avg * 1.5 ? "chaotic" : "the busy one";
    if (low !== top && low.count <= avg * 0.5) low.mood = "quiet spell";
  }
  return buckets;
}
