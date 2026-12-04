import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { getManagedWrap, setWrapDisabled } from "@/lib/wraps.functions";

export const Route = createFileRoute("/manage/$slug")({
  head: () => ({
    meta: [
      { title: "Manage your wrap · Chatwrap" },
      { name: "description", content: "Copy or turn off your wrap's link." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Manage your wrap" },
      { property: "og:description", content: "Copy or turn off your wrap's link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManagePage,
});

function ManagePage() {
  const { slug } = Route.useParams();
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<{ title: string; disabled: boolean } | "missing" | null>(null);
  const fetchFn = useServerFn(getManagedWrap);
  const setFn = useServerFn(setWrapDisabled);

  useEffect(() => {
    const t = window.location.hash.slice(1);
    setToken(t);
    if (!t) return setState("missing");
    fetchFn({ data: { slug, token: t } })
      .then((r) => setState(r.found ? { title: r.title, disabled: r.disabled } : "missing"))
      .catch(() => setState("missing"));
  }, [slug, fetchFn]);

  const toggle = useMutation({
    mutationFn: (disabled: boolean) => setFn({ data: { slug, token: token ?? "", disabled } }),
    onSuccess: (r) => {
      setState((s) => (s && s !== "missing" ? { ...s, disabled: r.disabled } : s));
      toast.success(r.disabled ? "Link turned off" : "Link turned back on");
    },
    onError: () => toast.error("Couldn't update the link. Try again."),
  });

  const viewUrl = typeof window !== "undefined" ? `${window.location.origin}/w/${slug}` : "";

  return (
    <div className="dots min-h-screen bg-board text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-5 py-10">
        {state === null && <p className="text-muted-foreground">Loading…</p>}
        {state === "missing" && (
          <p className="text-foreground">This management link isn't valid. Use the full link you saved when you published.</p>
        )}
        {state && state !== "missing" && (
          <div className="rounded-3xl bg-paper shadow-paper p-8">
            <h1 className="text-3xl font-bold tracking-[-0.02em] text-foreground">{state.title}</h1>
            <p className="mt-2 text-muted-foreground">
              {state.disabled ? "The link is off. Nobody can open it." : "The link is on. Anyone who has it can view the wrap."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!state.disabled && (
                <>
                  <button
                    type="button"
                    className="press rounded-full bg-primary px-5 py-2.5 text-primary-foreground"
                    onClick={() => navigator.clipboard.writeText(viewUrl).then(() => toast.success("Link copied"))}
                  >
                    Copy share link
                  </button>
                  <Link to="/w/$slug" params={{ slug }} className="rounded-full border border-border px-5 py-2.5 text-foreground">
                    Open wrap
                  </Link>
                </>
              )}
              <button
                type="button"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate(!state.disabled)}
                className="rounded-full border border-destructive/50 px-5 py-2.5 text-destructive disabled:opacity-50"
              >
                {state.disabled ? "Turn link back on" : "Turn link off"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
