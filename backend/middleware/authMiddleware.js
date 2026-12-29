
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login."
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const admin = await Admin.findById(
      decoded.adminId
    ).select("-password -recoveryCodeHash");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin account not found."
      });
    }

    // INVALIDATE OLD TOKENS AFTER PASSWORD RESET
    if (
      Number(decoded.tokenVersion ?? 0) !==
      Number(admin.tokenVersion ?? 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again."
      });
    }

    req.admin = admin;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token."
    });
  }
};

module.exports = protect;
