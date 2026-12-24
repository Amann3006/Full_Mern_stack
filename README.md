# UserHub — Context State, Hook Sync & JWT Auth Dashboard

**Level 3 – Complete Full-Stack Integration (React + Express + MongoDB + JWT)**

A secure, modular full-stack web application featuring centralized **React Context state management** (`AuthContext` + `UserContext`), reusable **custom hooks** (`useUsers`, `useUserDetails`, `useDebounce`), a centralized **Axios API layer** with `AbortController` cleanup, **loading/success/error states** across every screen, **JWT authentication & middleware guards**, and **36 automated tests** across frontend and backend.

---

## 1. Project Overview

UserHub connects a modern React 19 + Tailwind CSS dashboard to an Express 5 + MongoDB/Mongoose backend using clean, synchronized state management and dual-layer validation:

- **Context State & Hook Sync:** `UserContext` shares synchronized user records, live dashboard statistics (`GET /api/users/stats`), loading/error states, and CRUD mutations (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) across Dashboard, User Management, and User Details without stale UI or redundant API calls.
- **JWT Authentication & Security:** Salted `bcrypt` password hashing, HTTP-only JWT cookie sessions, reusable Express `protect` middleware (cookie + `Authorization: Bearer` header), credentialed CORS, and `ProtectedRoute` guards.

---

## 2. Features

- **Synchronized Global State (`UserContext` + `AuthContext`)** — Creating, editing, toggling status (`PATCH`), or deleting a user updates all active views immediately.
- **Custom React Hooks** — `useUsers`, `useUserDetails` (single-record fetch with `AbortController` cleanup), and `useDebounce` (prevents excessive search requests).
- **Centralized Axios Service (`src/services/api.js`)** — Reusable instance configured via `VITE_API_URL` (with Vite `/api` dev proxy fallback), `withCredentials: true`, request timeout, standardized error normalization, and cancellation detection.
- **Three-State UX Everywhere** — Every API-driven screen handles **Loading** (skeleton/spinner + disabled duplicate submits), **Success** (data + toast notifications), and **Error** (field-level errors, network/server alerts, and Retry buttons).
- **Complete Screens** — Login, Signup (with password toggles), Dashboard (live stats + recent users), User Management (search + status/role filters + Add/Edit modal + delete confirmation), User Details (`/users/:id` with 404 handling and status toggle), Profile, and Unauthorized (401).
- **Dual-Layer Validation** — Required fields, email format, age range (18–100), password strength/confirmation, and duplicate email (`409`) enforced on both React forms and Express/Mongoose.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, JavaScript, React Hooks (`useState`, `useEffect`, `useContext`, `useCallback`, `useMemo`), React Router v7, Axios, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 5, MongoDB 7, Mongoose 9, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `cors`, `dotenv` |
| **Testing** | Jest + Supertest (22 backend tests), Vitest + React Testing Library + jsdom (14 frontend tests) |

---

## 4. Project Structure

```text
Mongoose/
├── mongoose-schema-day-2/          # Express 5 + Mongoose 9 API
│   ├── src/
│   │   ├── config/db.js            # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── auth.controller.js  # signup, login, logout, getMe
│   │   │   └── user.controller.js  # stats, search/filter CRUD handlers
│   │   ├── middleware/
│   │   │   ├── auth.js             # Reusable JWT guard middleware (protect)
│   │   │   └── errorHandler.js     # Centralized error handler (400/401/409/500)
│   │   ├── models/User.js          # Schema, fullName virtual, bcrypt hook
│   │   ├── routes/
│   │   │   ├── auth.routes.js      # /api/auth/*
│   │   │   └── user.routes.js      # Protected /api/users/* (incl. /stats & PATCH)
│   │   ├── tests/
│   │   │   ├── auth.test.js        # 14 JWT authentication & middleware tests
│   │   │   └── users.test.js       # 8 CRUD, stats, filter, 404 & 500 tests
│   │   ├── utils/token.js          # JWT sign/verify & HTTP-only cookie helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/                       # React 19 + Vite + Tailwind CSS Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx   # Accessible delete confirmation dialog
│   │   │   ├── Layout.jsx          # Responsive sidebar, header & logout
│   │   │   ├── Toast.jsx           # Toast notification context/provider
│   │   │   └── UserModal.jsx       # Controlled Add/Edit user modal
│   │   ├── context/
│   │   │   ├── AuthContext.jsx     # Global auth state & session restoration
│   │   │   └── UserContext.jsx     # Synchronized user list, stats & CRUD actions
│   │   ├── hooks/
│   │   │   ├── useDebounce.js      # Debounced search value hook
│   │   │   ├── useUserDetails.js   # Single-user fetch with AbortController
│   │   │   └── useUsers.js         # Clean consumer hook for UserContext
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx       # Dynamic stats & recent users
│   │   │   ├── Login.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Unauthorized.jsx
│   │   │   ├── UserDetails.jsx     # /users/:id with PATCH toggle & 404 state
│   │   │   └── Users.jsx           # Search, status/role filters & CRUD table
│   │   ├── routes/ProtectedRoute.jsx
│   │   ├── services/api.js         # Centralized Axios instance & userApi methods
│   │   ├── tests/
│   │   │   ├── auth.test.jsx       # 6 auth & route protection tests
│   │   │   ├── sync.test.jsx       # 8 Context, hooks, CRUD & error tests
│   │   │   └── setup.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── vite.config.js              # Includes /api proxy to localhost:5000
│   └── package.json
└── README.md
```

