# UserHub — Interactive Full-Stack REST CRM

**Level 4 – Complete Full-Stack CRM Integration (React + Express + MongoDB + JWT)**

A complete, responsive SaaS CRM and User Management platform connecting React state, custom hooks, centralized Axios services, JWT authentication, Express 5 REST APIs, and relational Mongoose schemas (`Company`, `Customer`, `Deal`, `Activity`, `User`).

---

## 1. Project Overview

UserHub builds progressively from foundational REST APIs and Mongoose schemas (Days 1–2) through JWT authentication, HTTP-only cookies, React Context state sync, and custom hooks (Day 3) into a full interactive CRM platform (Day 4). All previous functionality—user authentication, profile, user management CRUD, and automated tests—remains intact and protected.

---

## 2. Features

- **CRM Overview (`/crm`):** Live MongoDB-aggregated KPIs (Total Customers, Total Companies, Active Deals, Total & Won Deal Value), recent deals, and recent activities.
- **Customer Management (`/customers` & `/customers/:id`):** Dynamic table with backend **search, status filtering, sorting, and pagination**, linked Company dropdown, Add/Edit modal, delete confirmation with cascading cleanup, and a rich detail timeline showing associated Company, Deals, and Activities.
- **Company Management (`/companies`):** Organization cards displaying industry, website, address, and **associated customers** via Mongoose virtual populate.
- **Deal Management (`/deals`):** Sales pipeline table linked to customers, deal values formatted as USD, inline `PATCH` stage updates (`new → qualified → proposal → negotiation → won/lost`), status filter, search, and pagination.
- **Activity Management (`/activities`):** Log calls, emails, meetings, notes, and tasks connected to customers with type filtering, search, pagination, edit, and delete.
- **Preserved Workspace & Security:** JWT login/signup/logout with HTTP-only cookies, reusable `protect` middleware, `AuthContext`, `UserContext`, `Dashboard`, `Users`, `UserDetails`, `Profile`, and `Unauthorized` screens.

---

## 3. Technology Stack

| Layer | Stack |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, JavaScript, React Hooks, React Context API, React Router v7, Axios, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 5, MongoDB 7, Mongoose 9, `jsonwebtoken`, `bcrypt`, `cookie-parser`, `cors`, `dotenv` |
| **Testing** | Jest + Supertest (Backend), Vitest + React Testing Library + jsdom (Frontend) |

---

## 4. Architecture Overview

```text
Mongoose/
├── mongoose-schema-day-2/          # Express 5 + Mongoose 9 REST Backend
│   └── src/
│       ├── config/db.js
│       ├── models/                 # User, Company, Customer, Deal, Activity
│       ├── controllers/            # auth, user, crmStats, company, customer, deal, activity
│       ├── routes/                 # /api/auth, /api/users, /api/crm, /api/companies, /api/customers, /api/deals, /api/activities
│       ├── middleware/             # auth.js (protect), errorHandler.js
│       ├── utils/                  # token.js, queryHelper.js (pagination, sort, regex escape)
│       └── tests/                  # auth.test.js, users.test.js, crm.test.js
└── frontend/                       # React 19 + Vite + Tailwind CSS Dashboard
    └── src/
        ├── components/             # Layout, Pagination, Toast, ConfirmDialog, UserModal, crm/* Modals
        ├── context/                # AuthContext, UserContext
        ├── hooks/                  # useDebounce, useUsers, useUserDetails
        ├── pages/                  # Login, Signup, Dashboard, Users, UserDetails, Profile, Unauthorized
        │   └── crm/                # CrmDashboard, Customers, CustomerDetails, Companies, Deals, Activities
        ├── routes/ProtectedRoute.jsx
        ├── services/api.js         # Single centralized Axios instance + entity API helpers
        └── tests/                  # auth.test.jsx, sync.test.jsx, crm.test.jsx
```

---

## 5. Database Schema Design

