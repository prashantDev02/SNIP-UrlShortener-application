const express = require("express");
const { requireAuth, restrictTo } = require("../middleware/auth");
const u = require("../controller/userController");
const a = require("../controller/authController");
const { authLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/signup", authLimiter, u.signup);
router.get("/verify-email/:token", u.verifyEmail);
router.post("/resend-verification", authLimiter, u.resendVerification);
router.post("/login", authLimiter, u.login);
router.post("/forgot-password", authLimiter, u.forgotPassword);
router.post("/reset-password/:token", authLimiter, u.resetPassword);

router.get("/me", requireAuth, a.getMe);
router.post("/logout", a.logout);

router.get("/admin/users", requireAuth, restrictTo("ADMIN"), u.listUsers);

module.exports = router;
