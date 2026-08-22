const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    loginId: { type: String, required: true, unique: true }, // e.g. 0C3D3C0A220001
    companyCode: { type: String, required: true },
    companyName: { type: String },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String },
    password: { type: String, required: true }, // bcrypt hash
    mustChangePassword: { type: Boolean, default: true },
    role: { type: String, enum: ["Admin", "Employee"], default: "Employee" },

    yearOfJoining: { type: Number, required: true },
    serialNo: { type: Number, required: true },

    profilePic: { type: String, default: "" },
    department: { type: String, default: "" },
    jobTitle: { type: String, default: "" },
    manager: { type: String, default: "" },
    address: { type: String, default: "" },
    dateOfBirth: { type: Date },

    about: { type: String, default: "" },
    skills: [{ type: String }],
    interests: [{ type: String }],
    certifications: [{ type: String }],

    // live status: derived but cached for quick dashboard reads
    status: {
      type: String,
      enum: ["Present", "Absent", "HalfDay", "Leave"],
      default: "Absent",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
