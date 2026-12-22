import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await api.post("/api/user/forgot-password", { email });
      setMessage(res.data.message);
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
      <h1 className="text-2xl font-semibold text-ink">
        Forgot password
      </h1>

      <p className="text-sm text-slate">
        Enter your email and we will send you a reset link.
      </p>

      {message && (
        <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
          {error}
        </p>
      )}

      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
        className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none focus:border-cobalt"
      />

      <button
        disabled={loading}
        className="w-full rounded-lg bg-ink p-3 font-medium text-white transition hover:bg-cobalt dark:bg-cobalt dark:text-white disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send reset link"}
      </button>

      <p className="text-center text-sm text-slate">
        <Link to="/login" className="text-cobalt underline">
          Back to log in
        </Link>
      </p>
    </form>
  </div>
);
}