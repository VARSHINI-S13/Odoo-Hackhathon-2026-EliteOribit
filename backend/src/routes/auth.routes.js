const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const {
  registerCompany,
  createEmployee,
  login,
  changePassword,
  me,
} = require("../controllers/auth.controller");

router.post("/register-company", registerCompany);
router.post("/login", login);

router.post("/create-employee", auth, requireRole("Admin"), createEmployee);
router.post("/change-password", auth, changePassword);
router.get("/me", auth, me);

module.exports = router;
