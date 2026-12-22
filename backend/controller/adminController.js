const mongoose = require("mongoose");
const User = require("../models/user");
const URL = require("../models/url");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");
const { escapeRegex, getAppBaseUrl } = require("../utils/helpers");

// GET /api/admin/stats
const getOverviewStats = catchAsync(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    verifiedUsers,
    adminCount,
    usersToday,
    totalUrls,
    disabledUrls,
    urlsToday,
    clickAgg,
    topUrlDocs,
    dailyCreatedAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isVerified: true }),
    User.countDocuments({ role: "ADMIN" }),
    User.countDocuments({ createdAt: { $gte: startOfToday } }),
    URL.countDocuments(),
    URL.countDocuments({ isActive: false }),
    URL.countDocuments({ createdAt: { $gte: startOfToday } }),
    URL.aggregate([
      { $group: { _id: null, total: { $sum: "$totalClicked" } } },
    ]),
    URL.find()
      .select("shortId redirectURL totalClicked isActive createdAt createdBy")
      .populate("createdBy", "name email")
      .sort({ totalClicked: -1 })
      .limit(5),
    URL.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const baseUrl = getAppBaseUrl(req);
  const topUrls = topUrlDocs.map((u) => ({
    _id: u._id,
    shortId: u.shortId,
    shortUrl: `${baseUrl}/${u.shortId}`,
    redirectURL: u.redirectURL,
    totalClicked: u.totalClicked,
    isActive: u.isActive !== false,
    createdAt: u.createdAt,
    createdBy: u.createdBy
      ? { _id: u.createdBy._id, name: u.createdBy.name, email: u.createdBy.email }
      : null,
  }));

  // Build continuous 7-day series
  const dailyMap = new Map(dailyCreatedAgg.map((d) => [d._id, d.count]));
  const dailyUrls = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    dailyUrls.push({ date: key, count: dailyMap.get(key) || 0 });
  }

  return res.json({
    status: "success",
    stats: {
      totalUsers,
      verifiedUsers,
      unverifiedUsers: totalUsers - verifiedUsers,
      adminCount,
      usersToday,
      totalUrls,
      activeUrls: totalUrls - disabledUrls,
      disabledUrls,
      urlsToday,
      totalClicks: clickAgg[0]?.total || 0,
    },
    topUrls,
    dailyUrls,
  });
});

// GET /api/admin/users
const listUsers = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const search = String(req.query.search || "").trim();
  const role = String(req.query.role || "").trim().toUpperCase();
  const verified = String(req.query.verified || "").trim().toLowerCase();

  const filter = {};
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }
  if (role === "ADMIN" || role === "NORMAL") {
    filter.role = role;
  }
  if (verified === "true") filter.isVerified = true;
  if (verified === "false") filter.isVerified = false;

  const [totalUsers, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select("name email role isVerified createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const userIds = users.map((u) => u._id);
  const urlStats =
    userIds.length > 0
      ? await URL.aggregate([
          { $match: { createdBy: { $in: userIds } } },
          {
            $group: {
              _id: "$createdBy",
              urlCount: { $sum: 1 },
              totalClicks: { $sum: "$totalClicked" },
            },
          },
        ])
      : [];

  const statsMap = new Map(urlStats.map((s) => [String(s._id), s]));

  const enrichedUsers = users.map((u) => {
    const s = statsMap.get(String(u._id));
    return {
      ...u,
      urlCount: s?.urlCount || 0,
      totalClicks: s?.totalClicks || 0,
    };
  });

  return res.json({
    status: "success",
    users: enrichedUsers,
    currentPage: page,
    totalPages: Math.max(1, Math.ceil(totalUsers / limit)),
    totalUsers,
  });
});

// PATCH /api/admin/users/:id/role
const updateUserRole = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const role = String(req.body?.role || "").trim().toUpperCase();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid user ID", 400));
  }
  if (!["NORMAL", "ADMIN"].includes(role)) {
    return next(new AppError("Role must be NORMAL or ADMIN", 400));
  }
  if (id === String(req.user._id) && role !== "ADMIN") {
    return next(new AppError("You cannot remove your own admin role", 400));
  }

  const user = await User.findByIdAndUpdate(
    id,
    { role },
    { returnDocument: "after", runValidators: true }
  ).select("name email role isVerified createdAt");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  return res.json({
    status: "success",
    message: `User role updated to ${role}`,
    user,
  });
});

