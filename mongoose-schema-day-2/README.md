# JWT Authentication & Protected User API (Backend)

The Express.js backend for **UserHub — Day 3: JWT Authentication & Middleware Guard**. It provides secure authentication with `bcrypt` password hashing, HTTP-only JWT cookie sessions, reusable Express authorization middleware, protected user management CRUD routes, and automated Jest + Supertest tests.

> Looking for full-stack setup (including the React dashboard)? See the [root README.md](../README.md).

---

## Core JWT Features

- **User Signup (`POST /api/auth/signup`)** — Server-side input validation, duplicate email rejection (`409`), salted `bcrypt` password hashing, and automatic HTTP-only JWT cookie issuance.
- **User Login (`POST /api/auth/login`)** — Secure credential verification using `bcrypt.compare()`, uniform `401` responses (no account enumeration), and signed JWT delivery in an HTTP-only cookie.
- **User Logout (`POST /api/auth/logout`)** — Expires and clears the authentication cookie immediately.
- **Session Check (`GET /api/auth/me`)** — Protected endpoint used by the React `AuthContext` to restore sessions after browser refresh.
- **Reusable JWT Middleware (`src/middleware/auth.js`)** — Reads tokens from the HTTP-only `token` cookie with `Authorization: Bearer <token>` fallback, verifies signature & expiry against `JWT_SECRET`, attaches `req.userId` and `req.user`, and returns HTTP `401` for missing, invalid, or expired tokens.
- **Protected User Routes (`/api/users`)** — All CRUD and `?search=` endpoints are guarded behind `protect` middleware. Passwords are never returned (`select: false` + `toJSON` transform).

---

## Backend Folder Structure

```text
mongoose-schema-day-2/
├── src/
│   ├── config/
│   │   └── db.js               # Database connection configuration
│   ├── controllers/
│   │   ├── auth.controller.js  # signup, login, logout, getMe
│   │   └── user.controller.js  # Protected user CRUD & search handlers
│   ├── middleware/
│   │   ├── auth.js             # Reusable JWT verification middleware (protect)
│   │   └── errorHandler.js     # Centralized error handler (incl. JWT & validation errors)
│   ├── models/
│   │   └── User.js             # User model with bcrypt pre-save hook & comparePassword()
│   ├── routes/
│   │   ├── auth.routes.js      # /api/auth/* routes
│   │   └── user.routes.js      # Protected /api/users/* routes
│   ├── tests/
│   │   └── auth.test.js        # 14 Jest + Supertest authentication & middleware tests
│   ├── utils/
│   │   └── token.js            # JWT sign/verify & HTTP-only cookie helpers
│   ├── app.js                  # Express app, credentialed CORS, cookie-parser, routes
│   └── server.js               # Loads env, connects database, starts HTTP server
├── .env.example
├── .gitignore
└── package.json
```

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | Database connection string | `mongodb://127.0.0.1:27017/mongoose_user_db` |
| `JWT_SECRET` | Strong secret for signing/verifying JWTs | *(generate 48-byte hex secret)* |
| `JWT_EXPIRES_IN` | Token and cookie lifetime | `1d` |
| `CLIENT_URL` | Allowed frontend origin(s) for credentialed CORS | `http://localhost:5173` |
| `NODE_ENV` | Controls `Secure` and `SameSite` cookie flags | `development` |

Generate a secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Running & Testing

```bash
npm install
npm run dev     # Start API with nodemon on http://localhost:5000
npm start       # Start API with node
npm test        # Run 14 Jest + Supertest authentication & JWT middleware tests
```

---

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register account, hash password with `bcrypt`, set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials and issue HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Protected (`protect`) | Get authenticated user profile (password excluded) |

### Protected Users (`/api/users`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Protected (`protect`) | List users (supports `?search=` query) |
| `GET` | `/api/users/:id` | Protected (`protect`) | Fetch user by ID |
| `POST` | `/api/users` | Protected (`protect`) | Create user with server-side validation |
| `PUT` | `/api/users/:id` | Protected (`protect`) | Update user with validation enabled |
| `DELETE` | `/api/users/:id` | Protected (`protect`) | Delete user by ID |

---

## JWT Security Highlights

- **HTTP-only cookies** prevent client-side JavaScript (`document.cookie`) from accessing JWTs.
- **Production cookie hardening:** `secure: true` and `sameSite: "none"` automatically activate when `NODE_ENV=production` (`sameSite: "lax"` in development).
- **Credentialed CORS:** Only explicitly whitelisted origins (`CLIENT_URL`) are permitted with `credentials: true`.
- **Dual token support:** Reads HTTP-only cookie first, falling back to `Authorization: Bearer <token>` for API testing clients.
- **No secret/password leaks:** `password` is excluded via `select: false` and `toJSON`/`toObject` transforms; `JWT_SECRET` stays strictly inside `.env`.
