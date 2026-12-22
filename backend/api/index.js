require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const connectDb = require("../db/connectDb");

const {
  checkForAuthentication,
  restrictTo,
} = require("../middleware/auth");

const errorHandler = require("../middleware/errorHandler");
const { redirectUrl } = require("../controller/urlController");

const urlRoute = require("../routes/urlRoutes");
const userRoute = require("../routes/userRoutes");
const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  "https://snip-url-shortener-application.vercel.app",
  "http://localhost:5173",
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(helmet());

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false }));

app.use(cookieParser());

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
app.use(
  "/api/url",
  restrictTo("NORMAL", "ADMIN"),
  urlRoute
);

app.get("/:shortId", redirectUrl);

app.use(errorHandler);

module.exports = app;