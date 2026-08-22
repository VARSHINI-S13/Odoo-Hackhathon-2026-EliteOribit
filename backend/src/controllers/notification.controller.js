const Notification = require("../models/Notification");

// GET /api/notifications?unreadOnly=true
async function listNotifications(req, res) {
  const filter = { userId: req.user.id };
  if (req.query.unreadOnly === "true") filter.read = false;

  const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(50);
  const unreadCount = await Notification.countDocuments({ userId: req.user.id, read: false });

  res.json({ notifications, unreadCount });
}

// PATCH /api/notifications/:id/read
async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { read: true },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: "Notification not found." });
  res.json({ notification });
}

// PATCH /api/notifications/read-all
async function markAllRead(req, res) {
  await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
  res.json({ message: "All notifications marked as read." });
}

// DELETE /api/notifications/:id
async function deleteNotification(req, res) {
  const deleted = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!deleted) return res.status(404).json({ message: "Notification not found." });
  res.json({ message: "Notification deleted." });
}

module.exports = { listNotifications, markRead, markAllRead, deleteNotification };