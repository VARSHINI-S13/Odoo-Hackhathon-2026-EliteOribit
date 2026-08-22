const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const {
  checkIn,
  checkOut,
  myAttendance,
  allAttendance,
} = require("../controllers/attendance.controller");

router.post("/check-in", auth, checkIn);
router.post("/check-out", auth, checkOut);
router.get("/me", auth, myAttendance);
router.get("/all", auth, requireRole("Admin"), allAttendance);

module.exports = router;
