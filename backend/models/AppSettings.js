
const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "Suba",
      trim: true
    },
    email: {
      type: String,
      default: "admin@employease.com",
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      default: ""
    },
    role: {
      type: String,
      default: "Administrator"
    }
  },
  { _id: false }
);

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "EmployEase",
      trim: true
    },
    email: {
      type: String,
      default: "company@employease.com",
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      default: ""
    },
    address: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    email: { type: Boolean, default: true },
    attendance: { type: Boolean, default: true },
    employee: { type: Boolean, default: true },
    department: { type: Boolean, default: false }
  },
  { _id: false }
);

const appSettingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "employease"
    },
    profile: {
      type: profileSchema,
      default: () => ({})
    },
    company: {
      type: companySchema,
      default: () => ({})
    },
    notifications: {
      type: notificationSchema,
      default: () => ({})
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "AppSettings",
  appSettingsSchema
);
