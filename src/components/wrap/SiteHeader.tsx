import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
      <Link to="/" className="font-display text-2xl font-bold text-foreground">
        chatwrap<span className="text-accent">.</span>
      </Link>
      <Link
        to="/create"
        className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Make a wrap
      </Link>
    </header>
  );
}
