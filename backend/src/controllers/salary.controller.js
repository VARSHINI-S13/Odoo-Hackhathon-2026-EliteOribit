const SalaryStructure = require("../models/SalaryStructure");
const Attendance = require("../models/Attendance");
const { TimeOffRequest } = require("../models/TimeOff");
const {
  computeSalaryBreakdown,
  computePayableDays,
  prorateSalary,
} = require("../utils/salaryEngine");

// GET /api/salary/:userId  (Admin only, or self)
async function getSalary(req, res) {
  const targetId = req.params.userId;
  const isOwn = targetId === req.user.id;
  if (!isOwn && req.user.role !== "Admin") {
    return res.status(403).json({ message: "Not authorized to view this salary information." });
  }

  const structure = await SalaryStructure.findOne({ userId: targetId });
  if (!structure) {
    return res.json({ structure: null, breakdown: null });
  }

  const breakdown = computeSalaryBreakdown(structure);
  res.json({ structure, breakdown });
}

// PUT /api/salary/:userId  (Admin only) - create or replace salary structure
async function setSalary(req, res) {
  const { monthWage, components, pf, professionalTax, workingDaysPerWeek } = req.body;

  if (!monthWage || !Array.isArray(components)) {
    return res.status(400).json({ message: "monthWage and components[] are required." });
  }

  const yearlyWage = monthWage * 12;

  // Validate before saving
  const preview = computeSalaryBreakdown({ monthWage, components, pf, professionalTax });
  if (preview.isOverBudget) {
    return res.status(400).json({
      message: `Salary components (₹${preview.totalComponents}) exceed the defined wage (₹${monthWage}). Adjust component values.`,
      breakdown: preview,
    });
  }

  const structure = await SalaryStructure.findOneAndUpdate(
    { userId: req.params.userId },
    {
      userId: req.params.userId,
      monthWage,
      yearlyWage,
      workingDaysPerWeek: workingDaysPerWeek || 5,
      components,
      pf,
      professionalTax,
    },
    { new: true, upsert: true }
  );

  const breakdown = computeSalaryBreakdown(structure);
  res.json({ message: "Salary structure saved.", structure, breakdown });
}

// GET /api/salary/:userId/payslip?month=YYYY-MM  -> prorated payslip for a month
async function getPayslip(req, res) {
  const targetId = req.params.userId;
  const isOwn = targetId === req.user.id;
  if (!isOwn && req.user.role !== "Admin") {
    return res.status(403).json({ message: "Not authorized." });
  }

  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const structure = await SalaryStructure.findOne({ userId: targetId });
  if (!structure) {
    return res.status(404).json({ message: "No salary structure defined for this employee." });
  }

  const breakdown = computeSalaryBreakdown(structure);

  // Working days in month based on workingDaysPerWeek (approximate: weekdays only if 5)
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  let totalWorkingDays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const day = new Date(year, mon - 1, d).getDay(); // 0=Sun..6=Sat
    if (structure.workingDaysPerWeek >= 6 || (day !== 0 && day !== 6)) {
      totalWorkingDays++;
    }
  }

  const absentCount = await Attendance.countDocuments({
    userId: targetId,
    date: { $regex: `^${month}` },
    status: "Absent",
  });

  const unpaidLeaveRequests = await TimeOffRequest.find({
    userId: targetId,
    type: "Unpaid",
    status: "Approved",
    startDate: { $regex: `^${month}` },
  });
  const unpaidLeaveDays = unpaidLeaveRequests.reduce((sum, r) => {
    const s = new Date(r.startDate);
    const e = new Date(r.endDate);
    return sum + (Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1);
  }, 0);

  const payableDays = computePayableDays({
    totalWorkingDays,
    absentDays: absentCount,
    unpaidLeaveDays,
  });

  const proratedNet = prorateSalary(breakdown.netSalary, payableDays, totalWorkingDays);

  res.json({
    month,
    totalWorkingDays,
    payableDays,
    absentDays: absentCount,
    unpaidLeaveDays,
    fullBreakdown: breakdown,
    proratedNetSalary: proratedNet,
  });
}

module.exports = { getSalary, setSalary, getPayslip };
