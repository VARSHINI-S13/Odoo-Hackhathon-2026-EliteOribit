const { notifyUser, notifyAdmins } = require("../utils/notify");

const TYPE_LABELS = {
  PaidTimeOff: "Paid Time Off",
  SickLeave: "Sick Leave",
  Unpaid: "Unpaid Leave",
};
const { TimeOffBalance, TimeOffRequest } = require("../models/TimeOff");
const User = require("../models/User");

function daysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1; // inclusive
  return Math.max(diff, 1);
}

// GET /api/timeoff/balances -> own balances (Paid Time Off + Sick Leave)
async function myBalances(req, res) {
  let balances = await TimeOffBalance.find({ userId: req.user.id });

  // Auto-provision default balances if none exist yet
  if (balances.length === 0) {
    balances = await TimeOffBalance.insertMany([
      { userId: req.user.id, type: "PaidTimeOff", allocatedDays: 24, usedDays: 0 },
      { userId: req.user.id, type: "SickLeave", allocatedDays: 7, usedDays: 0 },
    ]);
  }
  res.json({ balances });
}

// POST /api/timeoff/request
async function createRequest(req, res) {
  const { type, startDate, endDate, remarks, attachment } = req.body;

  if (!type || !startDate || !endDate) {
    return res.status(400).json({ message: "Type, start date and end date are required." });
  }
  if (type === "SickLeave" && !attachment) {
    return res.status(400).json({ message: "A certificate attachment is required for sick leave." });
  }

  const requestedDays = daysBetween(startDate, endDate);

  if (type !== "Unpaid") {
    const balance = await TimeOffBalance.findOne({ userId: req.user.id, type });
    const remaining = balance ? balance.allocatedDays - balance.usedDays : 0;
    if (requestedDays > remaining) {
      return res.status(400).json({
        message: `Insufficient balance. Requested ${requestedDays} day(s), only ${remaining} available.`,
      });
    }
  }

  const request = await TimeOffRequest.create({
    userId: req.user.id,
    type,
    startDate,
    endDate,
    remarks,
    attachment,
    status: "Pending",
  });

  res.status(201).json({ message: "Time off request submitted.", request });
}

// GET /api/timeoff/me
async function myRequests(req, res) {
  const requests = await TimeOffRequest.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ requests });
}

// GET /api/timeoff/all (Admin/HR)
async function allRequests(req, res) {
  const me = await User.findById(req.user.id);
  const companyUsers = await User.find({ companyCode: me.companyCode }).select("_id");
  const userIds = companyUsers.map((u) => u._id);

  const requests = await TimeOffRequest.find({ userId: { $in: userIds } })
    .populate("userId", "firstName lastName profilePic")
    .sort({ createdAt: -1 });

  res.json({ requests });
}

// PATCH /api/timeoff/:id/decision  { status: "Approved"|"Rejected", adminComment }
async function decideRequest(req, res) {
  const { status, adminComment } = req.body;
  if (!["Approved", "Rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be Approved or Rejected." });
  }

  const request = await TimeOffRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found." });
  if (request.status !== "Pending") {
    return res.status(400).json({ message: "This request has already been decided." });
  }

  request.status = status;
  request.adminComment = adminComment || "";
  await request.save();
    // Notify all Admins/HR in the company so they see it in their bell + approval queue
  const requester = await User.findById(req.user.id);
  await notifyAdmins({
    companyCode: requester.companyCode,
    type: "LeaveRequested",
    title: "New time off request",
    message: `${requester.firstName} ${requester.lastName} requested ${TYPE_LABELS[type]} (${startDate} to ${endDate}).`,
    link: "timeoff.html",
    relatedId: request._id,
  });

  // Deduct from balance only on approval, and only for non-unpaid types
  if (status === "Approved" && request.type !== "Unpaid") {
    const days = daysBetween(request.startDate, request.endDate);
    await TimeOffBalance.findOneAndUpdate(
      { userId: request.userId, type: request.type },
      { $inc: { usedDays: days } },
      { upsert: true }
    );
  }

  res.json({ message: `Request ${status.toLowerCase()}.`, request });
}
  // Notify the employee of the decision
  await notifyUser({
    userId: request.userId,
    type: status === "Approved" ? "LeaveApproved" : "LeaveRejected",
    title: `Time off ${status.toLowerCase()}`,
    message: `Your ${TYPE_LABELS[request.type]} request (${request.startDate} to ${request.endDate}) was ${status.toLowerCase()}.${
      adminComment ? ` Comment: ${adminComment}` : ""
    }`,
    link: "timeoff.html",
    relatedId: request._id,
  });

// PATCH /api/timeoff/allocation/:userId (Admin sets/updates balances)
async function setAllocation(req, res) {
  const { type, allocatedDays } = req.body;
  if (!["PaidTimeOff", "SickLeave"].includes(type) || allocatedDays === undefined) {
    return res.status(400).json({ message: "Valid type and allocatedDays are required." });
  }

  const balance = await TimeOffBalance.findOneAndUpdate(
    { userId: req.params.userId, type },
    { allocatedDays },
    { new: true, upsert: true }
  );

  res.json({ message: "Allocation updated.", balance });
}

module.exports = {
  myBalances,
  createRequest,
  myRequests,
  allRequests,
  decideRequest,
  setAllocation,
};
