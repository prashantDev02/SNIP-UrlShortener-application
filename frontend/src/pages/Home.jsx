import SEO from "../components/SEO";
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";

export default function Home() {
  const [longUrl, setLongUrl] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setNeedsAuth(false);
    setShortUrl("");
    setCopied(false);

    try {
      const res = await api.post("/api/url", { url: longUrl });
      setShortUrl(res.data.shortUrl);
      setLongUrl("");
    } catch (err) {
      if (err.response?.status === 401) {
        setNeedsAuth(true);
        setError("Please log in to create short links.");
      } else {
        setError(
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy link. Please copy it manually.");
    }
  };

  return (
    <>
    <SEO />
    <section className="mx-auto max-w-5xl px-6 py-20 sm:py-24">

      <div className="mx-auto max-w-3xl text-center">
        <h1 className="mt-6 font-mono text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-6xl">
          Long links, <br className="hidden sm:block" />
          cut down to size.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate sm:text-lg">
          Turn long URLs into short, shareable links.
          Track clicks and manage all your links in one place.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-10 flex max-w-2xl flex-col gap-3 rounded-xl border border-line bg-white p-3 shadow-sm sm:flex-row"
      >
        <input
          type="url"
          required
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          placeholder="Paste your long URL here..."
          className="min-w-0 flex-1 rounded-lg bg-transparent px-4 py-3 text-sm text-ink outline-none placeholder:text-slate"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-ink px-7 py-3 text-sm font-mono text-paper transition hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating..." : "Shorten link →"}
        </button>
      </form>

      {error && (
        <p className="mx-auto mt-4 max-w-2xl text-sm text-red-600 dark:text-red-400">
          {error}{" "}
          {needsAuth && (
            <Link to="/login" className="font-medium text-cobalt underline">
              Log in →
            </Link>
          )}
        </p>
      )}

      {shortUrl && (
        <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-green-200 bg-green-50 p-5">
          <p className="mb-3 text-sm font-medium text-green-700">
            ✓ Your short link is ready!
          </p>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-sm font-medium text-ink underline decoration-green-400 underline-offset-4"
            >
              {shortUrl}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 rounded-lg border border-green-300 bg-white px-4 py-2 text-sm font-medium text-green-700 transition hover:bg-green-100"
            >
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-20 border-t border-line pt-12">
        <div className="mb-8 text-center">
          <h2 className="font-mono text-2xl font-semibold text-ink">
            Everything you need.
          </h2>
          <p className="mt-2 text-sm text-slate">
            Manage and track your links without any hassle.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <Feature
            number="01"
            title="No expiry"
            body="Your shortened links stay active and ready to share."
          />

          <Feature
            number="02"
            title="Click tracking"
            body="Keep track of how many times your links are opened."
          />

          <Feature
            number="03"
            title="Link history"
            body="Access all your created links from your dashboard."
          />
        </div>
      </div>
    </section>
    </>
  );
}

function Feature({ number, title, body }) {
  return (
    <div className="rounded-xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-md">
      <span className="text-sm font-medium text-cobalt">{number}</span>

      <h3 className="mt-4 font-mono text-base font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate">
        {body}
      </p>
    </div>
  );
}