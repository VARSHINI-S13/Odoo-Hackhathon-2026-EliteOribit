const mongoose = require("mongoose");

const timeOffBalanceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["PaidTimeOff", "SickLeave"], required: true },
    allocatedDays: { type: Number, default: 0 },
    usedDays: { type: Number, default: 0 },
  },
  { timestamps: true }
);
timeOffBalanceSchema.index({ userId: 1, type: 1 }, { unique: true });

const timeOffRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["PaidTimeOff", "SickLeave", "Unpaid"], required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    remarks: { type: String, default: "" },
    attachment: { type: String, default: "" }, // required for SickLeave (certificate)
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    adminComment: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = {
  TimeOffBalance: mongoose.model("TimeOffBalance", timeOffBalanceSchema),
  TimeOffRequest: mongoose.model("TimeOffRequest", timeOffRequestSchema),
};
