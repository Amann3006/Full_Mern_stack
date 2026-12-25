# UserHub — Production-Ready Full-Stack CRM & User Management

**Level 4 – Production Bundler Optimization, Hardening & Deployment Configuration (React + Vite + Express + MongoDB + JWT)**

A production-optimized full-stack CRM and User Management platform featuring Vite code splitting & manual vendor chunking, lazy-loaded React routes, hardened Express 5 middleware (Helmet, compression, strict CORS, health check, graceful shutdown), Docker/Render/Vercel deployment configurations, **55 passing automated tests**, real bundle analysis, and verified local production performance audits.

---

## 1. Project Overview

UserHub integrates Days 1–4 into a single maintainable monorepo:
- **Authentication & Authorization:** Signup, login, logout, `bcrypt` hashing, HTTP-only JWT cookies, reusable `protect` middleware (`cookie` + `Bearer`).
- **Context & Hooks:** `AuthContext`, `UserContext`, `useUsers`, `useUserDetails`, `useDebounce`, centralized Axios layer with `AbortController`.
- **Interactive REST CRM:** Normalized Mongoose models (`Company`, `Customer`, `Deal`, `Activity`, `User`), virtual population, backend search/filter/sort/pagination, highlighted emerald **Total Deal Value** KPIs, and real MongoDB aggregations.
- **Production Readiness:** Optimized Vite production build (24 split JS chunks), Helmet security headers, gzip compression, strict production CORS, `/api/health`, graceful shutdown, Dockerfile, `render.yaml`, `vercel.json`, and Netlify/Cloudflare Pages fallback configs.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6 (`esbuild` minify), Tailwind CSS v4, React Router v7, Axios, Lucide React, `rollup-plugin-visualizer` |
| **Backend** | Node.js 20+, Express 5, MongoDB 7 / Atlas, Mongoose 9, `helmet`, `compression`, `cors`, `cookie-parser`, `jsonwebtoken`, `bcrypt`, `dotenv` |
| **Deployment** | Vercel (Frontend SPA) · Render Blueprint / Docker Alpine (Backend API) · MongoDB Atlas (Database) |
| **Testing** | Jest + Supertest (33 backend tests) · Vitest + React Testing Library + jsdom (22 frontend tests) |

---

## 3. Production Architecture

```text
User Browser
   │  HTTPS
   ▼
Vercel Edge / CDN (frontend/dist)
   • Immutable cached /assets/* (vendor + lazy route chunks)
   • SPA fallback rewrite -> /index.html
   • Security headers (nosniff, DENY, Referrer-Policy)
   │  Axios (VITE_API_URL, withCredentials: true)
   ▼
Render Web Service / Docker (mongoose-schema-day-2)
   • trust proxy = 1 · x-powered-by disabled
   • Helmet security headers · gzip compression
   • Strict CORS (FRONTEND_URL only in NODE_ENV=production)
   • GET /api/health · graceful SIGINT/SIGTERM shutdown
   • JWT protect middleware · express.json({ limit: "1mb" })
   │  TLS (MONGODB_URI)
   ▼
MongoDB Atlas (Production Cluster)
   • Collections: users, companies, customers, deals, activities
```

---

## 4. Frontend Build Configuration

In [`frontend/vite.config.js`](frontend/vite.config.js):
- `build.target: "es2020"`, `build.minify: "esbuild"`, `build.cssMinify: true`, `build.sourcemap: false`
- `chunkSizeWarningLimit: 500`
- Conditional `rollup-plugin-visualizer` treemap emitted **only** when `npm run build:analyze` runs (`../submission/bundle-stats.html`, never shipped inside `dist/`)

---

## 5. Bundler Optimization Decisions

