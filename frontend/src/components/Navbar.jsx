import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.png";

function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  const handleLogout = async () => {
    const confirmLogout = window.confirm("Are you sure you want to log out?");

    if (!confirmLogout) return;

    await logout();
    setMenuOpen(false);
    navigate("/");
  };

  const linkStyle = ({ isActive }) =>
    `transition hover:text-cobalt dark:text-slate ${
      isActive ? "font-semibold text-cobalt" : "text-ink"
    }`;

  const buttonStyle =
    "rounded-lg bg-ink px-7 py-3 text-sm font-mono text-paper transition hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-60";

  const logoutStyle =
    "rounded-lg border border-line px-4 py-2 font-medium text-ink transition hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-black";

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <img
              src={logo}
              alt="SNIP Logo"
              className="h-8 w-9 rounded-lg object-contain"
            />

            <span className="font-mono text-2xl font-bold tracking-wide text-ink">
              SNIP
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-7 text-sm sm:flex">
          <NavLink to="/" className={linkStyle}>
            Home
          </NavLink>

          {!loading && user && (
            <>
              <NavLink to="/dashboard" className={linkStyle}>
                Dashboard
              </NavLink>

              {user.role === "ADMIN" && (
                <NavLink to="/admin" className={linkStyle}>
                  Admin
                </NavLink>
              )}

              <span className="text-slate">Hi, {user.name}</span>

              <button onClick={handleLogout} className={logoutStyle}>
                Log out
              </button>
            </>
          )}

          {!loading && !user && (
            <>
              <NavLink to="/login" className={linkStyle}>
                Log in
              </NavLink>

              <Link to="/signup" className={buttonStyle}>
                Create account
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-ink transition hover:bg-line"
            aria-label="Toggle theme"
            title={theme === "light" ? "Dark mode" : "Light mode"}>
            {theme === "light" ? "☾" : "☀"}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="text-2xl text-ink sm:hidden"
            aria-label="Toggle menu">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-line bg-paper px-6 py-5 sm:hidden">
          <div className="flex flex-col gap-5 text-sm">
            <NavLink
              to="/"
              className={linkStyle}
              onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>

            {!loading && user && (
              <>
                <NavLink
                  to="/dashboard"
                  className={linkStyle}
                  onClick={() => setMenuOpen(false)}>
                  Dashboard
                </NavLink>

                {user.role === "ADMIN" && (
                  <NavLink
                    to="/admin"
                    className={linkStyle}
                    onClick={() => setMenuOpen(false)}>
                    Admin
                  </NavLink>
                )}

                <span className="text-slate">Hi, {user.name}</span>

                <button
                  onClick={handleLogout}
                  className={`w-fit ${buttonStyle}`}>
                  Log out
                </button>
              </>
            )}

            {!loading && !user && (
              <>
                <NavLink
                  to="/login"
                  className={linkStyle}
                  onClick={() => setMenuOpen(false)}>
                  Log in
                </NavLink>

                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className={`w-fit ${buttonStyle}`}>
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
