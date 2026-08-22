# Odoo-Hackhathon-2026-EliteOribit
# Dayflow — Human Resource Management System

Full-stack HRMS built for the hackathon problem statement: authentication with
auto-generated Login IDs, employee dashboard with live status, attendance
check-in/out, salary structure engine (fixed/percentage components with
dependency resolution), and time-off request/approval workflow.

**Stack**
- Backend: Node.js + Express + MongoDB (Mongoose) + JWT auth
- Frontend: Plain HTML + CSS + JavaScript (no build step, no framework)

---

## 1. Prerequisites

Install these before you start:

| Tool | Version | Check with |
|---|---|---|
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |
| MongoDB | 6+ (local) or a free MongoDB Atlas cluster | `mongod --version` |

**Don't want to install MongoDB locally?** Use a free cloud cluster instead —
go to https://www.mongodb.com/cloud/atlas, create a free (M0) cluster, and
grab the connection string. You'll paste it into `.env` in step 3.

---

## 2. Project structure

```
dayflow-hrms/
├── backend/          # Node.js + Express API
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/          # User, Attendance, TimeOff, SalaryStructure
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/      # JWT auth + role guard
│   │   ├── utils/           # loginId generator + salary engine
│   │   └── server.js
│   ├── package.json
│   └── .env.example
│
└── frontend/         # Plain HTML/CSS/JS
    ├── index.html         # Sign In / Sign Up
    ├── dashboard.html     # Employee cards grid + check-in widget
    ├── profile.html        # View/edit profile, Salary tab (Admin), Security tab
    ├── attendance.html     # Own view (Employee) / All-employees view (Admin)
    ├── timeoff.html         # Balances + requests (Employee) / Approvals + allocation (Admin)
    ├── css/style.css
    └── js/ (api.js, navbar.js)
```

---

## 3. Backend setup

```bash
cd dayflow-hrms/backend
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `.env` and fill in:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/dayflow_hrms
JWT_SECRET=replace_this_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://127.0.0.1:5500
```

- If using **local MongoDB**, the default `MONGO_URI` above works as long as
  `mongod` is running (see step 4).
- If using **MongoDB Atlas**, replace `MONGO_URI` with your Atlas connection
  string, e.g. `mongodb+srv://user:password@cluster0.mongodb.net/dayflow_hrms`.
- `CLIENT_ORIGIN` should match wherever you serve the frontend from (see step 5).
  If you're not sure, you can temporarily set it to `*` during development.

Generate a real secret instead of the placeholder:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Paste the output into `JWT_SECRET`.

---

## 4. Start MongoDB (skip if using Atlas)

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Windows:** install MongoDB Community Server from mongodb.com, it installs
as a service and starts automatically. Otherwise run `mongod` from the
install directory's `bin` folder.

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install -y mongodb
sudo systemctl start mongodb
```

Verify it's running:
```bash
mongosh   # should connect without error; type `exit` to leave
```

---

## 5. Start the backend

```bash
cd dayflow-hrms/backend
npm run dev      # uses nodemon, auto-restarts on file changes
# or
npm start        # plain node, no auto-restart
```

You should see:
```
[DB] MongoDB connected: mongodb://127.0.0.1:27017/dayflow_hrms
[Server] Dayflow HRMS API running on http://localhost:5000
```

Sanity check in your browser or via curl:
```bash
curl http://localhost:5000/api/health
# {"status":"ok","service":"dayflow-hrms-api"}
```

---

## 6. Start the frontend

The frontend is plain static HTML/CSS/JS — no build step needed. Serve it
with any static file server so `fetch()` calls work correctly (opening the
HTML file directly via `file://` will cause CORS issues).

**Easiest option — VS Code Live Server extension:**
Right-click `frontend/index.html` → "Open with Live Server". It usually
serves on `http://127.0.0.1:5500`.

**Or use Python's built-in server:**
```bash
cd dayflow-hrms/frontend
python3 -m http.server 5500
```
Then open `http://localhost:5500` in your browser.

**Or use Node's `http-server`:**
```bash
npm install -g http-server
cd dayflow-hrms/frontend
http-server -p 5500
```

> **Important:** Whatever port you serve the frontend on must match the
> `CLIENT_ORIGIN` value in `backend/.env`, or the API will block requests
> with a CORS error. Restart the backend after changing `.env`.

If your backend runs on a different host/port than `http://localhost:5000`,
update the `API_BASE` constant at the top of `frontend/js/api.js`.

---