// PATCH /api/admin/users/:id/verify
const updateUserVerification = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { isVerified } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid user ID", 400));
  }
  if (typeof isVerified !== "boolean") {
    return next(new AppError("isVerified must be a boolean", 400));
  }
  if (id === String(req.user._id) && !isVerified) {
    return next(new AppError("You cannot unverify your own account", 400));
  }

  const update = { isVerified };
  if (isVerified) {
    update.$unset = { verificationToken: "", verificationExpires: "" };
  }

  const user = await User.findByIdAndUpdate(id, update, {
    returnDocument: "after",
  }).select("name email role isVerified createdAt");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  return res.json({
    status: "success",
    message: isVerified ? "User marked as verified" : "User marked as unverified",
    user,
  });
});

// DELETE /api/admin/users/:id
const deleteUser = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid user ID", 400));
  }
  if (id === String(req.user._id)) {
    return next(new AppError("You cannot delete your own account", 400));
  }

  const user = await User.findByIdAndDelete(id);
  if (!user) {
    return next(new AppError("User not found", 404));
  }

  const deletedUrls = await URL.deleteMany({ createdBy: user._id });

  return res.json({
    status: "success",
    message: `User deleted along with ${deletedUrls.deletedCount} link(s)`,
  });
});

// GET /api/admin/urls
const listAllUrls = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const search = String(req.query.search || "").trim();
  const status = String(req.query.status || "all").trim().toLowerCase();
  const sortKey = String(req.query.sort || "newest").trim().toLowerCase();

  const filter = {};
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchedUsers = await User.find({
      $or: [{ name: safeRegex }, { email: safeRegex }],
    })
      .select("_id")
      .limit(50);
    const matchedIds = matchedUsers.map((u) => u._id);
    filter.$or = [
      { redirectURL: safeRegex },
      { shortId: safeRegex },
      ...(matchedIds.length > 0 ? [{ createdBy: { $in: matchedIds } }] : []),
    ];
  }
  if (status === "active") filter.isActive = { $ne: false };
  if (status === "disabled") filter.isActive = false;

  const sort = sortKey === "clicks" ? { totalClicked: -1, createdAt: -1 } : { createdAt: -1 };

  const [totalUrls, docs] = await Promise.all([
    URL.countDocuments(filter),
    URL.find(filter)
      .select("shortId redirectURL totalClicked isActive createdAt createdBy")
      .populate("createdBy", "name email")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  const baseUrl = getAppBaseUrl(req);
  const urls = docs.map((d) => ({
    _id: d._id,
    shortId: d.shortId,
    shortUrl: `${baseUrl}/${d.shortId}`,
    redirectURL: d.redirectURL,
    totalClicked: d.totalClicked,
    isActive: d.isActive !== false,
    createdAt: d.createdAt,
    createdBy: d.createdBy
      ? { _id: d.createdBy._id, name: d.createdBy.name, email: d.createdBy.email }
      : null,
  }));

  return res.json({
    status: "success",
    urls,
    currentPage: page,
    totalPages: Math.max(1, Math.ceil(totalUrls / limit)),
    totalUrls,
  });
});

// PATCH /api/admin/urls/:id/status
const updateUrlStatus = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid URL ID", 400));
  }
  if (typeof isActive !== "boolean") {
    return next(new AppError("isActive must be a boolean", 400));
  }

  const doc = await URL.findByIdAndUpdate(
    id,
    { isActive },
    { returnDocument: "after" }
  )
    .select("shortId redirectURL totalClicked isActive createdAt createdBy")
    .populate("createdBy", "name email");

  if (!doc) {
    return next(new AppError("URL not found", 404));
  }

  const baseUrl = getAppBaseUrl(req);
  return res.json({
    status: "success",
    message: isActive ? "Link enabled" : "Link disabled",
    url: {
      _id: doc._id,
      shortId: doc.shortId,
      shortUrl: `${baseUrl}/${doc.shortId}`,
      redirectURL: doc.redirectURL,
      totalClicked: doc.totalClicked,
      isActive: doc.isActive !== false,
      createdAt: doc.createdAt,
      createdBy: doc.createdBy
        ? { _id: doc.createdBy._id, name: doc.createdBy.name, email: doc.createdBy.email }
        : null,
    },
  });
});

// DELETE /api/admin/urls/:id
const deleteAnyUrl = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid URL ID", 400));
  }

  const deleted = await URL.findByIdAndDelete(id);
  if (!deleted) {
    return next(new AppError("URL not found", 404));
  }

  return res.json({
    status: "success",
    message: "URL deleted successfully",
  });
});

module.exports = {
  getOverviewStats,
  listUsers,
  updateUserRole,
  updateUserVerification,
  deleteUser,
  listAllUrls,
  updateUrlStatus,
  deleteAnyUrl,
};
