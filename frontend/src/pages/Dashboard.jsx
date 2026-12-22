import { useCallback, useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import SEO from "../components/SEO";

export default function Dashboard() {
  const { user } = useAuth();

  const [url, setUrl] = useState("");
  const [links, setLinks] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [copied, setCopied] = useState(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUrls, setTotalUrls] = useState(0);
  const [totalClicks, setTotalClicks] = useState(0);

  const [analytics, setAnalytics] = useState(null);
  const [selectedLink, setSelectedLink] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const limit = 5;

  const load = useCallback(async (pageNo = 1, searchTerm = "") => {
    setFetching(true);

    try {
      const res = await api.get("/api/url", {
        params: {
          page: pageNo,
          limit,
          search: searchTerm,
        },
      });

      setLinks(res.data.urls);
      setTotalPages(Math.max(1, res.data.totalPages || 1));
      setTotalUrls(res.data.totalUrls || 0);
      setTotalClicks(
        typeof res.data.totalClicks === "number"
          ? res.data.totalClicks
          : (res.data.urls || []).reduce(
              (sum, link) => sum + (link.totalClicked || 0),
              0
            )
      );
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your links");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      load(page, search);
    }, 300);

    return () => clearTimeout(timer);
  }, [page, search, load]);

  const create = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/api/url", { url });

      setUrl("");
      if (page === 1 && search === "") {
        await load(1, "");
      } else {
        setSearch("");
        setPage(1);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this link?"
    );

    if (!confirmDelete) return;

    setError("");
    setDeleting(id);

    try {
      await api.delete(`/api/url/${id}`);

      if (links.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await load(page, search);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete URL");
    } finally {
      setDeleting(null);
    }
  };

  const copyLink = async (link, id) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Unable to copy link");
    }
  };

  const openAnalytics = async (link) => {
    setSelectedLink(link);
    setAnalytics(null);
    setAnalyticsLoading(true);

    try {
      const shortId = link.shortId || link.shortUrl.split("/").pop();
      const res = await api.get(`/api/url/analytics/${shortId}`);
      setAnalytics(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load analytics");
      setSelectedLink(null);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const maxClicks = Math.max(
    ...(analytics?.dailyClicks || []).map((item) => item.clicks),
    1
  );

  return (
    <>
      <SEO title="Dashboard — SNIP" description="Manage and track all your shortened links on SNIP." />
      <section className="mx-auto max-w-5xl space-y-8 px-6 py-12 text-ink">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {user?.name}</h1>
          <p className="mt-2 text-sm text-slate">
            Manage and track all your shortened links.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-slate">Total links</p>
            <h2 className="mt-2 text-3xl font-semibold">{totalUrls}</h2>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-slate">Total clicks</p>
            <h2 className="mt-2 text-3xl font-semibold">{totalClicks}</h2>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white p-6">
          <h2 className="mb-4 font-semibold">Create a new short link</h2>

          <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste your long URL here..."
              required
              className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-cobalt"
            />

            <button
              disabled={loading}
              className="rounded-lg bg-ink px-7 py-3 text-sm font-mono text-paper transition hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Creating..." : "Shorten link"}
            </button>
          </form>
        </div>

        {error && (
          <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div>
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Your Links</h2>
              <p className="mt-1 text-sm text-slate">{totalUrls} links created</p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search your links..."
              className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink outline-none focus:border-cobalt sm:max-w-xs"
            />
          </div>

          {fetching ? (
            <p className="py-10 text-center text-sm text-slate">
              Loading your links...
            </p>
          ) : links.length === 0 ? (
            <div className="rounded-xl border border-line bg-white p-10 text-center">
              <h3 className="font-medium text-ink">
                {search ? "No matching links found" : "No links yet"}
              </h3>
              <p className="mt-2 text-sm text-slate">
                {search
                  ? "Try searching with another URL."
                  : "Create your first short link to get started."}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {links.map((l) => (
                  <div
                    key={l._id}
                    className="rounded-xl border border-line bg-white p-5 transition hover:shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm text-slate">{l.redirectURL}</p>
                      {l.isActive === false && (
                        <span className="shrink-0 rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-600 dark:text-red-400">
                          Disabled
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <a
                          href={l.shortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all text-sm font-medium text-cobalt hover:underline">
                          {l.shortUrl}
                        </a>

                        <p className="mt-2 text-xs text-slate">
                          {l.totalClicked || 0} clicks
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => openAnalytics(l)}
                          className="rounded-lg border border-blue-200 px-3 py-2 text-sm text-cobalt transition hover:bg-blue-50 dark:border-cobalt/40 dark:hover:bg-cobalt/10">
                          Analytics
                        </button>

                        <button
                          onClick={() => copyLink(l.shortUrl, l._id)}
                          className="rounded-lg border border-line px-3 py-2 text-sm text-ink transition hover:bg-paper">
                          {copied === l._id ? "Copied ✓" : "Copy"}
                        </button>

                        <button
                          onClick={() => remove(l._id)}
                          disabled={deleting === l._id}
                          className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10">
                          {deleting === l._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between rounded-xl border border-line bg-white p-4">
                <button
                  onClick={() => setPage((prev) => prev - 1)}
                  disabled={page === 1}
                  className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
                  Previous
                </button>

                <span className="text-sm text-slate">
                  Page {page} of {totalPages}
                </span>

                <button
                  onClick={() => setPage((prev) => prev + 1)}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
                  Next
                </button>
              </div>
            </>
          )}
        </div>

        {/* Analytics Modal */}
        {selectedLink && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">URL Analytics</h2>
                  <p className="mt-1 break-all text-xs text-slate">
                    {selectedLink.shortUrl}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedLink(null)}
                  className="rounded-lg px-3 py-2 text-xl text-slate transition hover:bg-paper"
                  aria-label="Close analytics">
                  &times;
                </button>
              </div>

              {analyticsLoading ? (
                <p className="py-12 text-center text-sm text-slate">
                  Loading analytics...
                </p>
              ) : (
                analytics && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-paper p-4">
                        <p className="text-sm text-slate">Total clicks</p>
                        <h3 className="mt-2 text-3xl font-semibold">
                          {analytics.totalClicks}
                        </h3>
                      </div>

                      <div className="rounded-xl bg-paper p-4">
                        <p className="text-sm text-slate">Today's clicks</p>
                        <h3 className="mt-2 text-3xl font-semibold">
                          {analytics.todayClicks}
                        </h3>
                      </div>
                    </div>

                    <div className="mt-6 rounded-xl border border-line p-4">
                      <h3 className="mb-4 font-semibold">Daily Clicks</h3>

                      {analytics.dailyClicks.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate">
                          No click activity yet.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {analytics.dailyClicks.map((item) => (
                            <div key={item.date}>
                              <div className="mb-1 flex justify-between text-xs">
                                <span className="text-slate">{item.date}</span>
                                <span className="font-medium">{item.clicks}</span>
                              </div>

                              <div className="h-3 overflow-hidden rounded-full bg-paper">
                                <div
                                  className="h-full rounded-full bg-cobalt"
                                  style={{
                                    width: `${(item.clicks / maxClicks) * 100}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6">
                      <h3 className="mb-3 font-semibold">Recent Activity</h3>

                      {analytics.recentActivity.length === 0 ? (
                        <p className="text-sm text-slate">No recent visits.</p>
                      ) : (
                        <div className="space-y-2">
                          {analytics.recentActivity.map((visit, index) => (
                            <div
                              key={visit._id || index}
                              className="flex items-center justify-between rounded-lg bg-paper px-4 py-3">
                              <span className="text-sm text-ink">
                                Visit {index + 1}
                              </span>

                              <span className="text-xs text-slate">
                                {new Date(visit.timestamp).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 border-t border-line pt-4">
                      <p className="text-xs text-slate">
                        Last visit:{" "}
                        {analytics.lastVisit
                          ? new Date(analytics.lastVisit).toLocaleString()
                          : "No visits yet"}
                      </p>
                    </div>
                  </>
                )
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
