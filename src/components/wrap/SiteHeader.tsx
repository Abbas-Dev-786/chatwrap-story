import { Link } from "@tanstack/react-router";
import { Brand } from "./Scrap";

export function SiteHeader({ landing = false }: { landing?: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
      <Link to="/" aria-label="Chatwrap home">
        <Brand />
      </Link>
      <nav className="flex items-center gap-6 text-sm font-medium text-ink">
        <Link
          to="/my-wraps"
          className="underline-offset-4 decoration-butter decoration-4 hover:underline"
        >
          My wraps
        </Link>
        {landing ? (
          <>
            <a
              href="#example"
              className="hidden underline-offset-4 decoration-butter decoration-4 hover:underline sm:inline"
            >
              See an example
            </a>
            <a
              href="#privacy"
              className="hidden underline-offset-4 decoration-butter decoration-4 hover:underline md:inline"
            >
              How your chat stays private
            </a>
            <Link to="/create" className="press rounded-full bg-ink px-4 py-2 text-board sm:hidden">
              Make yours
            </Link>
          </>
        ) : (
          <Link
            to="/"
            className="underline-offset-4 decoration-butter decoration-4 hover:underline"
          >
            ← Back to the board
          </Link>
        )}
      </nav>
    </header>
  );
}
