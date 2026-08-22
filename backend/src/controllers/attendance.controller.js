const Attendance = require("../models/Attendance");
const User = require("../models/User");

function todayStr() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function nowTimeStr() {
  return new Date().toTimeString().slice(0, 5); // HH:mm
}

function diffHours(checkIn, checkOut) {
  const [h1, m1] = checkIn.split(":").map(Number);
  const [h2, m2] = checkOut.split(":").map(Number);
  const minutes = h2 * 60 + m2 - (h1 * 60 + m1);
  return Math.max(Math.round((minutes / 60) * 100) / 100, 0);
}

const STANDARD_WORK_HOURS = 8;

// POST /api/attendance/check-in
async function checkIn(req, res) {
  const date = todayStr();
  let record = await Attendance.findOne({ userId: req.user.id, date });

  if (record && record.checkIn) {
    return res.status(400).json({ message: "You have already checked in today." });
  }

  if (!record) {
    record = new Attendance({ userId: req.user.id, date });
  }
  record.checkIn = nowTimeStr();
  record.status = "Present";
  await record.save();

  await User.findByIdAndUpdate(req.user.id, { status: "Present" });

  res.json({ message: "Checked in successfully.", record });
}

// POST /api/attendance/check-out
async function checkOut(req, res) {
  const date = todayStr();
  const record = await Attendance.findOne({ userId: req.user.id, date });

  if (!record || !record.checkIn) {
    return res.status(400).json({ message: "You must check in before checking out." });
  }
  if (record.checkOut) {
    return res.status(400).json({ message: "You have already checked out today." });
  }

  record.checkOut = nowTimeStr();
  const totalHours = diffHours(record.checkIn, record.checkOut);
  record.workHours = Math.min(totalHours, STANDARD_WORK_HOURS);
  record.extraHours = Math.max(totalHours - STANDARD_WORK_HOURS, 0);
  if (totalHours < STANDARD_WORK_HOURS / 2) {
    record.status = "HalfDay";
  }
  await record.save();

  res.json({ message: "Checked out successfully.", record });
}

// GET /api/attendance/me?month=YYYY-MM
async function myAttendance(req, res) {
  const month = req.query.month || todayStr().slice(0, 7);
  const records = await Attendance.find({
    userId: req.user.id,
    date: { $regex: `^${month}` },
  }).sort({ date: 1 });
  res.json({ records });
}

// GET /api/attendance/all?date=YYYY-MM-DD  (Admin/HR)
async function allAttendance(req, res) {
  const date = req.query.date || todayStr();
  const me = await User.findById(req.user.id);
  const companyUsers = await User.find({ companyCode: me.companyCode }).select("_id firstName lastName");
  const userIds = companyUsers.map((u) => u._id);

  const records = await Attendance.find({ userId: { $in: userIds }, date }).populate(
    "userId",
    "firstName lastName profilePic"
  );

  res.json({ date, records });
}

module.exports = { checkIn, checkOut, myAttendance, allAttendance };
