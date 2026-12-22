import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../lib/api";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirm) {
      return setError("Passwords do not match");
    }

    setLoading(true);

    try {
      const res = await api.post(`/api/user/reset-password/${token}`, {
        password,
      });

      setSuccess(res.data.message);
      setTimeout(() => navigate("/api/user/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-6 text-ink">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-white p-7 shadow-xl dark:bg-[#191B1F]"
      >
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-ink">
            Set new password
          </h1>
          <p className="mt-2 text-sm text-slate">
            Create a strong password for your account.
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">
            {success}
          </p>
        )}

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 8 characters)"
          minLength={8}
          required
          className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
        />

        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm new password"
          required
          className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
        />

        <button
          disabled={loading}
          className="w-full rounded-lg bg-ink p-3 font-semibold text-white transition hover:bg-cobalt dark:bg-white dark:text-black dark:hover:bg-slate-200 disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update password"}
        </button>

        <p className="text-center text-sm text-slate">
          <Link to="/login" className="font-semibold text-cobalt hover:underline">
            Back to log in
          </Link>
        </p>
      </form>
    </div>
  );
}