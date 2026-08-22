const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // recipient
    type: {
      type: String,
      enum: [
        "LeaveRequested",   // sent to Admins when an employee submits a request
        "LeaveApproved",    // sent to the employee
        "LeaveRejected",    // sent to the employee
        "General",
      ],
      default: "General",
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: "" }, // e.g. "timeoff.html" for frontend routing
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null }, // e.g. the TimeOffRequest id
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);