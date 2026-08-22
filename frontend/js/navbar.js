// Renders the top navigation bar into #navbar-root on every protected page.
function renderNavbar(activePage) {
  const user = Api.getUser();
  if (!user) return;

  const root = document.getElementById("navbar-root");
  if (!root) return;

  const links = [
    { href: "dashboard.html", label: "Employees", key: "dashboard" },
    { href: "attendance.html", label: "Attendance", key: "attendance" },
    { href: "timeoff.html", label: "Time Off", key: "timeoff" },
  ];

  const linksHtml = links
    .map(
      (l) =>
        `<a href="${l.href}" class="${l.key === activePage ? "active" : ""}">${l.label}</a>`
    )
    .join("");

  root.innerHTML = `
    <div class="topnav">
      <div class="brand"><span class="logo-dot"></span> Dayflow</div>
      <div class="nav-links">${linksHtml}</div>
      <div class="right">
        <div class="bell-wrap" id="bellWrap">
          <button class="bell-btn" id="bellBtn" title="Notifications">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <span class="bell-badge" id="bellBadge" style="display:none;">0</span>
          </button>
          <div class="dropdown notif-dropdown" id="notifDropdown">
            <div class="notif-header">
              <span>Notifications</span>
              <button id="markAllReadBtn">Mark all read</button>
            </div>
            <div id="notifList" class="notif-list">
              <div class="notif-empty">Loading...</div>
            </div>
          </div>
        </div>
        <span class="status-dot ${user.status || "Absent"}" id="navStatusDot" title="${user.status || "Absent"}"></span>
        <div class="avatar" id="avatarBtn">
          ${user.profilePic ? `<img src="${user.profilePic}" />` : initials(user.firstName, user.lastName)}
        </div>
        <div class="dropdown" id="avatarDropdown">
          <a href="profile.html?id=${user._id || user.id}">My Profile</a>
          <button id="logoutBtn">Log Out</button>
        </div>
      </div>
    </div>
  `;

  const avatarBtn = document.getElementById("avatarBtn");
  const dropdown = document.getElementById("avatarDropdown");
  avatarBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeNotifDropdown();
    dropdown.classList.toggle("open");
  });
  document.addEventListener("click", () => dropdown.classList.remove("open"));
  document.getElementById("logoutBtn").addEventListener("click", logout);

  initNotifications();
}

// ---- Notifications ----
let notifPollTimer = null;

function closeNotifDropdown() {
  const d = document.getElementById("notifDropdown");
  if (d) d.classList.remove("open");
}

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

async function refreshNotifications() {
  try {
    const { notifications, unreadCount } = await Api.listNotifications();
    const badge = document.getElementById("bellBadge");
    const list = document.getElementById("notifList");
    if (!badge || !list) return;

    if (unreadCount > 0) {
      badge.textContent = unreadCount > 9 ? "9+" : unreadCount;
      badge.style.display = "inline-flex";
    } else {
      badge.style.display = "none";
    }

    if (notifications.length === 0) {
      list.innerHTML = `<div class="notif-empty">You're all caught up.</div>`;
      return;
    }

    list.innerHTML = notifications
      .map(
        (n) => `
      <div class="notif-item ${n.read ? "" : "unread"}" data-id="${n._id}" data-link="${n.link || ""}">
        <div class="notif-title">${n.title}</div>
        <div class="notif-msg">${n.message}</div>
        <div class="notif-time">${timeAgo(n.createdAt)}</div>
      </div>
    `
      )
      .join("");

    list.querySelectorAll(".notif-item").forEach((item) => {
      item.addEventListener("click", async () => {
        const id = item.dataset.id;
        try {
          await Api.markNotificationRead(id);
        } catch (e) {
          /* ignore */
        }
        if (item.dataset.link) {
          window.location.href = item.dataset.link;
        } else {
          refreshNotifications();
        }
      });
    });
  } catch (err) {
    console.error("Failed to load notifications", err);
  }
}

function initNotifications() {
  const bellBtn = document.getElementById("bellBtn");
  const notifDropdown = document.getElementById("notifDropdown");
  if (!bellBtn) return;

  bellBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("avatarDropdown")?.classList.remove("open");
    notifDropdown.classList.toggle("open");
    if (notifDropdown.classList.contains("open")) refreshNotifications();
  });
  document.addEventListener("click", () => notifDropdown.classList.remove("open"));
  notifDropdown.addEventListener("click", (e) => e.stopPropagation());

  document.getElementById("markAllReadBtn").addEventListener("click", async (e) => {
    e.stopPropagation();
    try {
      await Api.markAllNotificationsRead();
      refreshNotifications();
    } catch (err) {
      console.error(err);
    }
  });

  refreshNotifications();
  if (notifPollTimer) clearInterval(notifPollTimer);
  notifPollTimer = setInterval(refreshNotifications, 30000); // poll every 30s
}