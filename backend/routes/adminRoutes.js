const express = require("express");
const {
  getOverviewStats,
  listUsers,
  updateUserRole,
  updateUserVerification,
  deleteUser,
  listAllUrls,
  updateUrlStatus,
  deleteAnyUrl,
} = require("../controller/adminController");

const router = express.Router();

router.get("/stats", getOverviewStats);

router.get("/users", listUsers);
router.patch("/users/:id/role", updateUserRole);
router.patch("/users/:id/verify", updateUserVerification);
router.delete("/users/:id", deleteUser);

router.get("/urls", listAllUrls);
router.patch("/urls/:id/status", updateUrlStatus);
router.delete("/urls/:id", deleteAnyUrl);

module.exports = router;
