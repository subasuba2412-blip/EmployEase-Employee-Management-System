
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const { rateLimit } = require("express-rate-limit");

const Admin = require("../models/Admin");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// RATE LIMIT PASSWORD RESET ATTEMPTS
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many recovery attempts. Please try again later."
  }
});

// ADMIN LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication configuration error."
      });
    }

    const admin = await Admin.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      {
        adminId: admin._id.toString(),
        role: admin.role,
        tokenVersion: admin.tokenVersion || 0
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d"
      }
    );

    res.status(200).json({
      success: true,
      message: "Admin login successful!",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });

  } catch (error) {
    console.error("Admin login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
});

// VERIFY CURRENT LOGIN
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role
    }
  });
});

// FORGOT PASSWORD - RECOVERY CODE
router.post(
  "/forgot-password",
  recoveryLimiter,
  async (req, res) => {
    try {
      const {
        email,
        recoveryCode,
        newPassword,
        confirmPassword
      } = req.body;

      // VALIDATE INPUT
      if (
        typeof email !== "string" ||
        typeof recoveryCode !== "string" ||
        typeof newPassword !== "string" ||
        typeof confirmPassword !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required details."
        });
      }

      if (
        !email.trim() ||
        !recoveryCode.trim() ||
        !newPassword ||
        !confirmPassword
      ) {
        return res.status(400).json({
          success: false,
          message: "Please fill in all fields."
        });
      }

      if (newPassword.length < 12) {
        return res.status(400).json({
          success: false,
          message: "New password must contain at least 12 characters."
        });
      }

      if (newPassword.length > 128) {
        return res.status(400).json({
          success: false,
          message: "Password is too long."
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "New password and confirm password do not match."
        });
      }

      // FIND ADMIN AND RECOVERY HASH
      const admin = await Admin.findOne({
        email: email.trim().toLowerCase()
      }).select("+recoveryCodeHash");

      // SAME GENERAL ERROR FOR INVALID ACCOUNT OR CODE
      if (!admin || !admin.recoveryCodeHash) {
        return res.status(400).json({
          success: false,
          message: "Invalid email or recovery code."
        });
      }

      // VERIFY RECOVERY CODE
      const codeMatches = await bcrypt.compare(
        recoveryCode.trim().toUpperCase(),
        admin.recoveryCodeHash
      );

      if (!codeMatches) {
        return res.status(400).json({
          success: false,
          message: "Invalid email or recovery code."
        });
      }

      // GENERATE NEW ONE-TIME RECOVERY CODE
      const newRecoveryCode = crypto
        .randomBytes(32)
        .toString("hex")
        .toUpperCase();

      // HASH BOTH PASSWORD AND NEW RECOVERY CODE
      const hashedPassword = await bcrypt.hash(
        newPassword,
        12
      );

      const hashedRecoveryCode = await bcrypt.hash(
        newRecoveryCode,
        12
      );

      // UPDATE ADMIN ACCOUNT
      admin.password = hashedPassword;
      admin.recoveryCodeHash = hashedRecoveryCode;
      admin.recoveryCodeCreatedAt = new Date();
      admin.tokenVersion = (admin.tokenVersion || 0) + 1;

      await admin.save();

      // UPDATE SETTINGS PROFILE EMAIL
      await require("../models/AppSettings").findByIdAndUpdate(
        "employease",
        {
          $set: {
            "profile.email": admin.email
          }
        }
      );

      // RETURN NEW RECOVERY CODE ONCE
      res.status(200).json({
        success: true,
        message: "Password reset successful!",
        newRecoveryCode,
        note: "Save your new recovery code securely. It will not be shown again."
      });

    } catch (error) {
      console.error("Password recovery error:", error.message);

      res.status(500).json({
        success: false,
        message: "Unable to reset password. Please try again."
      });
    }
  }
);

module.exports = router;