| Decision | What Was Implemented | Why Selected | Alternatives Considered | Benefit |
| :--- | :--- | :--- | :--- | :--- |
| **Manual Vendor Chunks** | Split `react-vendor`, `http-vendor` (`axios`), and `icons-vendor` (`lucide-react`) | Stable libraries change rarely across deploys | Single monolithic bundle | Better long-term browser caching; users re-download only changed app chunks |
| **esbuild Minification** | Enabled `minify: "esbuild"` & `cssMinify: true` | Built into Vite 6, 10–100x faster than Terser | Terser plugin | Fast CI builds with compact output and zero extra dependency |
| **Disable Prod Sourcemaps** | `build.sourcemap: false` | Prevent exposing readable source maps publicly | `sourcemap: true` / `"hidden"` | Smaller build artifacts and reduced source exposure |
| **Conditional Analyzer** | `rollup-plugin-visualizer` gated behind `ANALYZE=true` | Inspect real treemap sizes on demand | Permanent visualizer plugin | Zero impact on normal `npm run build` |

---

## 6. Code Splitting & Lazy Loading

All 13 route components in [`frontend/src/App.jsx`](frontend/src/App.jsx) use `React.lazy()` wrapped in `<Suspense fallback={<PageLoader />}>`:
- Public auth routes (`Login`, `Signup`, `Unauthorized`) never wait for CRM modules (`Customers`, `Companies`, `Deals`, `Activities`) to download.
- Initial monolithic **487.23 kB** JS bundle was split into **24 chunks**, reducing the app entry chunk to **12.94 kB** (`4.52 kB` gzip) — a **97.3% reduction** in entry JS size.

---

## 7. Environment Variable Mapping

| Scope | Variable | Purpose | Required in Prod |
| :--- | :--- | :--- | :--- |
| **Backend** | `PORT` | Assigned HTTP port (binds `0.0.0.0`) | Platform-assigned |
| **Backend** | `NODE_ENV` | `production` activates strict CORS, `Secure` cookies & strict `/api/health` | Yes (`production`) |
| **Backend** | `MONGODB_URI` | MongoDB Atlas URI (`MONGO_URI` fallback kept for compatibility) | Yes (Secret) |
| **Backend** | `JWT_SECRET` | Cryptographic secret (`>= 32` random bytes) | Yes (Secret) |
| **Backend** | `JWT_EXPIRES_IN` | Token & cookie lifetime (e.g. `1d`) | Recommended |
| **Backend** | `FRONTEND_URL` | Allowed CORS frontend origin(s), comma-separated (`CLIENT_URL` fallback) | Yes |
| **Frontend** | `VITE_API_URL` | Public Express API base URL (e.g. `https://<api>.onrender.com/api`) | Yes (Public) |

Copy `.env.example` files locally — **never commit `.env` files**.

---

## 8. Frontend Deployment Platform & Configuration

- **Primary Platform:** **Vercel** ([`frontend/vercel.json`](frontend/vercel.json))
  - Root Directory: `frontend`
  - Install Command: `npm ci`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - SPA fallback rewrite routes client paths (`/crm`, `/customers/:id`, etc.) to `/index.html` while keeping `/assets/*` immutable-cached for 1 year (`max-age=31536000, immutable`).
- **Alternatives Supported:** Netlify & Cloudflare Pages via `frontend/public/_redirects` and `frontend/public/_headers`.

---

## 9. Backend Deployment Platform & Configuration

- **Primary Platform:** **Render Web Service** ([`render.yaml`](render.yaml))
  - Root Directory: `mongoose-schema-day-2`
  - Build Command: `npm ci`
  - Start Command: `npm start`
  - Health Check Path: `/api/health`
  - `JWT_SECRET` auto-generated by Blueprint.
- **Container Option:** [`mongoose-schema-day-2/Dockerfile`](mongoose-schema-day-2/Dockerfile) (`node:20-alpine`, `npm ci --omit=dev`, non-root `node` user, built-in `HEALTHCHECK`).

---

## 10. Database Production Configuration

