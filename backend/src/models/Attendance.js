const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // stored as YYYY-MM-DD for easy querying
    checkIn: { type: String, default: null }, // "HH:mm"
    checkOut: { type: String, default: null },
    workHours: { type: Number, default: 0 },
    extraHours: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Present", "Absent", "HalfDay", "Leave"],
      default: "Absent",
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
