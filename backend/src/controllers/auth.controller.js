const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { generateLoginId, generateTempPassword } = require("../utils/loginIdGenerator");

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, loginId: user.loginId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

/**
 * POST /api/auth/register-company
 * Used ONCE by a company to create their account + the first Admin/HR user.
 * (This maps to the "Sign Up" screen with Company Name / Logo / Admin details.)
 */
async function registerCompany(req, res) {
  try {
    const { companyName, firstName, lastName, email, phone, password } = req.body;

    if (!companyName || !firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    // Generate a simple company code from the company name (e.g. "0C")
    const companyCode = companyName
      .replace(/[^a-zA-Z]/g, "")
      .substring(0, 2)
      .toUpperCase()
      .padEnd(2, "X");

    const yearOfJoining = new Date().getFullYear();
    const { loginId, serialNo } = await generateLoginId({
      companyCode,
      firstName,
      lastName,
      yearOfJoining,
    });

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      loginId,
      companyCode,
      companyName,
      firstName,
      lastName,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword,
      role: "Admin",
      yearOfJoining,
      serialNo,
      mustChangePassword: false, // admin chose their own password at signup
      status: "Absent",
    });

    const token = signToken(admin);
    return res.status(201).json({
      message: "Company and admin account created.",
      token,
      user: sanitize(admin),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error during registration." });
  }
}

/**
 * POST /api/auth/create-employee
 * Admin/HR only. Creates a new Employee (or HR) with an auto-generated
 * loginId and a system-generated temp password.
 */
async function createEmployee(req, res) {
  try {
    const { firstName, lastName, email, phone, role, department, jobTitle } = req.body;

    if (!firstName || !lastName || !email) {
      return res.status(400).json({ message: "First name, last name and email are required." });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const adminUser = await User.findById(req.user.id);
    const yearOfJoining = new Date().getFullYear();

    const { loginId, serialNo } = await generateLoginId({
      companyCode: adminUser.companyCode,
      firstName,
      lastName,
      yearOfJoining,
    });

    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const newUser = await User.create({
      loginId,
      companyCode: adminUser.companyCode,
      companyName: adminUser.companyName,
      firstName,
      lastName,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword,
      role: role === "Admin" ? "Admin" : "Employee",
      department,
      jobTitle,
      yearOfJoining,
      serialNo,
      mustChangePassword: true,
      status: "Absent",
    });

    // In production: email the loginId + tempPassword to the employee.
    return res.status(201).json({
      message: "Employee created successfully.",
      loginId,
      tempPassword, // returned once so Admin can share it; not retrievable again
      user: sanitize(newUser),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error creating employee." });
  }
}

/**
 * POST /api/auth/login
 * Accepts loginId OR email + password.
 */
async function login(req, res) {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: "Login ID/Email and password are required." });
    }

    const user = await User.findOne({
      $or: [{ loginId: identifier }, { email: identifier.toLowerCase() }],
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const token = signToken(user);
    return res.json({
      message: "Login successful.",
      token,
      user: sanitize(user),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error during login." });
  }
}

/**
 * POST /api/auth/change-password
 */
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(401).json({ message: "Current password is incorrect." });

    user.password = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    await user.save();

    return res.json({ message: "Password updated successfully." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error changing password." });
  }
}

async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found." });
  return res.json({ user: sanitize(user) });
}

function sanitize(user) {
  const obj = user.toObject ? user.toObject() : user;
  delete obj.password;
  return obj;
}

module.exports = { registerCompany, createEmployee, login, changePassword, me };
