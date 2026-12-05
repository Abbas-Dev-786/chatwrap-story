export type SectionKey = "stats" | "months" | "remember" | "dictionary" | "quiz" | "awards" | "little";

export const SECTION_ORDER: SectionKey[] = ["stats", "months", "remember", "dictionary", "quiz", "awards", "little"];

export const SECTION_LABELS: Record<SectionKey, string> = {
  stats: "Stats",
  months: "Our Months",
  remember: "Remember When?",
  dictionary: "Our Dictionary",
  quiz: "Quiz",
  awards: "Chat Awards",
  little: "Little Things",
};

export interface Quote {
  id: string;
  author: string;
  /** ISO date-time */
  date: string;
  text: string;
}

export interface StatBlock {
  /** Year the chat began, only when it began before the wrapped period */
  sinceYear?: number | undefined;
  totalMessages: number;
  activeDays: number;
  busiestDate: string | null;
  busiestCount: number;
  busiestTie: boolean;
  perPerson: { name: string; count: number }[];
  firstDate: string;
  lastDate: string;
}

export interface QuizBlock {
  question: string;
  choices: string[];
  answerIndex: number;
  revealQuoteId: string;
}

export interface Card {
  id: string;
  section: SectionKey;
  title: string;
  caption: string;
  quotes: Quote[];
  stat?: StatBlock;
  quiz?: QuizBlock;
  /** For dictionary cards: the phrase being defined */
  phrase?: string;
  phraseCount?: number;
  /** For the months card: exact message counts per month or week, with optional mood labels */
  series?: { key: string; label: string; count: number; mood?: string | undefined }[] | undefined;
  /** Draft-only: which wording template this card follows (never published) */
  kind?: import("./tone").ToneKind | undefined;
  /** Draft-only: values for the wording template (never published) */
  vars?: Record<string, string> | undefined;
  /** Supporting messages the creator can inspect; never published */
  evidence?: Quote[];
}

export interface WrapContent {
  title: string;
  year: number;
  participants: string[];
  cards: Card[];
  /** Custom date range; absent for whole-year wraps */
  period?: { from: string; to: string; label?: string | undefined } | undefined;
  relationship?: import("./tone").Relationship | undefined;
  /** Optional note from the creator, shown on the last card */
  letter?: string | undefined;
  /** Optional gift tag: who it's for, who made it, a short note */
  recipientName?: string | undefined;
  senderName?: string | undefined;
  senderNote?: string | undefined;
}
