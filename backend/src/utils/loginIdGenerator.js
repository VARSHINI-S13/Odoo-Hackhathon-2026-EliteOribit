const User = require("../models/User");

/**
 * Generates a Login ID in the format:
 * [CompanyCode][First2LettersFirstName][First2LettersLastName][YearOfJoining][Serial(4 digits)]
 * Example: 0C 3D 3C 0A22 0001  ->  "0C3D3C0A220001"
 *
 * NOTE: The wireframe encodes letters/numbers together (e.g. "0A22" for year 2022).
 * We keep it simple & deterministic: company code + 2 letters of first name +
 * 2 letters of last name + full year + 4-digit serial, all uppercased.
 */
async function generateLoginId({ companyCode, firstName, lastName, yearOfJoining }) {
  const first2 = firstName.substring(0, 2).toUpperCase().padEnd(2, "X");
  const last2 = lastName.substring(0, 2).toUpperCase().padEnd(2, "X");
  const year = String(yearOfJoining);

  // Find how many users already joined in this year for this company to get next serial
  const countThisYear = await User.countDocuments({
    companyCode,
    yearOfJoining,
  });

  const serialNo = countThisYear + 1;
  const serialStr = String(serialNo).padStart(4, "0");

  const loginId = `${companyCode}${first2}${last2}${year}${serialStr}`;

  return { loginId, serialNo };
}

/**
 * Generates a random temporary password for a newly created user.
 * The user is required to change it on first login (mustChangePassword flag).
 */
function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let pwd = "";
  for (let i = 0; i < 10; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

module.exports = { generateLoginId, generateTempPassword };
