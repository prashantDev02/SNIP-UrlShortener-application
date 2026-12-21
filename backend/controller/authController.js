const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");  
const User = require("../models/user"); 

// log in
const getMe = async(req, res, next) => {
  if (!req.user) {
    return next(new AppError("Not logged in", 401));
  }

  const user = await User.findById(req.user._id).select("name email role");
  if (!user) {
    return next(new AppError("User not found", 401));
  }

  return res.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};



// clears the auth cookie
const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return res.json({ message: "Logged out" });
};

module.exports = {
  getMe,
  logout,
};