# Mongoose User Management API

A backend REST API built with **Node.js**, **Express.js**, **MongoDB**, and **Mongoose** for **Day 2 – Schemas Design with Mongoose (Level 2)**. It demonstrates structured schema design, field-level validation, virtual properties, CRUD endpoints, and centralized error handling.

---

## Project Overview

This project manages user records in MongoDB using a Mongoose schema and model. It ensures incoming data is cleaned, validated, and structured before being persisted, exposes a computed `fullName` virtual property in JSON/object responses without storing redundant data in MongoDB, and handles validation, duplicate key, and casting errors cleanly without exposing stack traces or internal database details.

---

## Features

- Structured MongoDB collection (`users`) using a Mongoose schema and model
- Automatic field normalization (`trim`, `lowercase`, `default`) and `timestamps` (`createdAt`, `updatedAt`)
- Built-in Mongoose validation with meaningful, field-specific error messages
- `fullName` virtual property included in JSON and object output (not stored in MongoDB)
- Full CRUD REST API endpoints (`/api/users`)
- Update validation enabled with `runValidators: true` and updated document return via `returnDocument: "after"`
- Centralized Express error-handling middleware for:
  - `ValidationError` (`400 Bad Request`)
  - MongoDB duplicate key error `11000` (`409 Conflict`)
  - `CastError` for invalid ObjectIds and invalid field types (`400 Bad Request`)
  - Safe generic fallback (`500 Internal Server Error`)

---

## Technologies Used

- **Node.js** – JavaScript runtime
- **Express.js (v5)** – Web framework for REST API routing and middleware
- **MongoDB** – NoSQL document database
- **Mongoose (v9)** – ODM library for schema design, validation, virtuals, and queries
- **dotenv** – Loads environment variables from `.env`
- **nodemon** *(devDependency)* – Auto-restarts the server during development

---

## Folder Structure

```text
mongoose-schema-day-2/
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB connection setup using mongoose.connect()
│   ├── controllers/
│   │   └── user.controller.js    # CRUD request handlers
│   ├── middleware/
│   │   └── errorHandler.js       # Centralized Express error-handling middleware
│   ├── models/
│   │   └── User.js               # User schema, validation, virtuals, and model
│   ├── routes/
│   │   └── user.routes.js        # /api/users route definitions
│   ├── app.js                    # Express app configuration & middleware registration
│   └── server.js                 # Loads env, connects to DB, starts HTTP server
├── .env                          # Local environment variables (ignored by Git)
├── .env.example                  # Safe template for required environment variables
├── .gitignore                    # Excludes node_modules/ and .env
├── package.json
└── README.md
```

---

## Installation Instructions

1. **Clone the repository** (or navigate into the project directory):
   ```bash
   cd mongoose-schema-day-2
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create your `.env` file** from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

4. **Update `.env`** with your local MongoDB or MongoDB Atlas connection string.

---

## Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Port the Express server listens on | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/mongoose_user_db` |

> **Security note:** Never commit `.env` to GitHub. It is already listed in `.gitignore`.

---

## How to Run the Server

Make sure MongoDB is running (locally or via MongoDB Atlas), then run:

- **Development mode (with auto-restart via `nodemon`):**
  ```bash
  npm run dev
  ```
- **Production / standard mode:**
  ```bash
  npm start
  ```

Expected console output:
```text
MongoDB connected: 127.0.0.1
Server is running on http://localhost:5000
```

Health-check endpoint:
- `GET http://localhost:5000/` → returns `{ "success": true, "message": "Mongoose User Management API is running" }`.

---

## Schema Design Explanation

The `User` schema (`src/models/User.js`) enforces a consistent document structure in the `users` collection:

| Field | Type | Options & Rules |
| :--- | :--- | :--- |
| `firstName` | `String` | `required`, `trim: true` |
| `lastName` | `String` | `required`, `trim: true` |
| `email` | `String` | `required`, `unique: true`, `lowercase: true`, `trim: true`, regex `match` |
| `age` | `Number` | `required`, `min: 18`, `max: 100` |
| `isActive` | `Boolean` | `default: true` |
| `createdAt` | `Date` | Automatically managed via `timestamps: true` |
| `updatedAt` | `Date` | Automatically managed via `timestamps: true` |

