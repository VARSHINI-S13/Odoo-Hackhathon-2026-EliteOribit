const mongoose = require("mongoose");

// Each component is either a Fixed amount, or a Percentage of the wage
// or a Percentage of another named component (e.g. HRA = 50% of Basic).
const componentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // e.g. "Basic Salary", "HRA"
    type: { type: String, enum: ["Fixed", "Percentage"], required: true },
    value: { type: Number, required: true }, // amount if Fixed, % if Percentage
    basedOn: { type: String, default: "wage" }, // "wage" or another component's name
  },
  { _id: false }
);

const deductionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Fixed", "Percentage"], default: "Percentage" },
    value: { type: Number, default: 0 },
    basedOn: { type: String, default: "wage" },
  },
  { _id: false }
);

const salarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    monthWage: { type: Number, required: true },
    yearlyWage: { type: Number, required: true },
    workingDaysPerWeek: { type: Number, default: 5 },
    components: [componentSchema],
    pf: deductionSchema,
    professionalTax: deductionSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.model("SalaryStructure", salarySchema);
