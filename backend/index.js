require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const mongoose = require("mongoose");

const connectDb = require("./db/connectDb");
const { checkForAuthentication, restrictTo } = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");
const { redirectUrl } = require("./controller/urlController");

const urlRoute = require("./routes/urlRoutes");
const userRoute = require("./routes/userRoutes");

const { transporter } = require("./utils/sendEmail");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(helmet());

app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false }));

app.use(cookieParser());
app.use(checkForAuthentication);

app.use("/api/user", userRoute);
app.use("/api/url", restrictTo("NORMAL", "ADMIN"), urlRoute);

app.get("/:shortId", redirectUrl);

// Error handler must be last
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

let server;

const startServer = async () => {
  try {
    await connectDb();

    transporter.verify()
      .then(() => console.log("SMTP connected successfully"))
      .catch((err) => console.error("SMTP error:", err.message));

    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (err) {
    console.error("Server startup failed:", err.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  } else {
    await mongoose.disconnect();
    process.exit(0);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();