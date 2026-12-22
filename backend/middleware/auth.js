const jwt = require("jsonwebtoken");
const User = require("../models/user");
const AppError = require("../utils/AppError");

// Global: runs on every request, sets req.user or null (never blocks)
async function checkForAuthentication(req, res, next) {
  req.user = null;
  const token = req.cookies?.token;
  if (!token || !process.env.JWT_SECRET) return next();

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next(); // invalid or expired token = guest
  }

  try {
    const user = await User.findById(decoded.id).select(
      "name email role isVerified passwordChangedAt"
    );
    if (user && user.isVerified && !user.changedPasswordAfter(decoded.iat)) {
      req.user = user;
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Route-level: login required
function requireAuth(req, res, next) {
  if (!req.user) return next(new AppError("Not logged in", 401));
  next();
}

// Route-level: role required, e.g. restrictTo("ADMIN")
const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError("Not logged in", 401));
  if (!roles.includes(req.user.role)) {
    return next(new AppError("You do not have permission to do this", 403));
  }
  next();
};

module.exports = { checkForAuthentication, requireAuth, restrictTo };
