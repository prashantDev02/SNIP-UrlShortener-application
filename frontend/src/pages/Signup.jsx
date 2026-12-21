import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const data = await signup(form.name, form.email, form.password);
      setSuccess(data.message);
      setForm({ name: "", email: "", password: "" });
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
        className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-white p-7 shadow-xl dark:bg-[#191B1F]"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Create account
          </h1>

          <p className="mt-2 text-sm text-slate">
            Get started with SNIP today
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

        <div className="space-y-4">
          <input
            name="name"
            value={form.name}
            onChange={onChange}
            placeholder="Full name"
            required
            className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
          />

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
            placeholder="Password (min 8 characters)"
            minLength={8}
            required
            className="w-full rounded-lg border border-line bg-paper p-3 text-ink placeholder:text-slate outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/10"
          />
        </div>

        <button
          disabled={loading}
          className="w-full rounded-lg bg-ink p-3 font-semibold text-white transition hover:bg-cobalt dark:bg-cobalt dark:text-white dark:hover:bg-cobalt-dark disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create account"}
        </button>

        <p className="text-center text-sm text-slate">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-cobalt hover:underline"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}