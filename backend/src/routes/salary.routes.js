const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const { getSalary, setSalary, getPayslip } = require("../controllers/salary.controller");

router.get("/:userId", auth, getSalary);
router.put("/:userId", auth, requireRole("Admin"), setSalary);
router.get("/:userId/payslip", auth, getPayslip);

module.exports = router;
