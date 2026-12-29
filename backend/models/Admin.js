

const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      default: "Admin"
    },

    // RECOVERY CODE HASH
    recoveryCodeHash: {
      type: String,
      default: null,
      select: false
    },

    // RECOVERY CODE CREATED DATE
    recoveryCodeCreatedAt: {
      type: Date,
      default: null
    },

    // INVALIDATE OLD LOGIN TOKENS
    tokenVersion: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", adminSchema);
