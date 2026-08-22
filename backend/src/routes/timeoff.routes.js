const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const {
  myBalances,
  createRequest,
  myRequests,
  allRequests,
  decideRequest,
  setAllocation,
} = require("../controllers/timeoff.controller");

router.get("/balances", auth, myBalances);
router.post("/request", auth, createRequest);
router.get("/me", auth, myRequests);
router.get("/all", auth, requireRole("Admin"), allRequests);
router.patch("/:id/decision", auth, requireRole("Admin"), decideRequest);
router.patch("/allocation/:userId", auth, requireRole("Admin"), setAllocation);

module.exports = router;