---

## 5. Installation Instructions

Prerequisites: **Node.js v18+**, **npm**, and a running **MongoDB** instance.

```bash
cd Mongoose
```

---

## 6. Backend Setup

```bash
cd mongoose-schema-day-2
npm install
Copy-Item .env.example .env    # Configure MONGO_URI and JWT_SECRET
npm run dev                    # Starts Express API on http://localhost:5000
```

---

## 7. Frontend Setup

```bash
cd frontend
npm install
npm run dev                    # Starts React app on http://localhost:5173
```

---

## 8. Environment Variables

### Backend (`mongoose-schema-day-2/.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/mongoose_user_db` |
| `JWT_SECRET` | Secret for signing/verifying JWTs | *(generate 48-byte random hex)* |
| `JWT_EXPIRES_IN` | Token & cookie lifetime | `1d` |
| `CLIENT_URL` | Allowed CORS frontend origin(s) | `http://localhost:5173` |
| `NODE_ENV` | Controls `Secure` / `SameSite` cookie flags | `development` |

### Frontend (`frontend/.env`, optional in dev)
Vite proxies `/api` to `http://localhost:5000` automatically during development. For separate origins or production:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 9. API Endpoint Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register account, hash password with `bcrypt`, set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials and issue HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Required | Return authenticated user profile (password excluded) |

### Protected Users (`/api/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/stats` | Required | Aggregated counts (`totalUsers`, `activeUsers`, `inactiveUsers`, `adminUsers`, `recentUsers`) |
| `GET` | `/api/users` | Required | List users with optional `?search=`, `?status=active\|inactive`, `?role=user\|admin` |
| `GET` | `/api/users/:id` | Required | Fetch single user by ID (`404` if missing, `400` if invalid ObjectId) |
| `POST` | `/api/users` | Required | Create user (`201`, validates required fields + age 18–100) |
| `PUT` | `/api/users/:id` | Required | Update user with Mongoose validation enabled |
| `PATCH` | `/api/users/:id` | Required | Partially update user (e.g., toggle `isActive` status) |
| `DELETE` | `/api/users/:id` | Required | Remove user by ID (`404` if missing) |

---

## 10. React Hooks Explanation

- **`useState`:** Tracks controlled form inputs, validation errors, modal/dialog visibility, search & filter values, loading flags, and API response data.
- **`useEffect`:** Triggers initial data fetches on mount (`GET /api/users/stats`, `GET /api/users`, `GET /api/users/:id`), re-runs when debounced search/filter dependencies change, and aborts in-flight requests via `AbortController` on unmount to prevent race conditions or memory leaks.
- **`useContext`:** Consumed through `useAuth()` (`AuthContext`) and `useUsers()` (`UserContext`) so authentication and CRUD updates stay synchronized across the entire app.
- **`useCallback` & `useMemo`:** Stabilize context action references and filter parameter objects to prevent infinite `useEffect` loops and unnecessary re-fetches.
- **Custom Hooks:** `useDebounce` delays search queries by 250ms; `useUserDetails` encapsulates abortable single-record fetching with retry support.

---

## 11. Axios Integration Explanation

All HTTP requests flow through [`frontend/src/services/api.js`](frontend/src/services/api.js):
- Configures `baseURL` from `import.meta.env.VITE_API_URL || "/api"`, `withCredentials: true`, `timeout: 15000`, and JSON headers once.
- Provides typed-style `userApi` helper methods (`getAll`, `getStats`, `getById`, `create`, `update`, `patch`, `remove`) accepting optional `AbortSignal`s.
- Intercepts canceled requests silently, notifies `AuthContext` on unexpected `401` responses, and normalizes server/network/timeout errors into user-friendly messages and field-level error maps.

---

## 12. Loading & Error Handling

- **Loading:** Dashboard displays skeleton cards + spinner while `loadingStats` is true; Users and User Details show centered loaders; modal submit buttons show inline spinners and disable duplicate submissions.
- **Success:** Immediate state updates in `UserContext` paired with toast notifications (`ToastProvider`).
- **Error:** Clear inline alert banners with **Retry** buttons for failed fetches, explicit **User Not Found (404)** state on `/users/:id`, and field-level validation messages for both client and server errors.

---

## 13. Automated Testing Instructions

**Backend (Jest + Supertest — 22 tests across 2 suites):**
```bash
cd mongoose-schema-day-2
npm test
```

**Frontend (Vitest + React Testing Library — 14 tests across 2 suites):**
```bash
cd frontend
npm test
```

---

## 14. Screenshots & Reports

Local submission artifacts are kept inside `submission/` (excluded from GitHub via `.gitignore`):
- **JWT Auth Report:** `submission/Day-3-Project-Report.pdf` + `submission/screenshots/01-*.png` to `09-*.png`
- **Context State & Hook Sync Report:** `submission/Day-3-Context-State-Report.pdf` + `submission/screenshots/sync-01-*.png` to `sync-09-*.png`