## 7. First-time usage walkthrough

1. Open the frontend in your browser → you'll land on the **Sign In / Sign Up** page.
2. Click **Sign Up (New Company)** and fill in your company name and your own
   details. This creates your company account *and* your Admin user in one step.
   You'll be auto-logged in and redirected to the dashboard.
3. On the **Employees** dashboard, click **+ Add Employee** (visible to Admins
   only) to create employee accounts. The system auto-generates each
   employee's **Login ID** and a **temporary password** — copy these and
   share them with the employee (in a real deployment this would be emailed).
4. Employees sign in with their Login ID (or email) + the temp password, then
   should change their password from **My Profile → Security**.
5. Everyone can **Check In / Check Out** from the floating widget on the
   dashboard — this updates their live status dot (green = present).
6. Admins can open any employee's card to view their profile, edit details,
   and set their **Salary Structure** (Salary Info tab) — components can be
   Fixed amounts or Percentages of the wage or another component (e.g. HRA =
   50% of Basic), and the system validates the total doesn't exceed the wage.
7. Employees apply for time off from the **Time Off** page (Paid Time Off,
   Sick Leave — requires an attachment, or Unpaid Leave). Admins approve or
   reject requests from the same page's Admin view, and manage each
   employee's day allocation under the **Allocation** tab.

---

## 8. API reference (quick summary)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register-company` | Public | Create company + first Admin |
| POST | `/api/auth/login` | Public | Sign in with loginId/email + password |
| POST | `/api/auth/create-employee` | Admin | Create employee (auto loginId + temp password) |
| POST | `/api/auth/change-password` | Authenticated | Change own password |
| GET | `/api/auth/me` | Authenticated | Get current user |
| GET | `/api/employees` | Authenticated | List all employees (for dashboard cards) |
| GET | `/api/employees/:id` | Authenticated | Get one employee's profile |
| PATCH | `/api/employees/me` | Authenticated | Edit own limited fields |
| PATCH | `/api/employees/:id` | Admin | Edit any employee's full details |
| DELETE | `/api/employees/:id` | Admin | Remove an employee |
| POST | `/api/attendance/check-in` | Authenticated | Check in for today |
| POST | `/api/attendance/check-out` | Authenticated | Check out for today |
| GET | `/api/attendance/me?month=YYYY-MM` | Authenticated | Own attendance for a month |
| GET | `/api/attendance/all?date=YYYY-MM-DD` | Admin | All employees' attendance for a day |
| GET | `/api/timeoff/balances` | Authenticated | Own PTO/Sick balances |
| POST | `/api/timeoff/request` | Authenticated | Submit a time-off request |
| GET | `/api/timeoff/me` | Authenticated | Own time-off requests |
| GET | `/api/timeoff/all` | Admin | All employees' requests |
| PATCH | `/api/timeoff/:id/decision` | Admin | Approve/reject a request |
| PATCH | `/api/timeoff/allocation/:userId` | Admin | Set an employee's leave allocation |
| GET | `/api/salary/:userId` | Admin or self | Get salary structure + computed breakdown |
| PUT | `/api/salary/:userId` | Admin | Create/update salary structure |
| GET | `/api/salary/:userId/payslip?month=YYYY-MM` | Admin or self | Prorated payslip for a month |

---

## 9. Troubleshooting

- **"Failed to fetch" in the browser console** → backend isn't running, or
  `API_BASE` in `frontend/js/api.js` doesn't match where the backend is
  actually running.
- **CORS error** → `CLIENT_ORIGIN` in `backend/.env` doesn't match the URL
  the frontend is served from. Update it and restart the backend (`npm run dev`
  picks this up automatically on restart, not live).
- **`ECONNREFUSED 127.0.0.1:27017`** → MongoDB isn't running. See step 4.
- **Salary won't save / "exceed the defined wage" error** → this is
  intentional validation: the sum of your salary components can't exceed the
  Month Wage. Adjust percentages/fixed values so they fit within it.
- **Time off request rejected with "Insufficient balance"** → the employee
  doesn't have enough allocated days left; an Admin can top up their
  allocation from Time Off → Allocation tab.

---

## 10. Next steps / stretch goals (not yet implemented)

- Email delivery of auto-generated Login ID + temp password on employee creation
- Analytics & reports dashboard (salary slips, attendance summaries as PDF/export)
- Push/email notifications for leave approvals
- File storage service for attachments/profile pictures (currently stored as
  base64 strings — fine for a demo, not for production scale)