Schema-level options enabled:
- `timestamps: true` – Automatically creates and updates `createdAt` and `updatedAt`.
- `toJSON: { virtuals: true }` – Includes virtual properties when serializing to JSON (e.g., `res.json()`).
- `toObject: { virtuals: true }` – Includes virtual properties when calling `.toObject()`.

---

## Validation Explanation

Built-in Mongoose validators check incoming data before saving or updating:

- **Empty `firstName` / `lastName`**: `trim: true` runs first, converting whitespace-only strings (`"   "`) into `""`, which then triggers `required` (`"First name is required"` / `"Last name is required"`).
- **Missing `email`**: Caught by `required` (`"Email is required"`).
- **Invalid `email` format**: Checked by `match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"]`.
- **Age below `18` / above `100`**: Checked by `min` (`"Age must be at least 18"`) and `max` (`"Age cannot exceed 100"`).
- **Invalid data types** (e.g., `age: "twenty"`): Caught by Mongoose casting and converted into clean messages (`"age must be a valid Number"`).
- **Duplicate `email`**: Enforced by MongoDB's unique index (`unique: true`), triggering error code `11000`, which is returned as `409 Conflict`.
- **Updates**: `User.findByIdAndUpdate()` uses `runValidators: true` so validation runs on `PUT` requests too, and `returnDocument: "after"` (the Mongoose 9 replacement for `new: true`) to return the updated document.

---

## Virtual Property Explanation

The schema defines a virtual property called **`fullName`**:

```javascript
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});
```

- **Not stored in MongoDB:** Only `firstName` and `lastName` are saved in the `users` collection. `fullName` is computed dynamically whenever a document is accessed or serialized.
- **Regular `function ()` getter:** Uses a standard function (not an arrow function) so `this` refers to the current user document.
- **Why it's useful:** Prevents duplicate data from falling out of sync if `firstName` or `lastName` is updated.
- **Example:** `firstName = "Aman"`, `lastName = "Vishwakarma"` → `fullName = "Aman Vishwakarma"`.

---

## Error Handling

All controllers forward errors via `next(error)` to the centralized 4-argument middleware in `src/middleware/errorHandler.js` (registered **after** all routes in `src/app.js`).

| Error Scenario | HTTP Status | Response Format |
| :--- | :--- | :--- |
| Mongoose `ValidationError` | `400 Bad Request` | `{ "success": false, "message": "Validation failed", "errors": { "<field>": "<message>" } }` |
| Duplicate key (`err.code === 11000`) | `409 Conflict` | `{ "success": false, "message": "Duplicate value: email already exists" }` |
| Invalid ObjectId (`CastError` on `_id`) | `400 Bad Request` | `{ "success": false, "message": "Invalid user ID format" }` |
| Invalid type on update (`CastError`) | `400 Bad Request` | `{ "success": false, "message": "Invalid value for <field>: expected a valid <type>" }` |
| Resource not found | `404 Not Found` | `{ "success": false, "message": "User not found" }` |
| Unexpected error | `500 Internal Server Error` | `{ "success": false, "message": "Internal server error" }` |

No stack traces or raw MongoDB error objects are returned to API consumers.

---

## API Endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Description | Success Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Health check | `200 OK` |
| `POST` | `/api/users` | Create a new user | `201 Created` |
| `GET` | `/api/users` | Get all users (newest first) | `200 OK` |
| `GET` | `/api/users/:id` | Get a single user by ID | `200 OK` |
| `PUT` | `/api/users/:id` | Update a user by ID | `200 OK` |
| `DELETE` | `/api/users/:id` | Delete a user by ID | `200 OK` |

---

## Example Requests and Responses

### 1. Create User — `POST /api/users`

**Request Body:**
```json
{
  "firstName": "  Aman  ",
  "lastName": "  Vishwakarma  ",
  "email": "AMAN@Example.COM",
  "age": 22
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "firstName": "Aman",
    "lastName": "Vishwakarma",
    "email": "aman@example.com",
    "age": 22,
    "isActive": true,
    "_id": "67693a1f8b2c4d001f9a1234",
    "createdAt": "2026-12-23T10:15:00.000Z",
    "updatedAt": "2026-12-23T10:15:00.000Z",
    "__v": 0,
    "fullName": "Aman Vishwakarma",
    "id": "67693a1f8b2c4d001f9a1234"
  }
}
```

