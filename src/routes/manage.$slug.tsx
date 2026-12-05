import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/wrap/SiteHeader";
import { CaptionWorkshop } from "@/components/wrap/CaptionWorkshop";
import { GiftActions } from "@/components/wrap/GiftActions";
import { giftCardFields, giftUrl, type GiftCardFields } from "@/lib/gift-share";
import { getManagedWrap, getWrap, setWrapDisabled } from "@/lib/wraps.functions";

export const Route = createFileRoute("/manage/$slug")({
  head: () => ({
    meta: [
      { title: "Manage your wrap · Chatwrap" },
      { name: "description", content: "Copy or turn off your wrap's link." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Manage your wrap · Chatwrap" },
      { property: "og:description", content: "Copy or turn off your wrap's link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManagePage,
});

type ManageState = { title: string; disabled: boolean } | "missing" | "error" | null;

function ManagePage() {
  const { slug } = Route.useParams();
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<ManageState>(null);
  const [retry, setRetry] = useState(0);
  const fetchFn = useServerFn(getManagedWrap);
  const setFn = useServerFn(setWrapDisabled);
  const viewFn = useServerFn(getWrap);
  const [gift, setGift] = useState<GiftCardFields | null>(null);
  const live = state && typeof state === "object" && !state.disabled;
  useEffect(() => {
    if (!live) return;
    let on = true;
    const url = giftUrl(window.location.origin, slug);
    viewFn({ data: { slug } })
      .then((w) => on && setGift(giftCardFields(w, url)))
      .catch(() => on && setGift(null));
    return () => {
      on = false;
    };
  }, [live, slug, viewFn]);

  useEffect(() => {
    let active = true;
    const load = () => {
      const t = window.location.hash.slice(1);
      setToken(t);
      setState(null);
      if (!t) {
        setState("missing");
        return;
      }
      fetchFn({ data: { slug, token: t } })
        .then((result) => {
          if (active && window.location.hash.slice(1) === t)
            setState(result.found ? { title: result.title, disabled: result.disabled } : "missing");
        })
        .catch(() => {
          if (active && window.location.hash.slice(1) === t) setState("error");
        });
    };
    load();
    window.addEventListener("hashchange", load);
    return () => {
      active = false;
      window.removeEventListener("hashchange", load);
    };
  }, [slug, fetchFn, retry]);

  const toggle = useMutation({
    mutationFn: (disabled: boolean) => setFn({ data: { slug, token: token ?? "", disabled } }),
    onSuccess: (result) => {
      setState((current) =>
        current && typeof current === "object"
          ? { ...current, disabled: result.disabled }
          : current,
      );
      toast.success(result.disabled ? "Link turned off" : "Link turned back on");
    },
    onError: () => toast.error("Couldn't update the link. Try again."),
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/w/${slug}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy automatically. Open the wrap and copy its address instead.");
    }
  };

  return (
    <div className="dots min-h-screen bg-board text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-5 py-10">
        {state === null && (
          <p role="status" className="text-muted-foreground">
            Loading…
          </p>
        )}
        {state === "missing" && (
          <p className="text-foreground">
            This management link isn't valid. Use the full private link you saved when you
            published.
          </p>
        )}
        {state === "error" && (
          <div className="space-y-4">
            <p role="alert" className="text-foreground">
              We couldn't load your wrap right now. Your private link may still be valid.
            </p>
            <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
              Try again
            </Button>
          </div>
        )}
        {state && typeof state === "object" && (
          <>
            <h1 className="break-words text-3xl font-bold text-foreground">{state.title}</h1>
            <p className="mt-2 text-muted-foreground">
              {state.disabled
                ? "The link is off. New visitors can't open it."
                : "The link is on. Anyone who has it can view the wrap."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!state.disabled && (
                <>
                  <Button onClick={copy} className="rounded-full">
                    Copy share link
                  </Button>
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to="/w/$slug" params={{ slug }}>
                      Open wrap
                    </Link>
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate(!state.disabled)}
                className="rounded-full border-destructive/50 text-destructive"
              >
                {toggle.isPending
                  ? "Updating…"
                  : state.disabled
                    ? "Turn link back on"
                    : "Turn link off"}
              </Button>
            </div>
            {!state.disabled && gift && (
              <div className="mt-8">
                <h2 className="mb-3 text-xl font-bold text-foreground">Give it again</h2>
                <GiftActions gift={gift} />
              </div>
            )}
            {token && <CaptionWorkshop key={`${slug}-${token}`} slug={slug} token={token} />}
          </>
        )}
      </main>
    </div>
  );
}
