const AppError = require("../utils/AppError");

function normalizeError(err) {
  // Invalid MongoDB ObjectId
  if (err.name === "CastError") {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return new AppError(`A record with that ${field} already exists`, 409);
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(", ");
    return new AppError(message || "Invalid input data", 400);
  }

  // Invalid or expired JWT
  if (err.name === "JsonWebTokenError") {
    return new AppError("Invalid authentication token", 401);
  }
  if (err.name === "TokenExpiredError") {
    return new AppError("Your session has expired. Please log in again.", 401);
  }

  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return new AppError("Invalid JSON request body", 400);
  }

  return err;
}

function errorHandler(err, req, res, next) {
  const isProd =
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

  const error = normalizeError(err);
  const statusCode = error.statusCode || 500;
  const isOperational = Boolean(error.isOperational) || statusCode < 500;

  if (!isProd || statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  res.status(statusCode).json({
    status: String(statusCode).startsWith("4") ? "fail" : "error",
    message: isProd && !isOperational ? "Something went wrong" : error.message || "Something went wrong",
    statusCode,
  });
}

module.exports = errorHandler;
