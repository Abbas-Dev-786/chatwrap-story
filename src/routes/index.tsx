import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { HandNote, Tape, tilt } from "@/components/wrap/Scrap";
import { WrapPlayer } from "@/components/wrap/WrapPlayer";
import { useReveal } from "@/hooks/use-reveal";
import { exampleWrap } from "@/lib/example-wrap";
import { cn } from "@/lib/utils";

const POLAROID = "/chatwrap-polaroid.jpg";
const SOCIAL_IMAGE = `https://chatwrap-story.netlify.app${POLAROID}`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chatwrap — make them a year they can open" },
      {
        name: "description",
        content:
          "Bring one WhatsApp export. Chatwrap finds the plans, inside jokes and quiet check-ins, and turns them into a link they can tap through. Free.",
      },
      { property: "og:title", content: "Chatwrap — make them a year they can open" },
      { property: "og:description", content: "Turn one WhatsApp chat into a year-end scrapbook and quiz. Free, and your chat never leaves your browser." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SOCIAL_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SOCIAL_IMAGE },
    ],
  }),
  component: Index,
});

const STICKERS = [
  { id: "stats", label: "Stats", cls: "bg-paper shadow-paper", r: -3 },
  { id: "remember", label: "Remember When?", cls: "bg-blush", r: 2 },
  { id: "dictionary", label: "Our Dictionary", cls: "bg-butter", r: -1.5 },
  { id: "quiz", label: "Quiz", cls: "bg-mint", r: 3 },
  { id: "awards", label: "Chat Awards", cls: "bg-ink text-board", r: -2 },
  { id: "little", label: "Little Things", cls: "bg-paper shadow-paper", r: 1 },
];

function Index() {
  const wrap = useMemo(() => exampleWrap(), []);
  useReveal();
  return (
    <div className="dots min-h-screen overflow-x-hidden bg-board text-ink">
      <SiteHeader landing />
      <main>
        <Hero />
        <StickerRow />
        <Example wrap={wrap} />
        <Sections />
        <HowItWorks />
        <Privacy />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

/* ---------------------------------------------------------------- Hero */

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-10 pt-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:pt-12">
      <div className="lg:pt-6">
        <p className="stick-in text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">A year in your chat · 2026</p>
        <h1
          className="stick-in mt-5 text-[44px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[64px]"
          style={{ ...tilt(0, 80), textWrap: "balance" }}
        >
          Make them a year <span className="marker">they can open.</span>
        </h1>
        <p className="stick-in mt-6 max-w-[500px] text-base leading-relaxed text-ink/75 sm:text-[17px]" style={tilt(0, 160)}>
          Bring one WhatsApp export. Chatwrap finds the plans, inside jokes and quiet check-ins you forgot about. You
          pick what stays, wrap it up, and send it to the person it's about.
        </p>
        <div className="stick-in mt-9 flex flex-wrap gap-3" style={tilt(0, 240)}>
          <Link to="/create" className="press inline-flex h-13 items-center rounded-full bg-ink px-7 font-semibold text-board">
            Make them one
          </Link>
          <a
            href="#example"
            className="inline-flex h-13 items-center rounded-full border-2 border-ink px-7 font-semibold transition-colors hover:bg-ink/5"
          >
            Open Maya &amp; Dev’s 2026
          </a>
        </div>
        <p className="stick-in mt-4 -rotate-2 font-hand text-2xl text-tomato" style={tilt(0, 300)}>
          a gift that costs nothing ↑
        </p>
        <p className="stick-in mt-3 text-sm text-ink/60" style={tilt(0, 320)}>
          Free. Your chat is read in your browser and never uploaded for analysis.
        </p>
      </div>
      <Collage />
    </section>
  );
}

