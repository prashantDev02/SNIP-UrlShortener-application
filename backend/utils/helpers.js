const isProd = () =>
  process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

const stripTrailingSlash = (value = "") => String(value).trim().replace(/\/+$/, "");

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAppBaseUrl = (req) => {
  const configured = stripTrailingSlash(process.env.APP_URL || process.env.SERVER_URL);
  if (configured) return configured;
  if (req) return `${req.protocol}://${req.get("host")}`;
  return "";
};

const getServerUrl = (req) => {
  const configured = stripTrailingSlash(process.env.SERVER_URL || process.env.APP_URL);
  if (configured) return configured;
  if (req) return `${req.protocol}://${req.get("host")}`;
  return "";
};

const getClientUrl = () =>
  stripTrailingSlash(
    process.env.CLIENT_URL || "https://snip-url-shortener-application.vercel.app"
  );

const getCookieOptions = () => {
  const prod = isProd();
  return {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

const getClearCookieOptions = () => {
  const { maxAge, ...rest } = getCookieOptions();
  return rest;
};

module.exports = {
  isProd,
  stripTrailingSlash,
  escapeRegex,
  getAppBaseUrl,
  getServerUrl,
  getClientUrl,
  getCookieOptions,
  getClearCookieOptions,
};
