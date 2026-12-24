# UserHub — Full-Stack User Management Dashboard with JWT Authentication

**Day 3: JWT Authentication & Middleware Guard (Level 3 – Complete Full-Stack Project)**

A secure, modular full-stack web application built on top of the Day 2 Mongoose User Management API. It adds complete user authentication (signup, login, logout), bcrypt password hashing, HTTP-only cookie JWT sessions, reusable Express authentication middleware, React Context session management, protected frontend routes, automated backend/frontend testing, and a modern SaaS dashboard interface.

---

## 1. Project Overview

UserHub upgrades the Day 2 REST API (`mongoose-schema-day-2`) into a full-stack application without breaking existing schema design, virtual properties (`fullName`), field-level validation, CRUD endpoints, or centralized error handling.

- **Day 2 Preserved:** `User` schema fields (`firstName`, `lastName`, `email`, `age`, `isActive`, `timestamps`, `fullName` virtual), `runValidators: true`, `returnDocument: "after"`, centralized `errorHandler.js`, and `/api/users` CRUD endpoints.
- **Day 3 Added:** Password hashing with `bcrypt`, JWT generation & HTTP-only cookie delivery, `protect` Express middleware (cookie + Bearer header support), `/api/auth` routes, React + Tailwind CSS dashboard (`frontend/`), `AuthContext` session restoration, 6 responsive screens, Jest + Supertest backend tests, Vitest + Testing Library frontend tests, genuine screenshots, and a professional PDF report.

---

## 2. Features

### Authentication & Security
- **Signup:** Validates name, email, password (min 6 chars), and confirm password on both frontend and backend; rejects duplicate emails (`409`); hashes passwords with `bcrypt`; never returns passwords in API responses.
- **Login:** Verifies credentials securely using `bcrypt.compare()`, issues a signed JWT inside an HTTP-only cookie (`SameSite=Lax` in dev, `Secure` + `SameSite=None` in production), and returns generic `401` messages to prevent account enumeration.
- **Logout:** Clears the HTTP-only authentication cookie server-side and resets React `AuthContext` state before redirecting to `/login`.
- **Session Restoration:** Checks `GET /api/auth/me` on app mount so refreshing the browser keeps authenticated users logged in without storing tokens in `localStorage`.
- **Express JWT Middleware (`protect`):** Reads JWT from the HTTP-only cookie (with `Authorization: Bearer <token>` fallback), verifies signature & expiration with `JWT_SECRET`, attaches `req.userId` and `req.user`, and returns HTTP `401` for missing, invalid, or expired tokens.

### Dashboard & User Management
- **Dashboard Overview:** Live stat cards (Total, Active, Inactive, Admin users) and recent users table fetched from protected `/api/users`.
- **User Management (CRUD):** Clean responsive table, debounced server-backed search (`?search=`), add/edit modal with field-level validation, delete confirmation dialog, loading/empty/error states, and toast notifications.
- **User Profile:** Displays authenticated user account details retrieved from `GET /api/auth/me` and logout action.
- **Unauthorized Screen:** Clear HTTP 401 Access Denied view with quick links back to Login and Signup.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, JavaScript, React Router v7, React Context API, Axios, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose 9, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `cors`, `dotenv` |
| **Testing** | Jest + Supertest (Backend API & middleware), Vitest + React Testing Library + jsdom (Frontend UI & Context) |

---

## 4. Project Folder Structure

```text
Mongoose/
├── mongoose-schema-day-2/          # Backend Express + Mongoose API (Day 2 upgraded for Day 3)
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js               # MongoDB connection setup
│   │   ├── controllers/
│   │   │   ├── auth.controller.js  # signup, login, logout, getMe handlers
│   │   │   └── user.controller.js  # Protected Day 2 CRUD + search handlers
│   │   ├── middleware/
│   │   │   ├── auth.js             # Reusable JWT verification middleware (protect)
│   │   │   └── errorHandler.js     # Centralized error handler (Validation, 11000, Cast, JWT)
│   │   ├── models/
│   │   │   └── User.js             # User schema, fullName virtual, bcrypt pre-save hook
│   │   ├── routes/
│   │   │   ├── auth.routes.js      # /api/auth/* routes
│   │   │   └── user.routes.js      # Protected /api/users/* routes
│   │   ├── tests/
│   │   │   └── auth.test.js        # 14 Jest + Supertest automated tests
│   │   ├── utils/
│   │   │   └── token.js            # JWT sign/verify & HTTP-only cookie helpers
│   │   ├── app.js                  # Express app, CORS, cookie-parser, routes
│   │   └── server.js               # Loads env, connects MongoDB, starts server
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── frontend/                       # React + Vite + Tailwind CSS Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx   # Delete confirmation dialog
│   │   │   ├── Layout.jsx          # Sidebar, header, mobile drawer, session badge
│   │   │   ├── Toast.jsx           # Toast notification provider
│   │   │   └── UserModal.jsx       # Create / Edit user modal with validation
│   │   ├── context/
│   │   │   └── AuthContext.jsx     # Global auth state & session restoration
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx       # Stats cards & recent users overview
│   │   │   ├── Login.jsx           # Screen 1 – Login
│   │   │   ├── Profile.jsx         # Screen 5 – User Profile
│   │   │   ├── Signup.jsx          # Screen 2 – Signup with password toggles
│   │   │   ├── Unauthorized.jsx    # Screen 6 – Access Denied (401)
│   │   │   └── Users.jsx           # Screen 4 – User Management CRUD table
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx  # Route guard redirecting guests to /login
│   │   ├── services/
│   │   │   └── api.js              # Axios instance with withCredentials & interceptors
│   │   ├── tests/
│   │   │   ├── auth.test.jsx       # 6 Vitest + Testing Library automated tests
│   │   │   └── setup.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── submission/
│   ├── screenshots/                # Genuine screenshots of running application & tests
│   └── Day-3-Project-Report.pdf    # Final Day 3 project report
└── README.md
```

