export type SectionKey = "stats" | "remember" | "dictionary" | "quiz" | "awards" | "little";

export const SECTION_ORDER: SectionKey[] = ["stats", "remember", "dictionary", "quiz", "awards", "little"];

export const SECTION_LABELS: Record<SectionKey, string> = {
  stats: "Stats",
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
  /** Optional gift tag: who it's for, who made it, a short note */
  recipientName?: string | undefined;
  senderName?: string | undefined;
  senderNote?: string | undefined;
}
