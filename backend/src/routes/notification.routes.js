const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const {
  listNotifications,
  markRead,
  markAllRead,
  deleteNotification,
} = require("../controllers/notification.controller");

router.get("/", auth, listNotifications);
router.patch("/read-all", auth, markAllRead);
router.patch("/:id/read", auth, markRead);
router.delete("/:id", auth, deleteNotification);

module.exports = router;