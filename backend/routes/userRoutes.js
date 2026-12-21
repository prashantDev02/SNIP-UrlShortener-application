const express = require("express");
const rateLimit = require("express-rate-limit");
const { requireAuth, restrictTo } = require("../middleware/auth");
const u = require("../controller/userController");
const a = require("../controller/authController");
const limiter = require("../middleware/rateLimiter");   

const router = express.Router();



router.post("/signup", limiter, u.signup);
router.get("/verify-email/:token", u.verifyEmail);
router.post("/resend-verification", limiter, u.resendVerification);
router.post("/login", limiter, u.login);
router.post("/forgot-password", limiter, u.forgotPassword);
router.post("/reset-password/:token", limiter, u.resetPassword);

router.get("/me", requireAuth, a.getMe);
router.post("/logout", a.logout);

router.get("/admin/users", requireAuth, restrictTo("ADMIN"), u.listUsers);

module.exports = router;