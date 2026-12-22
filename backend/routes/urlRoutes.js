const express = require("express");
const {
  GenerateNewShortnerUrl,
  getAnalytics,
  getMyUrls,
  deleteUrl,
} = require("../controller/urlController");
const { createLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/", createLimiter, GenerateNewShortnerUrl);
router.get("/analytics/:shortId", getAnalytics);
router.get("/", getMyUrls);
router.delete("/:id", deleteUrl);

module.exports = router;
