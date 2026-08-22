/**
 * Salary Calculation Engine
 * ---------------------------------
 * Each salary component is either:
 *   - Fixed:      value is a flat rupee amount
 *   - Percentage: value is a % of either the wage, or another named component
 *
 * Example (from spec):
 *   Basic Salary = 50% of wage        -> wage 50,000  => Basic = 25,000
 *   HRA          = 50% of Basic       -> Basic 25,000  => HRA   = 12,500
 *
 * Components may depend on other components, so we resolve them in
 * dependency order (topological sort) rather than assuming array order.
 */

function resolveComponents(monthWage, components) {
  const resolved = {}; // name -> amount
  const byName = {};
  components.forEach((c) => (byName[c.name] = c));

  const visiting = new Set();

  function resolveOne(name) {
    if (resolved[name] !== undefined) return resolved[name];
    if (visiting.has(name)) {
      throw new Error(`Circular dependency detected in salary components at "${name}"`);
    }
    const comp = byName[name];
    if (!comp) throw new Error(`Unknown salary component reference: "${name}"`);

    visiting.add(name);

    let amount;
    if (comp.type === "Fixed") {
      amount = comp.value;
    } else {
      // Percentage
      const base =
        comp.basedOn === "wage" || !comp.basedOn ? monthWage : resolveOne(comp.basedOn);
      amount = (comp.value / 100) * base;
    }

    visiting.delete(name);
    resolved[name] = Math.round(amount * 100) / 100;
    return resolved[name];
  }

  components.forEach((c) => resolveOne(c.name));
  return resolved;
}

function resolveDeduction(monthWage, resolvedComponents, deduction) {
  if (!deduction || !deduction.value) return 0;
  const base =
    deduction.basedOn === "wage" || !deduction.basedOn
      ? monthWage
      : resolvedComponents[deduction.basedOn] ?? monthWage;

  const amount =
    deduction.type === "Fixed" ? deduction.value : (deduction.value / 100) * base;
  return Math.round(amount * 100) / 100;
}

/**
 * Computes the full payslip breakdown for a given salary structure.
 * Also validates that the sum of earning components does not exceed monthWage.
 */
function computeSalaryBreakdown(salaryStructure) {
  const { monthWage, components = [], pf, professionalTax } = salaryStructure;

  const resolvedComponents = resolveComponents(monthWage, components);
  const totalComponents = Object.values(resolvedComponents).reduce((a, b) => a + b, 0);

  const isOverBudget = totalComponents > monthWage + 0.01; // small float tolerance

  const pfAmount = resolveDeduction(monthWage, resolvedComponents, pf);
  const professionalTaxAmount = resolveDeduction(monthWage, resolvedComponents, professionalTax);

  const totalDeductions = pfAmount + professionalTaxAmount;
  const netSalary = Math.round((totalComponents - totalDeductions) * 100) / 100;

  return {
    monthWage,
    components: resolvedComponents,
    totalComponents: Math.round(totalComponents * 100) / 100,
    isOverBudget, // true if components sum exceeds wage -> should be flagged to Admin
    deductions: {
      pf: pfAmount,
      professionalTax: professionalTaxAmount,
      total: Math.round(totalDeductions * 100) / 100,
    },
    netSalary,
  };
}

/**
 * Computes payable days for a payroll period, reducing for unpaid leave
 * and missing/absent attendance days, per the spec:
 * "Any unpaid leave or missing attendance days should automatically
 *  reduce the number of payable days during payroll computation."
 */
function computePayableDays({ totalWorkingDays, absentDays = 0, unpaidLeaveDays = 0 }) {
  const payableDays = Math.max(totalWorkingDays - absentDays - unpaidLeaveDays, 0);
  return payableDays;
}

/**
 * Pro-rates net salary based on payable days vs total working days in the period.
 */
function prorateSalary(netSalary, payableDays, totalWorkingDays) {
  if (totalWorkingDays <= 0) return 0;
  const prorated = (netSalary / totalWorkingDays) * payableDays;
  return Math.round(prorated * 100) / 100;
}

module.exports = {
  computeSalaryBreakdown,
  computePayableDays,
  prorateSalary,
};
