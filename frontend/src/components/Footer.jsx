import logo from '../assets/logo.png'
export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper text-ink">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <a href="/" className="flex w-fit items-center gap-2">
              <div className="flex items-center">
                <img
                  src={logo}
                  alt="SNIP Logo"
                  className="h-6 w-9 rounded-lg object-contain"
                />

                <span className="font-mono text-xl font-bold tracking-wide text-ink">
                  SNIP
                </span>
              </div>
            </a>

            <p className="mt-4 max-w-xs text-sm leading-6 text-slate">
              Short links. Simple sharing. Create, manage and track your URLs
              with SNIP.
            </p>

            <a
              href="https://github.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block text-sm text-slate transition hover:text-cobalt">
              GitHub ↗
            </a>
          </div>

          {/* Product */}
          <div>
            <h3 className="mb-4 text-sm font-semibold">Product</h3>

            <ul className="space-y-3 text-sm text-slate">
              <li>
                <a href="/" className="transition hover:text-cobalt">
                  URL Shortener
                </a>
              </li>
              <li>
                <a href="/dashboard" className="transition hover:text-cobalt">
                  Dashboard
                </a>
              </li>
              <li>
                <a href="/signup" className="transition hover:text-cobalt">
                  Create Account
                </a>
              </li>
              <li>
                <a href="/login" className="transition hover:text-cobalt">
                  Login
                </a>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="mb-4 text-sm font-semibold">Resources</h3>

            <ul className="space-y-3 text-sm text-slate">
              <li>
                <a href="/faq" className="transition hover:text-cobalt">
                  FAQ
                </a>
              </li>
              <li>
                <a href="/help" className="transition hover:text-cobalt">
                  Help Center
                </a>
              </li>
              <li>
                <a href="/privacy" className="transition hover:text-cobalt">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="transition hover:text-cobalt">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-sm font-semibold">Contact Us</h3>

            <ul className="space-y-3 text-sm text-slate">
              <li>
                <span className="mb-1 block text-xs text-slate">Email</span>
                <a
                  href="mailto:support@snip.example"
                  className="break-all transition hover:text-cobalt">
                  support@snip.example
                </a>
              </li>

              <li>
                <span className="mb-1 block text-xs text-slate">Phone</span>
                <a
                  href="tel:+9198765XXXXX"
                  className="transition hover:text-cobalt">
                  +91 63953 XXXXX
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-xs text-slate sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SNIP. All rights reserved.</p>

          <p>
            Built with ❤️ by{" "}
            <span className="font-semibold text-ink">Prashant</span>
          </p>

          <p>Made for simpler sharing.</p>
        </div>
      </div>
    </footer>
  );
}
