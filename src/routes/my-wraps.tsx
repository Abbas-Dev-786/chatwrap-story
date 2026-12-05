import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { loadMyWraps, type SavedWrap } from "@/lib/my-wraps";

export const Route = createFileRoute("/my-wraps")({
  head: () => ({
    meta: [
      { title: "Your saved wraps · Chatwrap" },
      {
        name: "description",
        content: "Return to the private links for wraps saved in this browser.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Your saved wraps · Chatwrap" },
      {
        property: "og:description",
        content: "Return to the private links for wraps saved in this browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MyWraps,
});

function MyWraps() {
  const [wraps, setWraps] = useState<SavedWrap[] | null>(null);
  useEffect(() => {
    setWraps(loadMyWraps());
  }, []);
  return (
    <div className="dots min-h-screen bg-board text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-8">
        <h1 className="font-serif text-4xl font-bold text-foreground">Your saved wraps</h1>
        <p className="mt-3 text-muted-foreground">
          Private links kept in this browser. Keep a copy somewhere safe — clearing browser data
          removes this list.
        </p>
        {wraps === null && (
          <p role="status" className="mt-8 text-muted-foreground">
            Loading…
          </p>
        )}
        {wraps?.length === 0 && (
          <div className="mt-10 space-y-5">
            <p className="text-foreground">No wraps saved here yet.</p>
            <Button asChild className="rounded-full">
              <Link to="/create">Make a wrap</Link>
            </Button>
          </div>
        )}
        {wraps && wraps.length > 0 && (
          <ul className="mt-8 divide-y divide-border">
            {wraps.map((wrap) => (
              <li
                key={wrap.slug}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-xl font-semibold text-foreground">
                    {wrap.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {Number.isNaN(Date.parse(wrap.createdAt))
                      ? "Saved in this browser"
                      : new Date(wrap.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Button asChild variant="outline" className="rounded-full">
                  <a href={`/manage/${wrap.slug}#${wrap.token}`}>Manage wrap</a>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
