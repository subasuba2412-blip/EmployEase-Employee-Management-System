
const express = require("express");
const AppSettings = require("../models/AppSettings");
const protect = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

const SETTINGS_ID = "employease";

// GET - LOAD SETTINGS
router.get("/", async (req, res) => {
  try {
    const settings = await AppSettings.findOneAndUpdate(
      { _id: SETTINGS_ID },
      {
        $setOnInsert: {
          _id: SETTINGS_ID
        }
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
      }
    );

    res.status(200).json({
      success: true,
      settings
    });

  } catch (error) {
    console.error("Load settings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load settings"
    });
  }
});

// PUT - UPDATE PROFILE, COMPANY AND NOTIFICATIONS
router.put("/", async (req, res) => {
  try {
    const { profile, company, notifications } = req.body;

    const update = {};

    // PROFILE FIELDS
    if (profile && typeof profile === "object") {
      const allowedFields = ["name", "email", "phone"];

      allowedFields.forEach(field => {
        if (typeof profile[field] === "string") {
          update[`profile.${field}`] =
            profile[field].trim();
        }
      });
    }

    // COMPANY FIELDS
    if (company && typeof company === "object") {
      const allowedFields = [
        "name",
        "email",
        "phone",
        "address"
      ];

      allowedFields.forEach(field => {
        if (typeof company[field] === "string") {
          update[`company.${field}`] =
            company[field].trim();
        }
      });
    }

    // NOTIFICATION FIELDS
    if (notifications && typeof notifications === "object") {
      const allowedFields = [
        "email",
        "attendance",
        "employee",
        "department"
      ];

      allowedFields.forEach(field => {
        if (typeof notifications[field] === "boolean") {
          update[`notifications.${field}`] =
            notifications[field];
        }
      });
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid settings provided"
      });
    }

    const settings = await AppSettings.findOneAndUpdate(
      { _id: SETTINGS_ID },
      {
        $set: update,
        $setOnInsert: {
          _id: SETTINGS_ID
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    res.status(200).json({
      success: true,
      message: "Settings saved successfully",
      settings
    });

  } catch (error) {
    console.error("Save settings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to save settings"
    });
  }
});

module.exports = router;
