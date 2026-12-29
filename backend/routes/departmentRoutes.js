
const express = require("express");
const Department = require("../models/Department");
const Employee = require("../models/Employee");
const protect = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

// GET - ALL DEPARTMENTS
router.get("/", async (req, res) => {
  try {
    const departments = await Department.find()
      .sort({ createdAt: 1 })
      .select("name");

    res.status(200).json({
      success: true,
      departments: departments.map(dept => dept.name)
    });

  } catch (error) {
    console.error("Fetch departments error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch departments"
    });
  }
});

// POST - ADD DEPARTMENT
router.post("/", async (req, res) => {
  try {
    const name = req.body.name?.trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Department name is required"
      });
    }

    const existing = await Department.findOne({
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "This department already exists"
      });
    }

    const department = await Department.create({ name });

    res.status(201).json({
      success: true,
      message: "Department created successfully",
      department
    });

  } catch (error) {
    console.error("Add department error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create department"
    });
  }
});

// PUT - RENAME DEPARTMENT
router.put("/:oldName", async (req, res) => {
  try {
    const oldName = req.params.oldName;
    const newName = req.body.name?.trim();

    if (!newName) {
      return res.status(400).json({
        success: false,
        message: "New department name is required"
      });
    }

    const department = await Department.findOne({
      name: oldName
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    const duplicate = await Department.findOne({
      name: {
        $regex: `^${newName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i"
      },
      _id: { $ne: department._id }
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This department already exists"
      });
    }

    department.name = newName;
    await department.save();

    // Update assigned employees in MongoDB
    await Employee.updateMany(
      { department: oldName },
      { $set: { department: newName } }
    );

    res.status(200).json({
      success: true,
      message: "Department updated successfully",
      department
    });

  } catch (error) {
    console.error("Update department error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update department"
    });
  }
});

// DELETE - DEPARTMENT
router.delete("/:name", async (req, res) => {
  try {
    const name = req.params.name;

    const department = await Department.findOne({ name });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found"
      });
    }

    const employeeCount = await Employee.countDocuments({
      department: name
    });

    if (employeeCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete ${name}. ${employeeCount} employee(s) are assigned to this department. Reassign them first.`
      });
    }

    await Department.findByIdAndDelete(department._id);

    res.status(200).json({
      success: true,
      message: "Department deleted successfully"
    });

  } catch (error) {
    console.error("Delete department error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete department"
    });
  }
});

module.exports = router;
