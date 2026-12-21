const mongoose = require('mongoose');

// make schema for url
const urlSchema = new mongoose.Schema(
  {
    shortId: {
      type: String,
      required: true,
      unique: true,
    },
    redirectURL: {
      type: String,
      required: true,
    },
    totalClicked: {
      type: Number,
      required: true,
    },
    visitHistory: [
      {
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

urlSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 3600 }
);

const URL = mongoose.model("URL", urlSchema);

module.exports = URL;