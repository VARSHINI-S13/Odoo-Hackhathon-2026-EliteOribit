// Change this if your backend runs on a different host/port
const API_BASE = "http://localhost:5000/api";

const Api = {
  getToken() {
    return localStorage.getItem("dayflow_token");
  },
  setToken(token) {
    localStorage.setItem("dayflow_token", token);
  },
  clearToken() {
    localStorage.removeItem("dayflow_token");
    localStorage.removeItem("dayflow_user");
  },
  getUser() {
    const raw = localStorage.getItem("dayflow_user");
    return raw ? JSON.parse(raw) : null;
  },
  setUser(user) {
    localStorage.setItem("dayflow_user", JSON.stringify(user));
  },

  async request(path, { method = "GET", body, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth) {
      const token = this.getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    let data = {};
    try {
      data = await res.json();
    } catch (e) {
      /* no body */
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  },

  // ---- Auth ----
  registerCompany(payload) {
    return this.request("/auth/register-company", { method: "POST", body: payload, auth: false });
  },
  login(identifier, password) {
    return this.request("/auth/login", { method: "POST", body: { identifier, password }, auth: false });
  },
  createEmployee(payload) {
    return this.request("/auth/create-employee", { method: "POST", body: payload });
  },
  changePassword(payload) {
    return this.request("/auth/change-password", { method: "POST", body: payload });
  },
  me() {
    return this.request("/auth/me");
  },

  // ---- Employees ----
  listEmployees() {
    return this.request("/employees");
  },
  getEmployee(id) {
    return this.request(`/employees/${id}`);
  },
  updateMyProfile(payload) {
    return this.request("/employees/me", { method: "PATCH", body: payload });
  },
  updateEmployee(id, payload) {
    return this.request(`/employees/${id}`, { method: "PATCH", body: payload });
  },
  deleteEmployee(id) {
    return this.request(`/employees/${id}`, { method: "DELETE" });
  },

  // ---- Attendance ----
  checkIn() {
    return this.request("/attendance/check-in", { method: "POST" });
  },
  checkOut() {
    return this.request("/attendance/check-out", { method: "POST" });
  },
  myAttendance(month) {
    return this.request(`/attendance/me?month=${month || ""}`);
  },
  allAttendance(date) {
    return this.request(`/attendance/all?date=${date || ""}`);
  },

  // ---- Time off ----
  myBalances() {
    return this.request("/timeoff/balances");
  },
  createTimeOffRequest(payload) {
    return this.request("/timeoff/request", { method: "POST", body: payload });
  },
  myTimeOffRequests() {
    return this.request("/timeoff/me");
  },
  allTimeOffRequests() {
    return this.request("/timeoff/all");
  },
  decideTimeOffRequest(id, status, adminComment) {
    return this.request(`/timeoff/${id}/decision`, { method: "PATCH", body: { status, adminComment } });
  },
  setAllocation(userId, type, allocatedDays) {
    return this.request(`/timeoff/allocation/${userId}`, {
      method: "PATCH",
      body: { type, allocatedDays },
    });
  },
    // ---- Notifications ----
  listNotifications(unreadOnly) {
    return this.request(`/notifications${unreadOnly ? "?unreadOnly=true" : ""}`);
  },
  markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: "PATCH" });
  },
  markAllNotificationsRead() {
    return this.request("/notifications/read-all", { method: "PATCH" });
  },
  deleteNotification(id) {
    return this.request(`/notifications/${id}`, { method: "DELETE" });
  },

  // ---- Salary ----
  getSalary(userId) {
    return this.request(`/salary/${userId}`);
  },
  setSalary(userId, payload) {
    return this.request(`/salary/${userId}`, { method: "PUT", body: payload });
  },
  getPayslip(userId, month) {
    return this.request(`/salary/${userId}/payslip?month=${month || ""}`);
  },
};

// Redirects to sign-in if there's no token. Call at top of protected pages.
function requireAuth() {
  if (!Api.getToken()) {
    window.location.href = "index.html";
  }
}

function logout() {
  Api.clearToken();
  window.location.href = "index.html";
}

function initials(firstName, lastName) {
  return `${(firstName || "?")[0] || ""}${(lastName || "")[0] || ""}`.toUpperCase();
}
