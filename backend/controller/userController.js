const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

const User = require("../models/user");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendEmail } = require("../utils/sendEmail");
const {
  getClientUrl,
  getServerUrl,
  getCookieOptions,
  getClearCookieOptions,
} = require("../utils/helpers");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashToken = (raw) =>
  crypto.createHash("sha256").update(raw).digest("hex");

const publicUser = (u) => ({
  id: u._id,
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  isVerified: u.isVerified,
  createdAt: u.createdAt,
});

const sendVerificationEmail = (req, user, rawToken) =>
  sendEmail({
    to: user.email,
    subject: "Verify your email",
    title: `Welcome, ${user.name}!`,
    text: "Please verify your email address to activate your account. This link expires in 24 hours.",
    buttonText: "Verify email",
    url: `${getServerUrl(req)}/api/user/verify-email/${rawToken}`,
  });

// ================= SIGNUP =================

const signup = catchAsync(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!name || !email || !password) {
    throw new AppError("Name, email and password are required", 400);
  }

  if (name.length < 2 || name.length > 80) {
    throw new AppError("Name must be between 2 and 80 characters", 400);
  }

  if (!EMAIL_RE.test(email)) {
    throw new AppError("Please enter a valid email", 400);
  }

  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const exists = await User.findOne({ email });
  if (exists) {
    throw new AppError("This email is already registered", 409);
  }

  const user = new User({ name, email, password });
  const rawToken = user.createToken("verify");
  await user.save();

  try {
    await sendVerificationEmail(req, user, rawToken);
  } catch (err) {
    console.error("Verification email failed:", err.message);
    return res.status(201).json({
      status: "success",
      message:
        "Account created, but verification email could not be sent. Please use resend verification.",
    });
  }

  res.status(201).json({
    status: "success",
    message: "Account created. Check your inbox to verify your email.",
  });
});

// ================= VERIFY EMAIL =================

const verifyEmail = catchAsync(async (req, res) => {
  const clientUrl = getClientUrl();
  const token = String(req.params.token || "");

  if (!token) {
    return res.redirect(`${clientUrl}/login?verified=failed`);
  }

  const user = await User.findOne({
    verificationToken: hashToken(token),
    verificationExpires: { $gt: Date.now() },
  }).select("+verificationToken +verificationExpires");

  if (!user) {
    return res.redirect(`${clientUrl}/login?verified=failed`);
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.redirect(`${clientUrl}/login?verified=true`);
});

// ================= RESEND VERIFICATION =================

const resendVerification = catchAsync(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();

  if (!email || !EMAIL_RE.test(email)) {
    throw new AppError("Please enter a valid email", 400);
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({
      status: "success",
      message: "If that account exists, a verification email has been sent.",
    });
  }

  if (user.isVerified) {
    throw new AppError("This email is already verified. Please login.", 400);
  }

  const rawToken = user.createToken("verify");
  await user.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail(req, user, rawToken);
  } catch (err) {
    console.error("Resend email failed:", err.message);
    throw new AppError(
      "Verification email could not be sent. Please try again later.",
      502
    );
  }

  res.json({
    status: "success",
    message: "Verification email sent successfully. Please check your inbox.",
  });
});

// ================= LOGIN =================

const login = catchAsync(async (req, res) => {
  if (!process.env.JWT_SECRET) {
    throw new AppError("Server auth configuration missing", 500);
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isVerified) {
    throw new AppError("Please verify your email before logging in", 403);
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("token", token, getCookieOptions());

  res.json({
    status: "success",
    user: publicUser(user),
  });
});

// ================= FORGOT PASSWORD =================

const forgotPassword = catchAsync(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();

  if (email && EMAIL_RE.test(email)) {
    const user = await User.findOne({ email });
    if (user) {
      const rawToken = user.createToken("reset");
      await user.save({ validateBeforeSave: false });

      try {
        await sendEmail({
          to: user.email,
          subject: "Reset your password",
          title: "Password reset",
          text: "Click the button to set a new password. This link expires in 15 minutes.",
          buttonText: "Reset password",
          url: `${getClientUrl()}/reset-password/${rawToken}`,
        });
      } catch (err) {
        console.error("Reset email failed:", err.message);
      }
    }
  }

  res.json({
    status: "success",
    message: "If that account exists, a reset email has been sent.",
  });
});

// ================= RESET PASSWORD =================

const resetPassword = catchAsync(async (req, res) => {
  const password = String(req.body?.password || "");
  const token = String(req.params.token || "");

  if (!password || password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const user = await User.findOne({
    passwordResetToken: hashToken(token),
    passwordResetExpires: { $gt: Date.now() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new AppError("Reset link is invalid or expired", 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.clearCookie("token", getClearCookieOptions());

  res.json({
    status: "success",
    message: "Password updated. Please log in.",
  });
});

// ================= ADMIN: LIST USERS (legacy endpoint kept compatible) =================

const listUsers = catchAsync(async (req, res) => {
  const users = await User.find()
    .select("name email role isVerified createdAt")
    .sort({ createdAt: -1 });

  res.json({
    status: "success",
    results: users.length,
    users,
  });
});

module.exports = {
  signup,
  verifyEmail,
  resendVerification,
  login,
  forgotPassword,
  resetPassword,
  listUsers,
  publicUser,
};
