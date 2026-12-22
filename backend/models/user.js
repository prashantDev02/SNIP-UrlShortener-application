const mongoose = require("mongoose");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    role: {
      type: String,
      enum: ["NORMAL", "ADMIN"],
      required: true,
      default: "NORMAL",
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationToken: {
      type: String,
      select: false,
    },

    verificationExpires: {
      type: Date,
      select: false,
    },

    passwordResetToken: {
      type: String,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
    },

    passwordChangedAt: Date,
  },
  { timestamps: true }
);

// Password hashing before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

// Compare password
userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Generate verification/reset token
userSchema.methods.createToken = function (type) {
  const raw = crypto.randomBytes(32).toString("hex");

  const hash = crypto
    .createHash("sha256")
    .update(raw)
    .digest("hex");

  if (type === "verify") {
    this.verificationToken = hash;
    this.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  } else {
    this.passwordResetToken = hash;
    this.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  }

  return raw;
};

// Check password changed after JWT issued
userSchema.methods.changedPasswordAfter = function (jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;

  return this.passwordChangedAt.getTime() / 1000 > jwtIssuedAt;
};

module.exports = mongoose.model("User", userSchema);