| Model | Key Fields | Indexes & Virtuals |
| :--- | :--- | :--- |
| **Company** | `name` (unique), `industry`, `website`, `address` | Virtual `customers` (`ref: "Customer"`, `foreignField: "company"`) |
| **Customer** | `customerId` (`CUST-XXXXXX`, unique), `fullName`, `email` (unique), `phone`, `company` (`ObjectId`), `status` (`lead \| prospect \| active \| inactive`) | `{ status: 1, createdAt: -1 }`, text index on `fullName`/`email` |
| **Deal** | `title`, `value` (`>= 0`), `customer` (`ObjectId`, required), `status` (`new \| qualified \| proposal \| negotiation \| won \| lost`), `expectedCloseDate` | `{ status: 1, expectedCloseDate: 1 }`, `{ customer: 1 }` |
| **Activity** | `title`, `type` (`call \| email \| meeting \| note \| task`), `description`, `customer` (`ObjectId`, required), `activityDate` | `{ customer: 1, activityDate: -1 }`, `{ type: 1 }` |
| **User** | `firstName`, `lastName`, `email` (unique), `password` (`select: false`, bcrypt hashed), `age`, `role`, `isActive` | Virtual `fullName`, async `pre("save")` bcrypt hook |

---

## 6. Why Mongoose References Were Selected

- **What was implemented:** `Customer.company`, `Deal.customer`, and `Activity.customer` store `mongoose.Schema.Types.ObjectId` references instead of embedding full subdocuments.
- **Why:** Customer and company details change over time (email, industry, phone, status). Duplicating embedded copies across dozens of deals and activities creates stale, inconsistent records.
- **Tradeoff / Benefit:** Requires `.populate()` or parallel queries on reads, which is cleanly handled by MongoDB indexes—while giving a single source of truth and straightforward updates.

---

## 7. How Customer–Company Relationships Work

- **What was implemented:** A one-to-many normalized relationship (`Customer` stores `company: ObjectId`, while `Company` defines a Mongoose virtual populate `customers`).
- **Why:** Storing a `customers: [ObjectId]` array inside `Company` can grow unbounded and drift out of sync with `Customer.company`.
- **On Deletion:** Deleting a company runs `Customer.updateMany({ company: id }, { $set: { company: null } })` so customer records remain intact with zero dangling ObjectId references.

---

## 8. How Deals & Activities Connect to Customers

- **What was implemented:** Both `Deal` and `Activity` require a valid `customer` ObjectId reference verified server-side (`validateCustomerRef`) before creation or reassignment.
- **Detail Aggregation:** `GET /api/customers/:id` loads the customer, populates `company`, and fetches matching deals and activities in parallel with `Promise.all()`.
- **On Deletion:** Deleting a customer removes its associated deals and activities via `Promise.all([Deal.deleteMany(...), Activity.deleteMany(...)])` so no orphaned records remain.

---

## 9. REST API Design Decisions

- **What was implemented:** Consistent resource-oriented routes (`/api/customers`, `/api/companies`, `/api/deals`, `/api/activities`, `/api/crm/stats`) returning uniform JSON envelopes (`{ success, message?, data, pagination? }`).
- **Why:** Predictable status codes (`200`, `201`, `400`, `401`, `404`, `409`, `500`) and envelopes simplify frontend Axios handling, testing, and error reporting.
- **Partial Updates:** Both `PUT` and `PATCH` are supported so inline UI controls (like deal stage dropdowns) can send minimal payloads.

---

## 10. Why Pagination, Filtering & Sorting Run on the Backend

- **What was implemented:** Shared `src/utils/queryHelper.js` parses `page`, `limit` (capped at `100`), `sortBy` (allowlisted fields only), `order` (`asc`/`desc`), and escaped regex search strings.
- **Why:** Fetching an entire collection into React breaks down as CRM records grow, wastes bandwidth, and leaks unneeded data.
- **Example Request:**
  ```http
  GET /api/customers?page=1&limit=10&search=john&status=active&sortBy=createdAt&order=desc
  ```
- **Pagination Metadata Returned:** `{ currentPage, totalPages, totalRecords, pageSize }`.

---

## 11. How React State Synchronizes with Backend Data

- **What was implemented:** `useState` stores form inputs, search/filter/sort/page controls, loading flags, errors, and API payloads; `useEffect` triggers fetches on mount or dependency change with `AbortController` cleanup.
- **Why:** Canceling in-flight requests on unmount or rapid filter changes prevents race conditions and memory leaks. After `POST`, `PUT`, `PATCH`, or `DELETE`, the UI re-fetches or updates state directly from the verified backend response—never from fake local records.
- **Context Scope:** `AuthContext` manages global session state; `UserContext` syncs user management; CRM entity lists remain page-scoped to avoid unnecessary global re-renders.

