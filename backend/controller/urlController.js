const crypto = require("node:crypto");
const mongoose = require("mongoose");
const validator = require("validator");
const URL = require("../models/url");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");
const { escapeRegex, getAppBaseUrl } = require("../utils/helpers");

const isValidHttpUrl = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  const dangerousSchemes = ["javascript:", "data:", "vbscript:", "file:"];
  if (dangerousSchemes.some((s) => trimmed.toLowerCase().startsWith(s))) {
    return false;
  }
  return validator.isURL(trimmed, {
    protocols: ["http", "https"],
    require_protocol: true,
    require_valid_protocol: true,
  });
};

const generateShortId = (length = 7) =>
  crypto.randomBytes(6).toString("base64url").slice(0, length);

// Generate a new shortened URL
const GenerateNewShortnerUrl = catchAsync(async (req, res, next) => {
  const rawUrl = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  if (!rawUrl) {
    return next(new AppError("URL is required", 400));
  }

  if (rawUrl.length > 2048) {
    return next(new AppError("URL is too long (max 2048 characters)", 400));
  }

  if (!isValidHttpUrl(rawUrl)) {
    return next(
      new AppError("Please enter a valid URL (http/https only)", 400)
    );
  }

  let newUrl;
  for (let attempt = 0; attempt < 5; attempt++) {
    const shortID = generateShortId(7 + (attempt >= 3 ? 2 : 0));
    try {
      newUrl = await URL.create({
        shortId: shortID,
        redirectURL: rawUrl,
        totalClicked: 0,
        visitHistory: [],
        createdBy: req.user._id,
        isActive: true,
      });
      break;
    } catch (err) {
      if (err.code !== 11000 || attempt === 4) throw err;
    }
  }

  const baseUrl = getAppBaseUrl(req);
  const shortUrl = `${baseUrl}/${newUrl.shortId}`;
  return res.status(201).json({
    shortUrl,
    url: {
      _id: newUrl._id,
      shortId: newUrl.shortId,
      shortUrl,
      redirectURL: newUrl.redirectURL,
      totalClicked: newUrl.totalClicked,
      isActive: newUrl.isActive,
      createdAt: newUrl.createdAt,
    },
  });
});

// Get analytics (owner or ADMIN)
const getAnalytics = catchAsync(async (req, res, next) => {
  const { shortId } = req.params;

  const result = await URL.findOne({ shortId });
  if (!result) {
    return next(new AppError("Short URL not found", 404));
  }

  const isOwner =
    result.createdBy && result.createdBy.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "ADMIN";

  if (!isOwner && !isAdmin) {
    return next(new AppError("Not allowed", 403));
  }

  const history = result.visitHistory || [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayClicks = history.filter(
    (visit) => new Date(visit.timestamp) >= today
  ).length;

  const dailyClicks = {};
  history.forEach((visit) => {
    const date = new Date(visit.timestamp).toISOString().split("T")[0];
    dailyClicks[date] = (dailyClicks[date] || 0) + 1;
  });

  const analytics = Object.entries(dailyClicks)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, clicks]) => ({ date, clicks }));

  const recentActivity = [...history]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 10);

  return res.status(200).json({
    shortId: result.shortId,
    redirectURL: result.redirectURL,
    isActive: result.isActive !== false,
    totalClicks: result.totalClicked,
    todayClicks,
    lastVisit: recentActivity[0]?.timestamp || null,
    dailyClicks: analytics,
    recentActivity,
  });
});

// Redirect short URL
const redirectUrl = catchAsync(async (req, res) => {
  const { shortId } = req.params;

  if (!shortId || shortId.length > 32) {
    return res.status(404).json({ message: "Short URL not found" });
  }

  const entry = await URL.findOneAndUpdate(
    { shortId, isActive: { $ne: false } },
    {
      $push: {
        visitHistory: {
          $each: [{ timestamp: new Date() }],
          $slice: -1000,
        },
      },
      $inc: { totalClicked: 1 },
    },
    { returnDocument: "after" }
  );

  if (!entry) {
    return res.status(404).json({ message: "Short URL not found or disabled" });
  }

  if (!isValidHttpUrl(entry.redirectURL)) {
    return res.status(400).json({ message: "Invalid redirect target" });
  }

  return res.redirect(302, entry.redirectURL);
});

// Get current user's URLs
const getMyUrls = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 5));
  const search = String(req.query.search || "").trim();

  const filter = {
    createdBy: req.user._id,
  };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ redirectURL: safeRegex }, { shortId: safeRegex }];
  }

  const [totalUrls, docs, clickAgg] = await Promise.all([
    URL.countDocuments(filter),
    URL.find(filter)
      .select("shortId redirectURL totalClicked isActive createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    URL.aggregate([
      { $match: { createdBy: req.user._id } },
      { $group: { _id: null, total: { $sum: "$totalClicked" } } },
    ]),
  ]);

  const baseUrl = getAppBaseUrl(req);
  const urls = docs.map((d) => ({
    _id: d._id,
    shortId: d.shortId,
    redirectURL: d.redirectURL,
    totalClicked: d.totalClicked,
    isActive: d.isActive !== false,
    createdAt: d.createdAt,
    shortUrl: `${baseUrl}/${d.shortId}`,
  }));

  return res.json({
    urls,
    currentPage: page,
    totalPages: Math.max(1, Math.ceil(totalUrls / limit)),
    totalUrls,
    totalClicks: clickAgg[0]?.total || 0,
  });
});

// Delete URL (owner or ADMIN)
const deleteUrl = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid URL ID", 400));
  }

  const query =
    req.user.role === "ADMIN" ? { _id: id } : { _id: id, createdBy: req.user._id };

  const deleted = await URL.findOneAndDelete(query);
  if (!deleted) {
    return next(new AppError("URL not found or not authorized", 404));
  }

  return res.status(200).json({
    status: "success",
    message: "URL deleted successfully",
  });
});

module.exports = {
  GenerateNewShortnerUrl,
  getAnalytics,
  redirectUrl,
  getMyUrls,
  deleteUrl,
};
