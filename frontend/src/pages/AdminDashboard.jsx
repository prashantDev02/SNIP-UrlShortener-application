import { useCallback, useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import SEO from "../components/SEO";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "urls", label: "All Links" },
];

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(null);

  // Overview state
  const [stats, setStats] = useState(null);
  const [topUrls, setTopUrls] = useState([]);
  const [dailyUrls, setDailyUrls] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);

  // Users state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [userVerifiedFilter, setUserVerifiedFilter] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userBusyId, setUserBusyId] = useState(null);

  // URLs state
  const [urls, setUrls] = useState([]);
  const [urlSearch, setUrlSearch] = useState("");
  const [urlStatusFilter, setUrlStatusFilter] = useState("all");
  const [urlSort, setUrlSort] = useState("newest");
  const [urlPage, setUrlPage] = useState(1);
  const [urlTotalPages, setUrlTotalPages] = useState(1);
  const [urlTotal, setUrlTotal] = useState(0);
  const [urlsLoading, setUrlsLoading] = useState(false);
  const [urlBusyId, setUrlBusyId] = useState(null);

  // Analytics modal state
  const [selectedLink, setSelectedLink] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await api.get("/api/admin/stats");
      setStats(res.data.stats);
      setTopUrls(res.data.topUrls || []);
      setDailyUrls(res.data.dailyUrls || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load admin overview");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(
    async (pageNo = 1, search = "", role = "", verified = "") => {
      setUsersLoading(true);
      try {
        const res = await api.get("/api/admin/users", {
          params: {
            page: pageNo,
            limit: 10,
            search: search || undefined,
            role: role || undefined,
            verified: verified || undefined,
          },
        });
        setUsers(res.data.users || []);
        setUserTotalPages(Math.max(1, res.data.totalPages || 1));
        setUserTotal(res.data.totalUsers || 0);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Could not load users");
      } finally {
        setUsersLoading(false);
      }
    },
    []
  );

  const loadUrls = useCallback(
    async (pageNo = 1, search = "", status = "all", sort = "newest") => {
      setUrlsLoading(true);
      try {
        const res = await api.get("/api/admin/urls", {
          params: {
            page: pageNo,
            limit: 10,
            search: search || undefined,
            status,
            sort,
          },
        });
        setUrls(res.data.urls || []);
        setUrlTotalPages(Math.max(1, res.data.totalPages || 1));
        setUrlTotal(res.data.totalUrls || 0);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Could not load links");
      } finally {
        setUrlsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (activeTab !== "overview") return;
    const timer = setTimeout(() => {
      loadStats();
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTab, loadStats]);

  useEffect(() => {
    if (activeTab !== "users") return;
    const timer = setTimeout(() => {
      loadUsers(userPage, userSearch, userRoleFilter, userVerifiedFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeTab, userPage, userSearch, userRoleFilter, userVerifiedFilter, loadUsers]);

  useEffect(() => {
    if (activeTab !== "urls") return;
    const timer = setTimeout(() => {
      loadUrls(urlPage, urlSearch, urlStatusFilter, urlSort);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeTab, urlPage, urlSearch, urlStatusFilter, urlSort, loadUrls]);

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

  const toggleUserRole = async (target) => {
    const nextRole = target.role === "ADMIN" ? "NORMAL" : "ADMIN";
    const ok = window.confirm(
      `Change ${target.name}'s role to ${nextRole}?`
    );
    if (!ok) return;

    setUserBusyId(target._id);
    setError("");
    try {
      const res = await api.patch(`/api/admin/users/${target._id}/role`, {
        role: nextRole,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === target._id ? { ...u, role: nextRole } : u))
      );
      showNotice(res.data.message || `Updated role to ${nextRole}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update user role");
    } finally {
      setUserBusyId(null);
    }
  };

  const toggleUserVerification = async (target) => {
    const nextVerified = !target.isVerified;
    setUserBusyId(target._id);
    setError("");
    try {
      const res = await api.patch(`/api/admin/users/${target._id}/verify`, {
        isVerified: nextVerified,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === target._id ? { ...u, isVerified: nextVerified } : u
        )
      );
      showNotice(res.data.message || "Updated verification status");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update verification status"
      );
    } finally {
      setUserBusyId(null);
    }
  };

  const removeUser = async (target) => {
    const ok = window.confirm(
      `Delete ${target.name} (${target.email}) and all ${target.urlCount || 0} of their links? This cannot be undone.`
    );
    if (!ok) return;

    setUserBusyId(target._id);
    setError("");
    try {
      const res = await api.delete(`/api/admin/users/${target._id}`);
      showNotice(res.data.message || "User deleted");
      if (users.length === 1 && userPage > 1) {
        setUserPage(userPage - 1);
      } else {
        await loadUsers(userPage, userSearch, userRoleFilter, userVerifiedFilter);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete user");
    } finally {
      setUserBusyId(null);
    }
  };

  const toggleUrlStatus = async (link) => {
    const nextActive = link.isActive === false;
    setUrlBusyId(link._id);
    setError("");
    try {
      const res = await api.patch(`/api/admin/urls/${link._id}/status`, {
        isActive: nextActive,
      });
      setUrls((prev) =>
        prev.map((u) => (u._id === link._id ? { ...u, isActive: nextActive } : u))
      );
      setTopUrls((prev) =>
        prev.map((u) => (u._id === link._id ? { ...u, isActive: nextActive } : u))
      );
      showNotice(res.data.message || (nextActive ? "Link enabled" : "Link disabled"));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update link status");
    } finally {
      setUrlBusyId(null);
    }
  };

  const removeUrl = async (link) => {
    const ok = window.confirm(
      `Delete short link ${link.shortId}? This cannot be undone.`
    );
    if (!ok) return;

    setUrlBusyId(link._id);
    setError("");
    try {
      await api.delete(`/api/admin/urls/${link._id}`);
      showNotice("Link deleted");
      if (activeTab === "overview") {
        await loadStats();
      } else if (urls.length === 1 && urlPage > 1) {
        setUrlPage(urlPage - 1);
      } else {
        await loadUrls(urlPage, urlSearch, urlStatusFilter, urlSort);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete link");
    } finally {
      setUrlBusyId(null);
    }
  };

  const maxDaily = Math.max(...dailyUrls.map((d) => d.count), 1);
  const maxAnalyticsClicks = Math.max(
    ...(analytics?.dailyClicks || []).map((item) => item.clicks),
    1
  );

  const isSelf = (id) =>
    String(id) === String(currentUser?._id || currentUser?.id);

  return (
    <>
      <SEO
        title="Admin Dashboard — SNIP"
        description="Platform overview, user management, and link moderation for SNIP."
      />
      <section className="mx-auto max-w-6xl space-y-8 px-6 py-12 text-ink">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
              Admin Panel
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Platform Dashboard</h1>
            <p className="mt-2 text-sm text-slate">
              Monitor usage, manage users, and moderate shortened links.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 rounded-xl border border-line bg-white p-1.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setError("");
                  setActiveTab(tab.id);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-ink text-paper"
                    : "text-slate hover:bg-paper hover:text-ink"
                }`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <p className="rounded-lg border border-green-200 bg-green-500/10 p-3 text-sm text-green-600 dark:border-green-500/30 dark:text-green-400">
            {notice}
          </p>
        )}

        {error && (
          <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        {/* ==================== OVERVIEW TAB ==================== */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {statsLoading ? (
              <p className="py-12 text-center text-sm text-slate">
                Loading platform stats...
              </p>
            ) : (
              stats && (
                <>
                  {/* KPI Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      label="Total users"
                      value={stats.totalUsers}
                      hint={`${stats.verifiedUsers} verified · +${stats.usersToday} today`}
                    />
                    <StatCard
                      label="Total links"
                      value={stats.totalUrls}
                      hint={`${stats.activeUrls} active · +${stats.urlsToday} today`}
                    />
                    <StatCard
                      label="Total clicks"
                      value={stats.totalClicks}
                      hint="Across all shortened links"
                    />
                    <StatCard
                      label="Disabled links"
                      value={stats.disabledUrls}
                      hint={`${stats.adminCount} admin account(s)`}
                    />
                  </div>

                  {/* 7-day chart */}
                  <div className="rounded-xl border border-line bg-white p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <h2 className="font-semibold">Links created (last 7 days)</h2>
                        <p className="mt-1 text-xs text-slate">
                          Daily new short links generated across all users
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadStats}
                        className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink transition hover:bg-paper">
                        Refresh
                      </button>
                    </div>

                    <div className="space-y-3">
                      {dailyUrls.map((item) => (
                        <div key={item.date}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="font-mono text-slate">{item.date}</span>
                            <span className="font-medium">{item.count}</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-paper">
                            <div
                              className="h-full rounded-full bg-cobalt transition-all"
                              style={{
                                width: `${(item.count / maxDaily) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Links */}
                  <div className="rounded-xl border border-line bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-semibold">Top Performing Links</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("urls")}
                        className="text-xs font-medium text-cobalt hover:underline">
                        View all links →
                      </button>
                    </div>

                    {topUrls.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate">
                        No links created yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {topUrls.map((l) => (
                          <div
                            key={l._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-paper p-4 sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <a
                                  href={l.shortUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all text-sm font-medium text-cobalt hover:underline">
                                  {l.shortUrl}
                                </a>
                                {l.isActive === false && (
                                  <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                                    Disabled
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-xs text-slate">
                                {l.redirectURL}
                              </p>
                              <p className="mt-1 text-xs text-slate">
                                By {l.createdBy?.name || "Unknown"} ·{" "}
                                <span className="font-medium text-ink">
                                  {l.totalClicked} clicks
                                </span>
                              </p>
                            </div>

                            <div className="flex shrink-0 flex-wrap gap-2">
                              <button
                                onClick={() => openAnalytics(l)}
                                className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs text-cobalt transition hover:bg-blue-50 dark:border-cobalt/40 dark:hover:bg-cobalt/10">
                                Analytics
                              </button>
                              <button
                                onClick={() => copyLink(l.shortUrl, l._id)}
                                className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs text-ink transition hover:bg-paper">
                                {copied === l._id ? "Copied ✓" : "Copy"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        )}

        {/* ==================== USERS TAB ==================== */}
        {activeTab === "users" && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate">{userTotal} user(s) found</p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Search name or email..."
                  className="rounded-lg border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-cobalt"
                />

                <select
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value);
                    setUserPage(1);
                  }}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cobalt">
                  <option value="">All roles</option>
                  <option value="ADMIN">Admin</option>
                  <option value="NORMAL">Normal</option>
                </select>

                <select
                  value={userVerifiedFilter}
                  onChange={(e) => {
                    setUserVerifiedFilter(e.target.value);
                    setUserPage(1);
                  }}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cobalt">
                  <option value="">All statuses</option>
                  <option value="true">Verified</option>
                  <option value="false">Unverified</option>
                </select>
              </div>
            </div>

            {usersLoading ? (
              <p className="py-10 text-center text-sm text-slate">
                Loading users...
              </p>
            ) : users.length === 0 ? (
              <div className="rounded-xl border border-line bg-white p-10 text-center">
                <p className="text-sm text-slate">No matching users found.</p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {users.map((u) => {
                    const self = isSelf(u._id);
                    const busy = userBusyId === u._id;
                    return (
                      <div
                        key={u._id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-white p-5 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-ink">{u.name}</span>
                            {self && (
                              <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-slate">
                                You
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                u.role === "ADMIN"
                                  ? "bg-amber/15 text-amber"
                                  : "bg-paper text-slate"
                              }`}>
                              {u.role}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                u.isVerified
                                  ? "bg-green-500/10 text-green-600 dark:text-green-400"
                                  : "bg-red-500/10 text-red-600 dark:text-red-400"
                              }`}>
                              {u.isVerified ? "Verified" : "Unverified"}
                            </span>
                          </div>
                          <p className="mt-1 break-all text-sm text-slate">
                            {u.email}
                          </p>
                          <p className="mt-2 text-xs text-slate">
                            {u.urlCount || 0} links · {u.totalClicks || 0} clicks ·
                            Joined {new Date(u.createdAt).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={self || busy}
                            onClick={() => toggleUserRole(u)}
                            className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs text-cobalt transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-cobalt/40 dark:hover:bg-cobalt/10">
                            {u.role === "ADMIN" ? "Make Normal" : "Make Admin"}
                          </button>

                          <button
                            type="button"
                            disabled={self || busy}
                            onClick={() => toggleUserVerification(u)}
                            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
                            {u.isVerified ? "Unverify" : "Verify"}
                          </button>

                          <button
                            type="button"
                            disabled={self || busy}
                            onClick={() => removeUser(u)}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10">
                            {busy ? "Working..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  page={userPage}
                  totalPages={userTotalPages}
                  onPrev={() => setUserPage((p) => p - 1)}
                  onNext={() => setUserPage((p) => p + 1)}
                />
              </>
            )}
          </div>
        )}

        {/* ==================== ALL LINKS TAB ==================== */}
        {activeTab === "urls" && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate">{urlTotal} link(s) found</p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="search"
                  value={urlSearch}
                  onChange={(e) => {
                    setUrlSearch(e.target.value);
                    setUrlPage(1);
                  }}
                  placeholder="Search URL, short ID, or owner..."
                  className="rounded-lg border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-cobalt"
                />

                <select
                  value={urlStatusFilter}
                  onChange={(e) => {
                    setUrlStatusFilter(e.target.value);
                    setUrlPage(1);
                  }}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cobalt">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="disabled">Disabled</option>
                </select>

                <select
                  value={urlSort}
                  onChange={(e) => {
                    setUrlSort(e.target.value);
                    setUrlPage(1);
                  }}
                  className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cobalt">
                  <option value="newest">Newest first</option>
                  <option value="clicks">Most clicked</option>
                </select>
              </div>
            </div>

            {urlsLoading ? (
              <p className="py-10 text-center text-sm text-slate">
                Loading links...
              </p>
            ) : urls.length === 0 ? (
              <div className="rounded-xl border border-line bg-white p-10 text-center">
                <p className="text-sm text-slate">No matching links found.</p>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {urls.map((l) => {
                    const busy = urlBusyId === l._id;
                    return (
                      <div
                        key={l._id}
                        className="rounded-xl border border-line bg-white p-5 transition hover:shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm text-slate">
                            {l.redirectURL}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              l.isActive === false
                                ? "bg-red-500/10 text-red-600 dark:text-red-400"
                                : "bg-green-500/10 text-green-600 dark:text-green-400"
                            }`}>
                            {l.isActive === false ? "Disabled" : "Active"}
                          </span>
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
                              {l.totalClicked || 0} clicks · Owner:{" "}
                              <span className="text-ink">
                                {l.createdBy?.name || "Deleted user"}
                              </span>
                              {l.createdBy?.email ? ` (${l.createdBy.email})` : ""}
                              {" · "}
                              {new Date(l.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openAnalytics(l)}
                              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs text-cobalt transition hover:bg-blue-50 dark:border-cobalt/40 dark:hover:bg-cobalt/10">
                              Analytics
                            </button>

                            <button
                              type="button"
                              onClick={() => copyLink(l.shortUrl, l._id)}
                              className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink transition hover:bg-paper">
                              {copied === l._id ? "Copied ✓" : "Copy"}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => toggleUrlStatus(l)}
                              className="rounded-lg border border-amber/40 px-3 py-1.5 text-xs text-amber transition hover:bg-amber/10 disabled:opacity-50">
                              {l.isActive === false ? "Enable" : "Disable"}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => removeUrl(l)}
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10">
                              {busy ? "Working..." : "Delete"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  page={urlPage}
                  totalPages={urlTotalPages}
                  onPrev={() => setUrlPage((p) => p - 1)}
                  onNext={() => setUrlPage((p) => p + 1)}
                />
              </>
            )}
          </div>
        )}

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
                                    width: `${(item.clicks / maxAnalyticsClicks) * 100}%`,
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

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <p className="text-sm text-slate">{label}</p>
      <h2 className="mt-2 text-3xl font-semibold">{value}</h2>
      {hint && <p className="mt-2 text-xs text-slate">{hint}</p>}
    </div>
  );
}

function Pagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="mt-6 flex items-center justify-between rounded-xl border border-line bg-white p-4">
      <button
        type="button"
        onClick={onPrev}
        disabled={page <= 1}
        className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
        Previous
      </button>

      <span className="text-sm text-slate">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={onNext}
        disabled={page >= totalPages}
        className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
        Next
      </button>
    </div>
  );
}
