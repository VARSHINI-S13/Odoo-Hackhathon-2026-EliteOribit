const Notification = require("../models/Notification");
const User = require("../models/User");

/**
 * Creates a single notification for one user.
 */
async function notifyUser({ userId, type, title, message, link = "", relatedId = null }) {
  return Notification.create({ userId, type, title, message, link, relatedId });
}

/**
 * Creates the same notification for every Admin/HR user in a company.
 * Used e.g. when an employee submits a new leave request.
 */
async function notifyAdmins({ companyCode, type, title, message, link = "", relatedId = null }) {
  const admins = await User.find({ companyCode, role: "Admin" }).select("_id");
  if (admins.length === 0) return [];

  const docs = admins.map((admin) => ({
    userId: admin._id,
    type,
    title,
    message,
    link,
    relatedId,
  }));
  return Notification.insertMany(docs);
}

module.exports = { notifyUser, notifyAdmins };