---

## 12. How Axios Handles API Requests

- **What was implemented:** A single Axios instance in `frontend/src/services/api.js` configured with `baseURL` (`import.meta.env.VITE_API_URL || "/api"`), `withCredentials: true`, `timeout: 15000`, and JSON headers.
- **Helpers:** Domain API modules (`crmApi`, `companyApi`, `customerApi`, `dealApi`, `activityApi`, `userApi`) accept optional `AbortSignal`s.
- **Interceptors:** Quietly pass cancellation errors, notify `AuthContext` on unexpected `401` responses, and normalize network/timeout/server/validation errors via `normalizeApiError()`.

---

## 13. Loading & Error Handling Strategy

- **Loading:** Pulsing skeleton cards on dashboards, centered loaders inside tables/detail views, and disabled submit buttons with inline spinners to prevent duplicate submissions.
- **Error:** Inline alert banners with working **Retry** actions for failed fetches, explicit `404` states for missing records, and field-level validation messages for `400`/`409` responses.

---

## 14. Input Validation Strategy

- **Frontend:** Controlled inputs validate required fields, email format, phone format, website URLs, non-negative deal values, and required customer selections before submitting.
- **Backend (Source of Truth):** Express controllers validate MongoDB ObjectIds (`isValidObjectId`), referenced document existence, enum values, and allowlisted update/sort fields; Mongoose schemas enforce regexes, uniqueness, min/max bounds, and required rules.

---

## 15. Authentication & Authorization

- Passwords are salted and hashed with `bcrypt` (`select: false` + `toJSON` transform).
- JWTs are stored inside **HTTP-only cookies** (`SameSite=Lax` in dev, `Secure` + `SameSite=None` in production), with `Authorization: Bearer <token>` fallback for API clients and automated tests.
- Reusable `protect` middleware guards `/api/auth/me`, `/api/users/*`, `/api/crm/*`, `/api/customers/*`, `/api/companies/*`, `/api/deals/*`, and `/api/activities/*`.

---

## 16. Automated Testing Approach

- **Backend (Jest + Supertest):** Independent tests mocking only the Mongoose layer while running real Express routes, middleware, validation, pagination, population logic, and error handling (`auth.test.js`, `users.test.js`, `crm.test.js`).
- **Frontend (Vitest + React Testing Library):** Tests real React pages, Context, hooks, forms, debounced search, filters, pagination, loading indicators, and error alerts with mocked Axios services (`auth.test.jsx`, `sync.test.jsx`, `crm.test.jsx`).

Run tests:
```bash
cd mongoose-schema-day-2 && npm test
cd frontend && npm test
```

---

## 17. Installation & Setup Instructions

**Backend:**
```bash
cd mongoose-schema-day-2
npm install
Copy-Item .env.example .env   # Configure MONGO_URI and JWT_SECRET
npm run dev                   # Runs on http://localhost:5000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev                   # Runs on http://localhost:5173 (proxies /api to :5000)
```

---

## 18. API Endpoint Documentation

| Resource | Endpoints | Query / Notes |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | HTTP-only cookie + Bearer support |
| **CRM Stats** | `GET /api/crm/stats` | Returns live counts, deal value totals, recent deals & activities |
| **Customers** | `GET / POST /api/customers`, `GET / PUT / PATCH / DELETE /api/customers/:id` | Supports `page`, `limit`, `search`, `status`, `company`, `sortBy`, `order` |
| **Companies** | `GET / POST /api/companies`, `GET / PUT / PATCH / DELETE /api/companies/:id` | Populates virtual `customers`; deletion nulls `Customer.company` |
| **Deals** | `GET / POST /api/deals`, `PUT / PATCH / DELETE /api/deals/:id` | Populates `customer`; supports `search`, `status`, `customer`, pagination |
| **Activities** | `GET / POST /api/activities`, `PUT / PATCH / DELETE /api/activities/:id` | Populates `customer`; supports `search`, `type`, `customer`, pagination |
| **Users** | `GET /api/users/stats`, `GET / POST /api/users`, `GET / PUT / PATCH / DELETE /api/users/:id` | Preserved Day 2/3 user management endpoints |

---

## 19. Screenshots & Local Reports

Local submission artifacts (screenshots and PDF reports) are stored under `submission/` and excluded from GitHub via `.gitignore`.