- `src/config/db.js` checks `MONGODB_URI || MONGO_URI`, sets `serverSelectionTimeoutMS: 10000` for fast failure visibility, and exports `disconnectDB()` / `getDatabaseStatus()` for graceful shutdown and `/api/health`.
- Production MongoDB Atlas cluster should allow outbound IPs from the backend host and use a dedicated least-privilege database user.

---

## 11. CORS & Security Configuration

- `helmet()` enforces secure HTTP headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options`, etc.) and `x-powered-by` is disabled.
- `compression()` enables gzip/deflate responses.
- `app.set("trust proxy", 1)` ensures `Secure` cookies work behind cloud TLS terminators.
- In `NODE_ENV=production`, `localhost` defaults are automatically excluded from CORS; disallowed origins receive a clean **HTTP 403** (`Origin not allowed by CORS`).
- `express.json({ limit: "1mb" })` protects against oversized payloads.
- Graceful `SIGINT` / `SIGTERM` shutdown closes HTTP and MongoDB connections cleanly within a 10s failsafe timer.

---

## 12. Production Deployment Status & URLs

> **Honest Status:** Live cloud deployment could **not** be executed automatically from this environment because no Vercel, Render, Railway, Fly.io, or MongoDB Atlas CLI credentials are authorized locally. See `submission/DEPLOYMENT_STATUS.md` for the exact checklist to connect your accounts and go live in minutes.
>
> All production build, security, CORS, health-check, and preview checks were verified locally against `vite preview` (`http://127.0.0.1:4173`) and Express in `NODE_ENV=production` (`http://127.0.0.1:5001`).

---

## 13. Build & Deployment Commands

```bash
# Backend
cd mongoose-schema-day-2
npm ci
npm test            # Run 33 Jest + Supertest tests
npm start           # Start production server

# Frontend
cd frontend
npm ci
npm test            # Run 22 Vitest + React Testing Library tests
npm run build       # Optimized production build -> dist/
npm run build:analyze  # Generates ../submission/bundle-stats.html
npm run preview     # Serve production dist/ locally on :4173
```

---

## 14. Automated Testing Instructions

- **Backend (4 suites / 33 tests):** `auth.test.js` (14), `users.test.js` (8), `crm.test.js` (6), `production.test.js` (5 — `/api/health`, Helmet headers, CORS 403 & prod exclusion of localhost, 404/400 handling).
- **Frontend (4 suites / 22 tests):** `auth.test.jsx` (6), `sync.test.jsx` (8), `crm.test.jsx` (5), `production.test.jsx` (3 — Axios defaults, error normalization, lazy `Suspense` route loading).

---

## 15. Performance Results (Real Measurements)

- **Before optimization:** 1 monolithic JS chunk (`487.23 kB` raw / `136.14 kB` gzip)
- **After optimization:** **24 JS chunks** + 1 CSS bundle (`35.72 kB` raw / `6.83 kB` gzip)
  - Entry JS (`index`): **12.94 kB** raw (**4.52 kB** gzip) — **97.3% smaller**
  - `react-vendor`: **262.63 kB** raw (**83.31 kB** gzip)
  - `http-vendor`: **64.55 kB** raw (**23.87 kB** gzip)
  - `icons-vendor`: **18.43 kB** raw (**3.70 kB** gzip)
  - Individual lazy route chunks: **1.57 kB – 15.43 kB** raw (**0.71 kB – 4.57 kB** gzip)
- Detailed live Chrome timing metrics and resource transfer sizes are captured in `submission/screenshots/prod-10-performance-audit.png` and `submission/Day-4-Production-Deployment-Report.pdf`.

---

## 16. Screenshots & Reports

Local submission artifacts (kept outside GitHub via `.gitignore`):
- `submission/Day-4-Production-Deployment-Report.pdf`
- `submission/DEPLOYMENT_STATUS.md`
- `submission/bundle-stats.html`
- `submission/screenshots/prod-01-*.png` through `prod-10-*.png`