function Collage() {
  return (
    <div className="relative mx-auto h-[540px] w-full max-w-[560px] select-none sm:h-[580px]" aria-hidden>
      {/* polaroid */}
      <div className="stick-in absolute right-0 top-0 w-[170px] sm:right-4 sm:w-[200px]" style={tilt(5, 350)}>
        <div className="piece relative bg-paper p-2.5 pb-9 shadow-paper" style={tilt(5)}>
          <Tape tone="sage" className="-top-3 left-14 w-20" />
          <img src={POLAROID} alt="" fetchPriority="high" className="aspect-[4/3] w-full object-cover" />
          <p className="absolute bottom-1.5 left-3 font-hand text-lg">Goa, Apr ’26</p>
        </div>
      </div>

      {/* bubble 1 */}
      <div className="stick-in absolute left-0 top-16" style={tilt(-3, 450)}>
        <div className="piece relative w-max max-w-[340px] rounded-[18px] rounded-bl-md bg-paper px-5 py-4 shadow-paper" style={tilt(-3)}>
          <Tape tone="tomato" className="-top-3 left-8 w-16" rotate={-8} />
          <p className="text-[11px] font-semibold text-ink/50">14 Feb · Maya</p>
          <p className="mt-1 text-[17px] font-medium">we should actually do Goa this year</p>
        </div>
      </div>

      {/* bubble 2 */}
      <div className="stick-in absolute left-14 top-[200px] sm:left-32" style={tilt(2, 600)}>
        <div className="piece relative max-w-[330px] rounded-[18px] rounded-br-md bg-mint px-5 py-4 shadow-paper" style={tilt(2)}>
          <Tape tone="sage" className="-top-3 right-10 w-16" rotate={6} />
          <p className="text-[11px] font-semibold text-ink/50">3 Apr · Dev</p>
          <p className="mt-1 text-[17px] font-medium">
            <span className="relative">
              <svg className="absolute -inset-x-2.5 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+20px)] overflow-visible" viewBox="0 0 100 40" preserveAspectRatio="none">
                <path d="M6 22 C 6 6, 94 4, 95 20 C 96 36, 10 38, 4 20" fill="none" stroke="var(--tomato)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" className="draw-in" />
              </svg>
              booked!!
            </span>{" "}
            2 nights, the place with the hammock
          </p>
        </div>
      </div>

      {/* arrow + note */}
      <div className="stick-in absolute left-0 top-[315px] flex items-start gap-1" style={tilt(-4, 900)}>
        <svg width="64" height="56" viewBox="0 0 70 60" fill="none" stroke="var(--tomato)" strokeWidth="2.5" strokeLinecap="round" className="-rotate-[4deg]">
          <path d="M8 50C20 30 40 18 60 10" className="draw-in" />
          <path d="M48 8l12 2-5 11" className="draw-in" />
        </svg>
        <HandNote className="mt-10 -rotate-[4deg] text-[26px] sm:text-[30px]">and then you actually went</HandNote>
      </div>

      {/* sticky note */}
      <div className="stick-in absolute bottom-0 right-0 w-[180px] sm:right-4 sm:w-[210px]" style={tilt(4, 1000)}>
        <div className="piece bg-butter p-5 shadow-lift" style={tilt(4)}>
          <p className="font-hand text-[28px] font-bold leading-none">
            bhindi <span className="text-xl font-medium">(n.)</span>
          </p>
          <p className="mt-2 font-hand text-[22px] leading-tight">what we call any plan Dev forgets</p>
        </div>
      </div>

      {/* count tag */}
      <div className="stick-in absolute bottom-10 left-6 sm:left-16" style={tilt(-6, 1100)}>
        <div className="piece flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-board" style={tilt(-6)}>
          <span className="size-2 animate-pulse rounded-full bg-butter" />
          4,812 messages
        </div>
      </div>
    </div>
  );
}

