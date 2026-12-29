
const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },
    dateKey: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ["Present", "Absent"],
      default: "Present"
    },
    checkIn: {
      type: Date,
      default: null
    },
    checkOut: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// One attendance record per employee per day
attendanceSchema.index(
  { employeeId: 1, dateKey: 1 },
  { unique: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);
