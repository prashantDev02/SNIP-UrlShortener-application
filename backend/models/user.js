const mongoose = require("mongoose");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    role: {
      type: String,
      required: true,
      default: "NORMAL",
    },

    password: {
      type: String,
      required: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationToken: {
      type: String,
    },

    verificationExpires: {
      type: Date,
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
    this.verificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  } else {
    this.passwordResetToken = hash;
    this.passwordResetExpires = Date.now() + 15 * 60 * 1000;
  }

  return raw;
};


// Check password changed after JWT issued
userSchema.methods.changedPasswordAfter = function (jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;

  return this.passwordChangedAt.getTime() / 1000 > jwtIssuedAt;
};


module.exports = mongoose.model("User", userSchema);