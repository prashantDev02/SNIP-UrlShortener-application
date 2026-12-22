import { Link } from "react-router-dom";
import SEO from "../components/SEO";

export default function NotFound() {
  return (
    <>
      <SEO title="Page Not Found — SNIP" />
      <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-24 text-center text-ink">
        <span className="font-mono text-sm font-medium text-cobalt">404</span>
        <h1 className="mt-3 font-mono text-3xl font-semibold sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-slate">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-8 rounded-lg bg-ink px-7 py-3 font-mono text-sm text-paper transition hover:bg-cobalt">
          Back to home →
        </Link>
      </section>
    </>
  );
}
