const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

const User = require("../models/user");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { sendEmail } = require("../utils/sendEmail");

const isProd = process.env.NODE_ENV === "production";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Cookie options
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Hash token
const hashToken = (raw) =>
  crypto.createHash("sha256").update(raw).digest("hex");

// Public user data
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
});

// Send verification email
const sendVerificationEmail = (user, rawToken) =>
  sendEmail({
    to: user.email,
    subject: "Verify your email",
    title: `Welcome, ${user.name}!`,
    text: "Please verify your email address to activate your account. This link expires in 24 hours.",
    buttonText: "Verify email",
    url: `${process.env.SERVER_URL}/api/user/verify-email/${rawToken}`,
  });

// ================= SIGNUP =================

const signup = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    throw new AppError("Name, email and password are required", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!EMAIL_RE.test(normalizedEmail)) {
    throw new AppError("Please enter a valid email", 400);
  }

  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const exists = await User.findOne({ email: normalizedEmail });

  if (exists) {
    throw new AppError("This email is already registered", 409);
  }

  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  const rawToken = user.createToken("verify");

  await user.save();

  try {
    await sendVerificationEmail(user, rawToken);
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
  const user = await User.findOne({
    verificationToken: hashToken(req.params.token),
    verificationExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.redirect(`${process.env.CLIENT_URL}/login?verified=failed`);
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;

  await user.save({ validateBeforeSave: false });

  res.redirect(`${process.env.CLIENT_URL}/login?verified=true`);
});

// ================= RESEND VERIFICATION =================

const resendVerification = catchAsync(async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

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
    await sendVerificationEmail(user, rawToken);
  } catch (err) {
    console.error("Resend email failed:", err.message);

    throw new AppError(
      "Verification email could not be sent. Please try again later.",
      502,
    );
  }

  res.json({
    status: "success",
    message: "Verification email sent successfully. Please check your inbox.",
  });
});
// ================= LOGIN =================

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({
    email: String(email).trim().toLowerCase(),
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isVerified) {
    throw new AppError("Please verify your email before logging in", 403);
  }

  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.cookie("token", token, cookieOptions);

  res.json({
    status: "success",
    user: publicUser(user),
  });
}); 

// ================= FORGOT PASSWORD =================

const forgotPassword = catchAsync(async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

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
        url: `${process.env.CLIENT_URL}/reset-password/${rawToken}`,
      });
    } catch (err) {
      console.error("Reset email failed:", err.message);
    }
  }

  res.json({
    status: "success",
    message: "If that account exists, a reset email has been sent.",
  });
});

// ================= RESET PASSWORD =================

const resetPassword = catchAsync(async (req, res) => {
  const { password } = req.body;

  if (!password || password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const user = await User.findOne({
    passwordResetToken: hashToken(req.params.token),
    passwordResetExpires: { $gt: Date.now() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new AppError("Reset link is invalid or expired", 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;

  await user.save();

  res.clearCookie("token", {
    ...cookieOptions,
    maxAge: undefined,
  });

  res.json({
    status: "success",
    message: "Password updated. Please log in.",
  });
});

// ================= ADMIN: LIST USERS =================

const listUsers = catchAsync(async (req, res) => {
  const users = await User.find().select(
    "name email role isVerified createdAt",
  );

  res.json({
    status: "success",
    results: users.length,
    users,
  });
});

// ================= EXPORTS =================

module.exports = {
  signup,
  verifyEmail,
  resendVerification,
  login,
  forgotPassword,
  resetPassword,
  listUsers,
  cookieOptions,
  publicUser,
};