---

## 5. Installation Instructions

Prerequisites: **Node.js v18+**, **npm**, and a running **MongoDB** instance (local MongoDB Community Server or MongoDB Atlas).

Clone or open the project directory:
```bash
cd Mongoose
```

---

## 6. Environment Variable Configuration

### Backend (`mongoose-schema-day-2/.env`)
Copy the example file:
```powershell
Copy-Item mongoose-schema-day-2\.env.example mongoose-schema-day-2\.env
```

Variables:
| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express HTTP server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/mongoose_user_db` |
| `JWT_SECRET` | Strong secret used to sign/verify JWTs | *(generate a 48-byte random hex string)* |
| `JWT_EXPIRES_IN` | Token & cookie expiration | `1d` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS | `http://localhost:5173` |
| `NODE_ENV` | `development` or `production` (`Secure` cookie flag) | `development` |

Generate a secure secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend (`frontend/.env`)
Optional — Vite proxies `/api` to `http://localhost:5000` in development by default:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Security note:** Never commit `.env` files to version control. Both `.gitignore` files exclude `.env`.

---

## 7. Backend Setup

```bash
cd mongoose-schema-day-2
npm install
npm run dev     # or: npm start
```
The API runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/`.

---

## 8. Frontend Setup

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The React dashboard runs at `http://localhost:5173`.

Build for production:
```bash
npm run build
```

---

## 9. API Endpoints

### Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register user, hash password with `bcrypt`, set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials, issue HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear the HTTP-only authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return currently authenticated user profile (no password) |

### User Management Endpoints (`/api/users`) — Protected by `protect` Middleware
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Protected | List all users (supports `?search=` by name or email) |
| `GET` | `/api/users/:id` | Protected | Get single user by MongoDB ObjectId |
| `POST` | `/api/users` | Protected | Create a new user (validates `firstName`, `lastName`, `email`, `age` 18–100) |
| `PUT` | `/api/users/:id` | Protected | Update user fields with `runValidators: true` |
| `DELETE` | `/api/users/:id` | Protected | Delete a user by ObjectId |

---

## 10. Authentication Flow

1. User submits **Signup** or **Login** form (`withCredentials: true`).
2. Express validates input, hashes/verifies password with `bcrypt`, signs a JWT with `JWT_SECRET`, and sets an **HTTP-only cookie** (`token`).
3. On subsequent API calls, the browser automatically includes the cookie (or clients can send `Authorization: Bearer <token>`).
4. `protect` middleware verifies signature & expiration, loads the user (excluding `password`), and attaches `req.userId` and `req.user`. Missing, tampered, or expired tokens return **HTTP 401**.
5. On page refresh, `AuthContext` calls `GET /api/auth/me` to restore the active session in memory.
6. On **Logout**, `POST /api/auth/logout` expires the cookie and React clears `user` state and redirects to `/login`.

---

## 11. How to Run Automated Tests

**Backend (Jest + Supertest — 14 tests):**
```bash
cd mongoose-schema-day-2
npm test
```

**Frontend (Vitest + React Testing Library — 6 tests):**
```bash
cd frontend
npm test
```

---

## 12. Screenshots & Project Report

Screenshots of the live application (Login, Signup, Dashboard, User Management, User Profile, Invalid Login Validation, Successful Authentication, Unauthorized HTTP 401 Response, and Automated Test Results) and the full PDF report (`Day-3-Project-Report.pdf`) are maintained locally inside `submission/` and excluded from GitHub via `.gitignore`.

| Deliverable | Description |
| :--- | :--- |
| `submission/screenshots/01-login.png` | Login page (Screen 1) |
| `submission/screenshots/02-signup.png` | Signup page with password toggles (Screen 2) |
| `submission/screenshots/03-dashboard.png` | Dashboard overview after browser refresh (Screen 3) |
| `submission/screenshots/04-users.png` | User Management CRUD table (Screen 4) |
| `submission/screenshots/05-profile.png` | User Profile screen (Screen 5) |
| `submission/screenshots/06-invalid-login.png` | Invalid login HTTP 401 validation alert |
| `submission/screenshots/07-auth-success.png` | Successful login redirect & toast confirmation |
| `submission/screenshots/08-unauthorized-api.png` | Live HTTP 401 responses & Unauthorized screen (Screen 6) |
| `submission/screenshots/09-test-results.png` | Jest (14/14) & Vitest (6/6) terminal output |
| `submission/Day-3-Project-Report.pdf` | Complete 11-page technical report |
