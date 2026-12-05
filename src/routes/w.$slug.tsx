import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { WrapPlayer } from "@/components/wrap/WrapPlayer";
import { getWrap } from "@/lib/wraps.functions";

const wrapQuery = (slug: string) =>
  queryOptions({
    queryKey: ["wrap", slug],
    queryFn: () => getWrap({ data: { slug } }),
    staleTime: 0,
    retry: false,
  });

export const Route = createFileRoute("/w/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(wrapQuery(params.slug)),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.title} · Chatwrap` : "Chatwrap" },
      { name: "description", content: "Someone made you a wrap of your year in messages." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: loaderData ? loaderData.title : "A Chatwrap for you" },
      { property: "og:description", content: "Someone made you a wrap of your year in messages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WrapPage,
  notFoundComponent: Unavailable,
  errorComponent: ({ reset }: ErrorComponentProps) => (
    <Shell>
      <p className="text-stage-foreground">This wrap didn't load.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-full bg-accent px-5 py-2 text-accent-foreground"
      >
        Try again
      </button>
    </Shell>
  ),
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stage p-6 text-center">
      {children}
    </div>
  );
}

function Unavailable() {
  return (
    <Shell>
      <h1 className="text-4xl font-bold tracking-[-0.02em] text-stage-foreground">
        This wrap isn't available
      </h1>
      <p className="mt-3 text-stage-foreground/70">
        The link may be wrong, or its creator turned it off.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-full bg-accent px-5 py-3 font-medium text-accent-foreground"
      >
        Make your own wrap
      </Link>
    </Shell>
  );
}

function WrapPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(wrapQuery(slug));
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stage sm:bg-background sm:p-6">
      <WrapPlayer
        wrap={data}
        className="h-[100dvh] w-full rounded-none sm:h-[720px] sm:max-w-md sm:rounded-[2rem] sm:shadow-2xl"
      />
      <Link to="/" className="hidden py-4 text-sm text-muted-foreground sm:block">
        Made with chatwrap — make your own, free
      </Link>
    </div>
  );
}
