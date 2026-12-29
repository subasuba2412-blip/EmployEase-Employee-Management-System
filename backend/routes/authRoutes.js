
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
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

// FORGOT PASSWORD - REUSABLE RECOVERY CODE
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

      if (
        newPassword.length < 12 ||
        newPassword.length > 128
      ) {
        return res.status(400).json({
          success: false,
          message: "Password must contain 12 to 128 characters."
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "New password and confirm password do not match."
        });
      }

      const admin = await Admin.findOne({
        email: email.trim().toLowerCase()
      }).select("+recoveryCodeHash");

      if (!admin || !admin.recoveryCodeHash) {
        return res.status(400).json({
          success: false,
          message: "Invalid email or recovery code."
        });
      }

      // VERIFY THE SAME RECOVERY CODE EVERY TIME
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

      // UPDATE PASSWORD ONLY
      const hashedPassword = await bcrypt.hash(
        newPassword,
        12
      );

      admin.password = hashedPassword;
      admin.tokenVersion = (admin.tokenVersion || 0) + 1;

      await admin.save();

      res.status(200).json({
        success: true,
        message: "Password reset successful! Your recovery code remains unchanged."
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
