import { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const verified = params.get("verified");

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const onChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      await login(form.email, form.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const res = await api.post("/api/user/resend-verification", {
        email: form.email,
      });
      setInfo(res.data.message);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend the email");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-6 text-ink">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-white p-7 shadow-xl dark:bg-[#191B1F]"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Welcome Back
          </h1>
          <p className="mt-2 text-sm text-slate">
            Log in to your SNIP account
          </p>
        </div>

        {verified === "true" && (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">
            Email verified. You can log in now.
          </p>
        )}

        {verified === "failed" && (
          <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
            Verification link is invalid or expired.
          </p>
        )}

        {info && (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">
            {info}
          </p>
        )}

        {error && (
          <div className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
            {error}

            {error.toLowerCase().includes("verify") && (
              <button
                type="button"
                onClick={resend}
                className="mt-2 block font-medium underline"
              >
                Resend verification email
              </button>
            )}
          </div>
        )}

        <div className="space-y-4">
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={onChange}
            placeholder="Email"
            required
            className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
          />

          <input
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            placeholder="Password"
            required
            className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
          />
        </div>

        <div className="text-right">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-cobalt hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          disabled={loading}
          className="w-full rounded-lg bg-ink p-3 font-semibold text-white transition hover:bg-cobalt dark:bg-cobalt dark:text-white dark:hover:bg-cobalt-dark disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-sm text-slate">
          New here?{" "}
          <Link
            to="/signup"
            className="font-semibold text-cobalt hover:underline"
          >
            Create account
          </Link>
        </p>
      </form>
    </div>
  );
}