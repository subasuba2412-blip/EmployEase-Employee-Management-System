
const express = require("express");
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const countWorkingDays = (startKey, endKey) => {
  if (startKey > endKey) return 0;

  const [sy, sm, sd] = startKey.split("-").map(Number);
  const [ey, em, ed] = endKey.split("-").map(Number);

  const current = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));

  let count = 0;

  while (current <= end) {
    const day = current.getUTCDay();

    if (day !== 0 && day !== 6) {
      count++;
    }

    current.setUTCDate(current.getUTCDate() + 1);
  }

  return count;
};

const roundMoney = (amount) =>
  Math.round((amount + Number.EPSILON) * 100) / 100;


// GET MONTHLY PAYROLL
// GET /api/payroll?month=YYYY-MM

router.get("/", async (req, res) => {
  try {
    const monthKey = req.query.month;

    if (
      typeof monthKey !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid month in YYYY-MM format."
      });
    }

    const [year, month] = monthKey.split("-").map(Number);

    const today = new Date();
    const currentMonth = formatDateKey(today).slice(0, 7);

    if (monthKey > currentMonth) {
      return res.status(400).json({
        success: false,
        message: "Future month payroll is not available."
      });
    }

    const monthStart = `${monthKey}-01`;

    // Full calendar month end
    const lastDate = new Date(year, month, 0);
    const fullMonthEnd = formatDateKey(lastDate);

    // Current month calculates only up to today
    const periodEnd =
      monthKey === currentMonth
        ? formatDateKey(today)
        : fullMonthEnd;

    // Salary daily rate uses the full month's weekdays,
    // not just the elapsed weekdays in the current month.
    const standardWorkingDays = countWorkingDays(
      monthStart,
      fullMonthEnd
    );

    const employees = await Employee.find().sort({ name: 1 });

    const attendanceRecords = await Attendance.find({
      dateKey: {
        $gte: monthStart,
        $lte: periodEnd
      }
    }).lean();

    const attendanceMap = new Map();

    attendanceRecords.forEach(record => {
      const id = String(record.employeeId);

      if (!attendanceMap.has(id)) {
        attendanceMap.set(id, []);
      }

      attendanceMap.get(id).push(record);
    });

    const payroll = employees.map(employee => {

      const employeeId = String(employee._id);

      const joiningDate = employee.joiningDate
        ? new Date(employee.joiningDate)
        : new Date(`${monthStart}T00:00:00`);

      const joiningKey = formatDateKey(joiningDate);

      const calculationStart =
        joiningKey > monthStart
          ? joiningKey
          : monthStart;

      // Employee's eligible weekdays up to the report date
      const workingDays = countWorkingDays(
        calculationStart,
        periodEnd
      );

      // Get this employee's records after joining date.
      // Weekend records are excluded.
      const records = (
        attendanceMap.get(employeeId) || []
      )
        .filter(record => {
          const dateKey = record.dateKey;

          if (dateKey < calculationStart || dateKey > periodEnd) {
            return false;
          }

          const [ry, rm, rd] = dateKey.split("-").map(Number);
          const day = new Date(
            Date.UTC(ry, rm - 1, rd)
          ).getUTCDay();

          return day !== 0 && day !== 6;
        })
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

      const presentDays = records.filter(
        record => record.status === "Present"
      ).length;

      const absentDays = records.filter(
        record => record.status === "Absent"
      ).length;

      const monthlySalary = Number(employee.monthlySalary || 0);

      // Use full month's scheduled weekdays as salary divisor
      const dailySalary = standardWorkingDays > 0
        ? monthlySalary / standardWorkingDays
        : 0;

      const pendingDays = Math.max(
        workingDays - presentDays - absentDays,
        0
      );

      const payableSalary = roundMoney(
        dailySalary * presentDays
      );

      const absentDeduction = roundMoney(
        dailySalary * absentDays
      );

      const attendanceDetails = records.map(record => ({
        date: record.dateKey,
        status: record.status,
        checkIn: record.checkIn || null,
        checkOut: record.checkOut || null
      }));

      return {
        employeeId: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        position: employee.position,
        employmentStatus: employee.status,

        monthlySalary,
        standardWorkingDays,
        workingDays,
        presentDays,
        absentDays,
        pendingDays,

        dailySalary: roundMoney(dailySalary),
        absentDeduction,
        payableSalary,

        attendanceDetails,

        payrollStatus:
          pendingDays === 0
            ? "Ready"
            : "Pending Attendance"
      };
    });

    const summary = {
      totalEmployees: payroll.length,

      totalWorkingDays: payroll.reduce(
        (sum, item) => sum + item.workingDays, 0
      ),

      totalPresentDays: payroll.reduce(
        (sum, item) => sum + item.presentDays, 0
      ),

      totalAbsentDays: payroll.reduce(
        (sum, item) => sum + item.absentDays, 0
      ),

      totalPendingDays: payroll.reduce(
        (sum, item) => sum + item.pendingDays, 0
      ),

      totalMonthlySalary: roundMoney(
        payroll.reduce(
          (sum, item) => sum + item.monthlySalary, 0
        )
      ),

      totalAbsentDeduction: roundMoney(
        payroll.reduce(
          (sum, item) => sum + item.absentDeduction, 0
        )
      ),

      totalPayableSalary: roundMoney(
        payroll.reduce(
          (sum, item) => sum + item.payableSalary, 0
        )
      ),

      pendingEmployees: payroll.filter(
        item => item.pendingDays > 0
      ).length
    };

    res.status(200).json({
      success: true,
      month: monthKey,
      periodStart: monthStart,
      periodEnd: periodEnd,
      standardWorkingDays,
      isCompletedMonth: monthKey < currentMonth,
      summary,
      payroll
    });

  } catch (error) {
    console.error("Payroll calculation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to calculate monthly payroll."
    });
  }
});

module.exports = router;
