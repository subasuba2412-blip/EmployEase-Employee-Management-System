
const express = require("express");
const mongoose = require("mongoose");

const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const protect = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

const isValidDateKey = (dateKey) =>
  typeof dateKey === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(dateKey);

const validateEmployee = async (employeeId, res) => {
  if (!mongoose.isValidObjectId(employeeId)) {
    res.status(400).json({
      success: false,
      message: "Invalid employee ID"
    });
    return false;
  }

  const employeeExists = await Employee.exists({
    _id: employeeId
  });

  if (!employeeExists) {
    res.status(404).json({
      success: false,
      message: "Employee not found"
    });
    return false;
  }

  return true;
};

// GET - ATTENDANCE BY DATE OR ENTIRE MONTH
// /api/attendance?date=2026-12-29
// /api/attendance?month=2026-12

router.get("/", async (req, res) => {
  try {
    const { date, month } = req.query;
    let query = {};

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      query = { dateKey: date };

    } else if (
      month &&
      /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {
      const [year, monthNumber] = month.split("-").map(Number);

      const lastDay = new Date(
        year,
        monthNumber,
        0
      ).getDate();

      const startDate = `${month}-01`;
      const endDate = `${month}-${String(lastDay).padStart(2, "0")}`;

      query = {
        dateKey: {
          $gte: startDate,
          $lte: endDate
        }
      };

    } else {
      return res.status(400).json({
        success: false,
        message: "Provide a valid date or month."
      });
    }

    const attendance = await Attendance.find(query)
      .sort({ dateKey: 1 })
      .lean();

    res.status(200).json({
      success: true,
      attendance
    });

  } catch (error) {
    console.error("Fetch attendance error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch attendance records."
    });
  }
});

// POST - Check In
router.post("/:employeeId/check-in", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { dateKey } = req.body;

    if (!isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "A valid date is required"
      });
    }

    if (!(await validateEmployee(employeeId, res))) return;

    const existing = await Attendance.findOne({
      employeeId,
      dateKey
    });

    if (existing?.status === "Absent") {
      return res.status(409).json({
        success: false,
        message: "This employee is already marked absent"
      });
    }

    if (existing?.checkIn) {
      return res.status(409).json({
        success: false,
        message: "Check In is already recorded"
      });
    }

    const attendance = await Attendance.findOneAndUpdate(
      { employeeId, dateKey },
      {
        $set: {
          status: "Present",
          checkIn: new Date(),
          checkOut: null
        },
        $setOnInsert: {
          employeeId,
          dateKey
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      message: "Check In recorded successfully",
      attendance
    });

  } catch (error) {
    console.error("Check-in error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to record Check In"
    });
  }
});

// POST - Check Out
router.post("/:employeeId/check-out", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { dateKey } = req.body;

    if (!isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "A valid date is required"
      });
    }

    if (!(await validateEmployee(employeeId, res))) return;

    const existing = await Attendance.findOne({
      employeeId,
      dateKey
    });

    if (!existing || !existing.checkIn) {
      return res.status(400).json({
        success: false,
        message: "Please Check In before Check Out"
      });
    }

    if (existing.checkOut) {
      return res.status(409).json({
        success: false,
        message: "Check Out is already recorded"
      });
    }

    existing.checkOut = new Date();
    await existing.save();

    res.status(200).json({
      success: true,
      message: "Check Out recorded successfully",
      attendance: existing
    });

  } catch (error) {
    console.error("Check-out error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to record Check Out"
    });
  }
});

// POST - Mark Absent
router.post("/:employeeId/absent", async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { dateKey } = req.body;

    if (!isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "A valid date is required"
      });
    }

    if (!(await validateEmployee(employeeId, res))) return;

    const existing = await Attendance.findOne({
      employeeId,
      dateKey
    });

    if (existing?.checkIn) {
      return res.status(409).json({
        success: false,
        message: "Employee has already checked in"
      });
    }

    const attendance = await Attendance.findOneAndUpdate(
      { employeeId, dateKey },
      {
        $set: {
          status: "Absent",
          checkIn: null,
          checkOut: null
        },
        $setOnInsert: {
          employeeId,
          dateKey
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      message: "Employee marked absent",
      attendance
    });

  } catch (error) {
    console.error("Mark absent error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to mark absent"
    });
  }
});

module.exports = router;
