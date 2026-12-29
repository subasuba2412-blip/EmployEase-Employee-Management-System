
const express = require("express");
const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// PROTECT ALL EMPLOYEE ROUTES
router.use(protect);


// =====================================================
// GET - ALL EMPLOYEES
// =====================================================

router.get("/", async (req, res) => {
  try {
    const employees = await Employee.find()
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      employees
    });

  } catch (error) {
    console.error("Fetch employees error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employees."
    });
  }
});


// =====================================================
// POST - ADD NEW EMPLOYEE
// =====================================================

router.post("/", async (req, res) => {
  try {

    const {
      name,
      email,
      phone,
      department,
      position,
      status,
      joiningDate,
      monthlySalary
    } = req.body;

    // REQUIRED FIELD VALIDATION
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Employee name and email are required."
      });
    }

    // SALARY VALIDATION
    const salary =
      monthlySalary === undefined
        ? 0
        : Number(monthlySalary);

    if (
      monthlySalary === null ||
      (typeof monthlySalary === "string" && !monthlySalary.trim()) ||
      !Number.isFinite(salary) ||
      salary < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid monthly salary."
      });
    }

    // CHECK DUPLICATE EMAIL
    const existingEmployee = await Employee.findOne({
      email: email.trim().toLowerCase()
    });

    if (existingEmployee) {
      return res.status(409).json({
        success: false,
        message: "This employee email already exists."
      });
    }

    // CREATE EMPLOYEE
    const employee = await Employee.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || "",
      department: department || "",
      position: position || "",
      monthlySalary: salary,
      status: status || "Active",
      joiningDate: joiningDate || Date.now()
    });

    res.status(201).json({
      success: true,
      message: "Employee added successfully.",
      employee
    });

  } catch (error) {

    console.error("Add employee error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This employee email already exists."
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Failed to add employee."
    });
  }
});


// =====================================================
// PUT - UPDATE EMPLOYEE
// =====================================================

router.put("/:id", async (req, res) => {
  try {

    const { id } = req.params;

    // VALIDATE MONGODB ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID."
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "department",
      "position",
      "status",
      "joiningDate"
    ];

    const updateData = {};

    // COPY ONLY ALLOWED FIELDS
    allowedFields.forEach(field => {
      if (
        Object.prototype.hasOwnProperty.call(req.body, field)
      ) {
        updateData[field] = req.body[field];
      }
    });

    // VALIDATE NAME
    if (
      Object.prototype.hasOwnProperty.call(updateData, "name")
    ) {
      if (
        typeof updateData.name !== "string" ||
        !updateData.name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Employee name cannot be empty."
        });
      }

      updateData.name = updateData.name.trim();
    }

    // VALIDATE EMAIL
    if (
      Object.prototype.hasOwnProperty.call(updateData, "email")
    ) {
      if (
        typeof updateData.email !== "string" ||
        !updateData.email.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email."
        });
      }

      updateData.email = updateData.email.trim().toLowerCase();

      const duplicate = await Employee.findOne({
        email: updateData.email,
        _id: { $ne: id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This email is already used by another employee."
        });
      }
    }

    // VALIDATE MONTHLY SALARY
    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        "monthlySalary"
      )
    ) {
      const salary = Number(req.body.monthlySalary);

      if (
        req.body.monthlySalary === null ||
        (typeof req.body.monthlySalary === "string" &&
          !req.body.monthlySalary.trim()) ||
        !Number.isFinite(salary) ||
        salary < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid monthly salary."
        });
      }

      updateData.monthlySalary = salary;
    }

    // NO VALID UPDATE FIELDS
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid employee details provided."
      });
    }

    // UPDATE EMPLOYEE
    const employee = await Employee.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        new: true,
        runValidators: true
      }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee updated successfully.",
      employee
    });

  } catch (error) {

    console.error("Update employee error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This employee email already exists."
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Failed to update employee."
    });
  }
});


// =====================================================
// DELETE - EMPLOYEE
// =====================================================

router.delete("/:id", async (req, res) => {
  try {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID."
      });
    }

    const employee = await Employee.findByIdAndDelete(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee deleted successfully."
    });

  } catch (error) {

    console.error("Delete employee error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete employee."
    });
  }
});

module.exports = router;
