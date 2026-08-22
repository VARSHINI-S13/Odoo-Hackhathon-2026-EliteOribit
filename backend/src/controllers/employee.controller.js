const User = require("../models/User");
const bcrypt = require("bcryptjs");

// GET /api/employees  -> cards grid data (all employees in company)
async function listEmployees(req, res) {
  const me = await User.findById(req.user.id);
  const employees = await User.find({ companyCode: me.companyCode })
    .select("-password")
    .sort({ firstName: 1 });
  res.json({ employees });
}

// GET /api/employees/:id -> view-only profile (for cards click-through)
async function getEmployee(req, res) {
  const me = await User.findById(req.user.id);
  const employee = await User.findOne({ _id: req.params.id, companyCode: me.companyCode }).select(
    "-password"
  );
  if (!employee) return res.status(404).json({ message: "Employee not found." });

  const isOwnProfile = String(employee._id) === String(req.user.id);
  const canSeeSalary = req.user.role === "Admin" || isOwnProfile === false ? req.user.role === "Admin" : false;

  res.json({ employee, isOwnProfile, canSeeSalary: req.user.role === "Admin" });
}

// PATCH /api/employees/me -> employee edits limited fields (address, phone, pic)
async function updateMyProfile(req, res) {
  const allowed = ["phone", "address", "profilePic", "about", "skills", "interests", "certifications"];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const updated = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select(
    "-password"
  );
  res.json({ message: "Profile updated.", user: updated });
}

// PATCH /api/employees/:id -> Admin edits any employee's full details
async function updateEmployee(req, res) {
  const allowed = [
    "firstName",
    "lastName",
    "phone",
    "address",
    "department",
    "jobTitle",
    "manager",
    "profilePic",
    "dateOfBirth",
    "about",
    "skills",
    "interests",
    "certifications",
    "role",
  ];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const me = await User.findById(req.user.id);
  const updated = await User.findOneAndUpdate(
    { _id: req.params.id, companyCode: me.companyCode },
    updates,
    { new: true }
  ).select("-password");

  if (!updated) return res.status(404).json({ message: "Employee not found." });
  res.json({ message: "Employee updated.", user: updated });
}

// DELETE /api/employees/:id -> Admin removes an employee
async function deleteEmployee(req, res) {
  const me = await User.findById(req.user.id);
  const deleted = await User.findOneAndDelete({ _id: req.params.id, companyCode: me.companyCode });
  if (!deleted) return res.status(404).json({ message: "Employee not found." });
  res.json({ message: "Employee removed." });
}

module.exports = {
  listEmployees,
  getEmployee,
  updateMyProfile,
  updateEmployee,
  deleteEmployee,
};
