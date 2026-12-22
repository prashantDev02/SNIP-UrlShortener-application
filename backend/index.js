require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const connectDb = require("./db/connectDb");
const { checkForAuthentication, requireAuth, restrictTo } = require("./middleware/auth");
const { generalLimiter } = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");
const AppError = require("./utils/AppError");
const { stripTrailingSlash } = require("./utils/helpers");
const { redirectUrl } = require("./controller/urlController");

const urlRoute = require("./routes/urlRoutes");
const userRoute = require("./routes/userRoutes");
const adminRoute = require("./routes/adminRoutes");

const app = express();

// Trust Vercel / reverse proxy headers so rate limiting & req.protocol work properly
app.set("trust proxy", 1);

const envOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(stripTrailingSlash)
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set(
    [
      stripTrailingSlash(process.env.CLIENT_URL),
      ...envOrigins,
      "https://snip-url-shortener-application.vercel.app",
      "http://localhost:5173",
      "http://localhost:3000",
    ].filter(Boolean)
  )
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = stripTrailingSlash(origin);
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new AppError("Not allowed by CORS", 403));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(cookieParser());

// Health & static browser probes (no DB query needed)
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "SNIP URL Shortener API" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/favicon.ico", (req, res) => res.status(204).end());
app.get("/robots.txt", (req, res) => res.type("text/plain").send("User-agent: *\nDisallow:\n"));

// Connect to MongoDB for all other requests
app.use(async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (error) {
    next(error);
  }
});

app.use(checkForAuthentication);

app.use("/api/user", userRoute);
app.use("/api/url", generalLimiter, restrictTo("NORMAL", "ADMIN"), urlRoute);
app.use("/api/admin", generalLimiter, requireAuth, restrictTo("ADMIN"), adminRoute);

// Catch unknown /api routes before /:shortId redirect handler
app.use("/api", (req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

app.get("/:shortId", redirectUrl);

app.use((req, res, next) => {
  next(new AppError("Not found", 404));
});

app.use(errorHandler);

// Run locally with `npm start` / `npm run dev`; Vercel imports `module.exports`
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err);
      process.exit(1);
    });
}

module.exports = app;