function StickerRow() {
  return (
    <nav aria-label="What's in a wrap" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
      <ul className="flex flex-wrap items-center gap-3 sm:gap-4">
        {STICKERS.map((s, i) => (
          <li key={s.id} className="stick-in" style={tilt(s.r, 1200 + i * 70)}>
            <a
              href={`#s-${s.id}`}
              className={cn("piece inline-block rounded-xl px-5 py-2.5 font-semibold", s.cls)}
              style={tilt(s.r)}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------------------------------------------------------------- Example */

function Example({ wrap }: { wrap: ReturnType<typeof exampleWrap> }) {
  return (
    <section id="example" className="scroll-mt-8 border-y border-ink/10 bg-paper/70 py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_380px_1fr]">
        <div className="reveal space-y-4 lg:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">The example</p>
          <h2 className="text-4xl font-bold leading-tight tracking-[-0.02em]">This is what they unwrap.</h2>
          <p className="text-ink/70">
            Maya and Dev are made up. Their chat went through the same steps yours will, and every card here came out of it.
          </p>
        </div>
        <div className="reveal relative" style={tilt(0, 120)}>
          <Tape tone="butter" className="-top-3 left-1/2 z-10 w-24 -translate-x-1/2" rotate={-3} />
          <WrapPlayer wrap={wrap} className="h-[640px] shadow-lift" />
        </div>
        <div className="reveal hidden space-y-8 lg:block" style={tilt(0, 240)}>
          <HandNote className="-rotate-3 text-3xl">tap the arrow →<br />or swipe on your phone</HandNote>
          <HandNote className="rotate-2 text-3xl text-ink/70">the quiz is real.<br />guess before it tells you.</HandNote>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Sections */

const SECTIONS = [
  {
    id: "stats",
    name: "Stats",
    line: "How many messages, how many days, and the one day you couldn't stop texting.",
    sample: <BigNum n="4,812" sub="messages · 301 days" />,
    tone: "bg-paper",
    r: -1.5,
  },
  {
    id: "remember",
    name: "Remember When?",
    line: "A plan in February, the booking in April. We only connect the two when your messages do.",
    sample: <MiniBubbles a="we should do Goa" b="booked!!" />,
    tone: "bg-blush",
    r: 1.2,
  },
  {
    id: "dictionary",
    name: "Our Dictionary",
    line: "The nicknames and made-up words only the two of you would get. With the first time it showed up.",
    sample: <p className="font-hand text-3xl leading-none">bloop <span className="text-xl">(n.)</span></p>,
    tone: "bg-butter",
    r: -1,
  },
  {
    id: "quiz",
    name: "Quiz",
    line: "Who said it? Which month? One right answer, then the actual message as proof.",
    sample: <Choices />,
    tone: "bg-mint",
    r: 1.8,
  },
  {
    id: "awards",
    name: "Chat Awards",
    line: "Best Plot Twist. Night Owl. Sometimes it goes to the cousin who replied once, perfectly.",
    sample: <p className="text-lg font-semibold">🏆 Best Plot Twist</p>,
    tone: "bg-ink text-board",
    r: -1.6,
  },
  {
    id: "little",
    name: "Little Things",
    line: "“you've got this” the night before. “how did it go?” the day after.",
    sample: <MiniBubbles a="you've got this" b="how did it go??" />,
    tone: "bg-paper",
    r: 1,
  },
];

function Sections() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <div className="reveal max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">Six pages, in this order</p>
        <h2 className="mt-3 text-4xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">
          Stuff you said, <span className="marker">put back in order.</span>
        </h2>
        <p className="mt-4 text-ink/70">
          Quiet chat? You'll get fewer pages. We'd rather skip one than make something up.
        </p>
      </div>
      <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((s, i) => (
          <article key={s.id} id={`s-${s.id}`} className="reveal scroll-mt-24" style={tilt(0, (i % 3) * 90)}>
            <div className={cn("piece relative flex h-40 items-center justify-center rounded-2xl p-6 shadow-paper", s.tone)} style={tilt(s.r)}>
              <Tape tone={i % 2 ? "sage" : "tomato"} className="-top-3 left-6 w-14" rotate={i % 2 ? 5 : -7} />
              {s.sample}
            </div>
            <h3 className="mt-6 flex items-baseline gap-2 text-xl font-bold">
              <span className="font-hand text-2xl font-bold text-tomato">{i + 1}.</span>
              {s.name}
            </h3>
            <p className="mt-2 text-ink/70">{s.line}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function BigNum({ n, sub }: { n: string; sub: string }) {
  return (
    <div className="text-center">
      <p className="text-5xl font-bold tracking-[-0.03em]">{n}</p>
      <p className="mt-1 text-sm text-ink/60">{sub}</p>
    </div>
  );
}
function MiniBubbles({ a, b }: { a: string; b: string }) {
  return (
    <div className="w-full space-y-2 text-sm font-medium">
      <p className="w-fit rounded-2xl rounded-bl-sm bg-paper px-3 py-2 text-ink shadow-paper">{a}</p>
      <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-mint px-3 py-2 text-ink shadow-paper">{b}</p>
    </div>
  );
}
function Choices() {
  return (
    <div className="grid w-full grid-cols-2 gap-2 text-sm font-semibold">
      <span className="rounded-lg bg-paper px-3 py-2 text-center">Maya</span>
      <span className="rounded-lg bg-ink px-3 py-2 text-center text-board">Dev ✓</span>
    </div>
  );
}

/* ---------------------------------------------------------------- How */

const STEPS = [
  {
    n: "01",
    title: "Export the chat",
    body: (
      <>
        Open the chat in WhatsApp, tap the name, then <b>Export chat → Without media</b>. Save the .txt or .zip somewhere you can find it.
      </>
    ),
    note: "zip? bring the whole thing",
  },
  {
    n: "02",
    title: "Keep the good bits",
    body: <>We lay out what we found. Rewrite a caption, swap a name for “Partner”, pull any quote you'd rather keep between you.</>,
    note: "nothing's shared yet",
  },
  {
    n: "03",
    title: "Wrap it and send it",
    body: <>Add who it's for and a note for the tag, check it the way they'll see it, then wrap it up. They open it on their phone. No app, no account. You can switch it off later.</>,
    note: "works on one phone passed around too",
  },
];

function HowItWorks() {
  return (
    <section className="border-y border-ink/10 bg-ink py-24 text-board">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="reveal text-4xl font-bold tracking-[-0.02em] sm:text-5xl">Ten minutes, start to send.</h2>
        <ol className="mt-14 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.n} className="reveal" style={tilt(0, i * 110)}>
              <div className="piece relative h-full rounded-2xl bg-paper p-7 text-ink shadow-lift" style={tilt(i === 1 ? 1.2 : -1)}>
                <Tape tone={i === 1 ? "tomato" : "butter"} className="-top-3 right-8 w-16" rotate={i === 1 ? -5 : 7} />
                <p className="font-hand text-4xl font-bold text-tomato">{s.n}</p>
                <h3 className="mt-2 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-ink/75">{s.body}</p>
                <HandNote className="mt-5 text-2xl text-ink/55">{s.note}</HandNote>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Privacy */

function Privacy() {
  return (
    <section id="privacy" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-24 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="reveal">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">How your chat stays private</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">
            Your chat stays on <span className="marker">your device.</span>
          </h2>
          <p className="mt-4 max-w-md text-ink/70">
            Chatwrap reads and analyzes the export inside this browser tab. Only the cards you approve are uploaded when you publish.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="reveal piece relative rounded-2xl bg-paper p-7 shadow-paper" style={tilt(-1.2, 80)}>
            <Tape tone="sage" className="-top-3 left-8 w-16" />
            <h3 className="font-hand text-3xl font-bold">stays with you</h3>
            <ul className="mt-4 space-y-3 text-[15px] text-ink/80">
              <li>The whole export file</li>
              <li>Every message you didn't pick</li>
              <li>The context we showed you while editing</li>
              <li>Your edits until you publish. Close the tab and they're gone.</li>
            </ul>
          </div>
          <div className="reveal piece relative rounded-2xl bg-butter p-7 shadow-paper" style={tilt(1.4, 160)}>
            <Tape tone="tomato" className="-top-3 right-8 w-16" rotate={6} />
            <h3 className="font-hand text-3xl font-bold">saved when you publish</h3>
            <ul className="mt-4 space-y-3 text-[15px] text-ink/85">
              <li>Only the cards you kept, as you left them</li>
              <li>Names you hid stay hidden, even in quiz answers</li>
              <li>Anyone with the link can open it, including people it's forwarded to</li>
              <li>Switch the link off any time and it stops working</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- CTA + footer */

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-8">
      <div className="reveal relative mx-auto max-w-xl">
        <div className="piece relative bg-butter px-8 py-12 text-center shadow-lift sm:px-14" style={tilt(-1.5)}>
          <Tape tone="sage" className="-top-3 left-1/2 w-24 -translate-x-1/2" rotate={2} />
          <p className="font-hand text-4xl font-bold leading-tight sm:text-5xl">ok, your turn.</p>
          <p className="mx-auto mt-3 max-w-sm text-ink/75">One chat. Takes about ten minutes. Costs nothing.</p>
          <Link to="/create" className="press mt-8 inline-flex h-13 items-center rounded-full bg-ink px-8 font-semibold text-board">
            Make them one
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-ink/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-ink/60 sm:flex-row sm:justify-between sm:px-8">
        <p>Chatwrap · free, made for year-end gifts</p>
        <p>Not affiliated with WhatsApp.</p>
      </div>
    </footer>
  );
}
