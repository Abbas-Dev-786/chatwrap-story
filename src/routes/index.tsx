import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Lock, MessageCircle, Share2, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { WrapPlayer } from "@/components/wrap/WrapPlayer";
import { exampleWrap } from "@/lib/example-wrap";
import { SECTION_LABELS, SECTION_ORDER } from "@/lib/wrap-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chatwrap — turn a year of WhatsApp messages into a story" },
      { name: "description", content: "Free tool that finds the moments in your WhatsApp chat and turns them into a shareable wrap and quiz." },
      { property: "og:title", content: "Chatwrap — your year in messages" },
      { property: "og:description", content: "Find the moments, pick your favourites, share the link. Free." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const wrap = useMemo(() => exampleWrap(), []);
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground">
              <Sparkles className="size-4 text-accent" /> Free · your 2026 recap
            </p>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] text-foreground md:text-7xl">
              Your year, told by your <em className="text-accent not-italic">chats</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Bring one WhatsApp conversation. Chatwrap finds the plans, inside jokes and small kindnesses, you choose
              what to keep, and anyone with the link can relive it and play the quiz.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/create"
                className="rounded-full bg-primary px-6 py-3.5 font-medium text-primary-foreground hover:bg-primary/90"
              >
                Make your wrap — free
              </Link>
              <a href="#example" className="rounded-full border border-border px-6 py-3.5 font-medium text-foreground hover:bg-secondary">
                See an example
              </a>
            </div>
          </div>
          <div id="example" className="mx-auto w-full max-w-sm">
            <WrapPlayer wrap={wrap} className="h-[640px] shadow-2xl" />
            <p className="mt-3 text-center text-sm text-muted-foreground">A fictional example. Try the quiz.</p>
          </div>
        </section>

        <section className="border-y border-border bg-card">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
            <Step icon={<MessageCircle />} title="1. Export one chat">
              In WhatsApp, open the chat → ⋮ or the name → <b>Export chat</b> → <b>Without media</b>. You'll get a .txt file
              (or a .zip — unzip it first).
            </Step>
            <Step icon={<Sparkles />} title="2. Pick the moments">
              We suggest cards in six sections. Read where each came from, edit captions, hide names, remove anything.
            </Step>
            <Step icon={<Share2 />} title="3. Share a link">
              Publish when you're happy. Anyone with the link can open it on their phone — no account needed.
            </Step>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl text-foreground">What's in a wrap</h2>
              <ol className="mt-6 space-y-2 text-lg text-foreground">
                {SECTION_ORDER.map((k, i) => (
                  <li key={k} className="flex gap-3">
                    <span className="w-6 text-accent tabular-nums">{i + 1}</span>
                    {SECTION_LABELS[k]}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-muted-foreground">Quiet chats may get fewer sections — we skip what we can't back up with real messages.</p>
            </div>
            <div className="rounded-3xl bg-secondary p-8">
              <Lock className="text-accent" />
              <h2 className="mt-3 font-display text-3xl text-foreground">What happens to your messages</h2>
              <ul className="mt-4 space-y-3 text-foreground/85">
                <li>Your chat file is read inside this browser tab. It is never uploaded.</li>
                <li>Nothing is saved while you explore and edit — close the tab and it's gone.</li>
                <li>Only when you press <b>Publish</b> do we store the cards you approved. The full chat never leaves your device.</li>
                <li>Anyone who has (or is forwarded) the link can view the wrap. You can turn the link off any time.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        Chatwrap is free. Not affiliated with WhatsApp.
      </footer>
    </div>
  );
}

function Step({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="inline-flex size-11 items-center justify-center rounded-full bg-accent/20 text-accent">{icon}</div>
      <h3 className="mt-4 font-display text-2xl text-foreground">{title}</h3>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}
