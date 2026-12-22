const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const User = require("../models/user");
const { getClearCookieOptions } = require("../utils/helpers");

const getMe = catchAsync(async (req, res, next) => {
  if (!req.user) {
    return next(new AppError("Not logged in", 401));
  }

  const user = await User.findById(req.user._id).select("name email role isVerified createdAt");
  if (!user) {
    return next(new AppError("User not found", 401));
  }

  return res.json({
    user: {
      id: user._id,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    },
  });
});

// Clears the auth cookie using matching production/dev attributes
const logout = (req, res) => {
  res.clearCookie("token", getClearCookieOptions());
  return res.json({ status: "success", message: "Logged out" });
};

module.exports = {
  getMe,
  logout,
};
