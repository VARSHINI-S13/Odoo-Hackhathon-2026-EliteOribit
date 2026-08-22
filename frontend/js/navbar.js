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
    dropdown.classList.toggle("open");
  });
  document.addEventListener("click", () => dropdown.classList.remove("open"));
  document.getElementById("logoutBtn").addEventListener("click", logout);
}
