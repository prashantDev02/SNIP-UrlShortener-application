const rateLimit = require("express-rate-limit");
const message = (text) => ({ status: "fail", message: text });

// General limiter for normal API routes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: message("Too many requests, please try again later"),
});

// Stricter limiter for creating short links
const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: message("Too many links created, please try again later"),
});

// Strict limiter for login/signup/forgot-password
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: message("Too many attempts, please try again later"),
});


module.exports = generalLimiter;
module.exports.generalLimiter = generalLimiter;
module.exports.createLimiter = createLimiter;
module.exports.authLimiter = authLimiter;