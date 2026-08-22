const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const {
  listEmployees,
  getEmployee,
  updateMyProfile,
  updateEmployee,
  deleteEmployee,
} = require("../controllers/employee.controller");

router.get("/", auth, listEmployees);
router.patch("/me", auth, updateMyProfile);
router.get("/:id", auth, getEmployee);
router.patch("/:id", auth, requireRole("Admin"), updateEmployee);
router.delete("/:id", auth, requireRole("Admin"), deleteEmployee);

module.exports = router;
