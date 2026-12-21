const shortid = require("shortid");
const URL = require("../models/url");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");
const validator = require("validator");

// generate a new URL Shortner
const GenerateNewShortnerUrl = catchAsync(async (req, res, next) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }

  // to validate valid url
  if (
    !validator.isURL(url, {
      protocols: ["http", "https"],
      require_protocol: true,
    })
  ) {
    return next(
      new AppError("Please enter a valid URL (http/https only)", 400),
    );
  }

  const dangerousSchemes = ["javascript:", "data:", "vbscript:", "file:"];
  if (
    dangerousSchemes.some((scheme) =>
      url.toLowerCase().trim().startsWith(scheme),
    )
  ) {
    return next(new AppError("Invalid URL scheme", 400));
  }

  const shortID = shortid.generate();
  const newUrl = await URL.create({
    shortId: shortID,
    redirectURL: url,
    totalClicked: 0,
    visitHistory: [],
    createdBy: req.user._id,
  });

  const shortUrl = `${process.env.APP_URL}/${shortID}`;
  return res.status(201).json({ shortUrl, url: newUrl });
});

// get analytics
const getAnalytics = catchAsync(async (req, res, next) => {
  const { shortId } = req.params;

  const result = await URL.findOne({ shortId });

  if (!result) {
    return next(new AppError("Short URL not found", 404));
  }

  if (result.createdBy.toString() !== req.user._id.toString()) {
    return next(new AppError("Not allowed", 403));
  }

  const history = result.visitHistory || [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayClicks = history.filter(
    (visit) => new Date(visit.timestamp) >= today,
  ).length;

  const dailyClicks = {};

  history.forEach((visit) => {
    const date = new Date(visit.timestamp).toISOString().split("T")[0];

    dailyClicks[date] = (dailyClicks[date] || 0) + 1;
  });

  const analytics = Object.entries(dailyClicks).map(([date, clicks]) => ({
    date,
    clicks,
  }));

  const recentActivity = [...history]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 10);

  return res.status(200).json({
    totalClicks: result.totalClicked,
    todayClicks,
    lastVisit: recentActivity[0]?.timestamp || null,
    dailyClicks: analytics,
    recentActivity,
  });
});

// redirected url
const redirectUrl = catchAsync(async (req, res) => {
  const shortId = req.params.shortId;
  const entry = await URL.findOneAndUpdate(
    { shortId },
    {
      $push: {
        visitHistory: {
          timestamp: Date.now(),
        },
      },
      $inc: { totalClicked: 1 },
    },
  );

  if (!entry) {
    return res.status(404).json({ error: "Short URL not found" });
  }

  res.redirect(entry.redirectURL);
});

//get my urls
const getMyUrls = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 5));
  const search = req.query.search?.trim() || "";

  const filter = {
    createdBy: req.user._id,
  };

  if (search) {
    filter.$or = [
      { redirectURL: { $regex: search, $options: "i" } },
      { shortId: { $regex: search, $options: "i" } },
    ];
  }

  const totalUrls = await URL.countDocuments(filter);

  const docs = await URL.find(filter)
    .sort({ _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const urls = docs.map((d) => ({
    _id: d._id,
    redirectURL: d.redirectURL,
    totalClicked: d.totalClicked,
    shortUrl: `${process.env.APP_URL}/${d.shortId}`,
  }));

  return res.json({
    urls,
    currentPage: page,
    totalPages: Math.ceil(totalUrls / limit),
    totalUrls,
  });
});

// delete url
const deleteUrl = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const url = await URL.findOne({
    _id: id,
    createdBy: req.user._id,
  });

  if (!url) {
    return next(new AppError("URL not found or not authorized", 404));
  }

  await URL.deleteOne({ _id: id });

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