**Validation Error Response (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "firstName": "First name is required",
    "email": "Please provide a valid email address",
    "age": "Age must be at least 18"
  }
}
```

**Duplicate Email Response (`409 Conflict`):**
```json
{
  "success": false,
  "message": "Duplicate value: email already exists"
}
```

### 2. Get All Users — `GET /api/users`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "67693a1f8b2c4d001f9a1234",
      "firstName": "Aman",
      "lastName": "Vishwakarma",
      "email": "aman@example.com",
      "age": 22,
      "isActive": true,
      "createdAt": "2026-12-23T10:15:00.000Z",
      "updatedAt": "2026-12-23T10:15:00.000Z",
      "__v": 0,
      "fullName": "Aman Vishwakarma",
      "id": "67693a1f8b2c4d001f9a1234"
    }
  ]
}
```

### 3. Get Single User — `GET /api/users/:id`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "_id": "67693a1f8b2c4d001f9a1234",
    "firstName": "Aman",
    "lastName": "Vishwakarma",
    "email": "aman@example.com",
    "age": 22,
    "isActive": true,
    "createdAt": "2026-12-23T10:15:00.000Z",
    "updatedAt": "2026-12-23T10:15:00.000Z",
    "__v": 0,
    "fullName": "Aman Vishwakarma",
    "id": "67693a1f8b2c4d001f9a1234"
  }
}
```

**Invalid ID Format (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "Invalid user ID format"
}
```

**Not Found (`404 Not Found`):**
```json
{
  "success": false,
  "message": "User not found"
}
```

### 4. Update User — `PUT /api/users/:id`

**Request Body:**
```json
{
  "lastName": "Sharma",
  "age": 25
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": {
    "_id": "67693a1f8b2c4d001f9a1234",
    "firstName": "Aman",
    "lastName": "Sharma",
    "email": "aman@example.com",
    "age": 25,
    "isActive": true,
    "createdAt": "2026-12-23T10:15:00.000Z",
    "updatedAt": "2026-12-23T10:20:00.000Z",
    "__v": 0,
    "fullName": "Aman Sharma",
    "id": "67693a1f8b2c4d001f9a1234"
  }
}
```

### 5. Delete User — `DELETE /api/users/:id`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": {
    "_id": "67693a1f8b2c4d001f9a1234",
    "firstName": "Aman",
    "lastName": "Sharma",
    "email": "aman@example.com",
    "age": 25,
    "isActive": true,
    "createdAt": "2026-12-23T10:15:00.000Z",
    "updatedAt": "2026-12-23T10:20:00.000Z",
    "__v": 0,
    "fullName": "Aman Sharma",
    "id": "67693a1f8b2c4d001f9a1234"
  }
}
```

---

## Testing Checklist (Postman)

1. `GET /` → `200 OK` health check.
2. `POST /api/users` with valid data (spaces in names, uppercase email) → `201 Created`; verify trimmed names, lowercased email, `isActive: true`, `createdAt`/`updatedAt`, and `fullName`.
3. `POST /api/users` with duplicate email → `409 Conflict`.
4. `POST /api/users` with empty `firstName`, empty `lastName`, missing `email`, invalid `email`, `age: 15`, `age: 120`, and `age: "twenty"` → `400 Bad Request` with field-specific messages.
5. `GET /api/users` → `200 OK` with `count` and array of users including `fullName`.
6. `GET /api/users/:id` with valid ID → `200 OK`.
7. `GET /api/users/000000000000000000000000` → `404 Not Found`.
8. `GET /api/users/12345` → `400 Bad Request` (`Invalid user ID format`).
9. `PUT /api/users/:id` with valid update → `200 OK`; verify updated `fullName` and newer `updatedAt`.
10. `PUT /api/users/:id` with `age: 12` or `age: "twenty"` → `400 Bad Request`.
11. `DELETE /api/users/:id` → `200 OK`; repeat same request → `404 Not Found`.
12. Inspect the `users` collection in MongoDB Compass or `mongosh` → confirm **`fullName` is NOT stored** as a field in the database document.
