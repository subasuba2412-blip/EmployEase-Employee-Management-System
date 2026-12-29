
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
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

    phone: {
      type: String,
      default: ""
    },

    department: {
      type: String,
      default: ""
    },

    position: {
      type: String,
      default: ""
    },

    // MONTHLY EMPLOYEE SALARY
    monthlySalary: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "On Leave"],
      default: "Active"
    },

    joiningDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "Employee",
  employeeSchema
);
