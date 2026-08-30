# 📘 Step-by-Step Learning Guide: Campus Resource Booking API

Welcome! This guide assumes **zero prior experience** with APIs, databases, or backend development. By the end of this document, you will understand how backend servers work, how databases store information, how APIs handle web requests, and how every single component of this project fits together.

---

## 💡 Chapter 1: Backend Fundamentals (Plain English)

### 1. What is an API?
An **API (Application Programming Interface)** is like a digital waiter at a restaurant. 
- You (the **Client** or frontend website) sit at the table looking at a menu.
- The kitchen (the **Server & Database**) prepares the food.
- The waiter (the **API**) takes your order, delivers it to the kitchen, and brings your food back to your table.

Without an API, a mobile app or website would have no way to securely talk to a central database!

---

### 2. What is REST (RESTful API)?
**REST** stands for *Representational State Transfer*. It is a standard set of rules for designing web APIs so they are clean, predictable, and easy to use.

In a REST API:
- Everything is treated as a **Resource** (e.g., a `resource` or a `booking`).
- Resources have unique URLs (Endpoints): `/api/resources` or `/api/bookings`.
- Operations are performed using standard **HTTP Verbs** (HTTP Methods).

---

### 3. The 4 Essential HTTP Methods
| HTTP Method | Action | Example Endpoint | Real-World Analogy |
| :--- | :--- | :--- | :--- |
| `GET` | Retrieve / Read data | `GET /api/resources` | Looking at the menu |
| `POST` | Create new data | `POST /api/bookings` | Submitting a new order |
| `PUT` / `PATCH` | Update existing data | `PUT /api/bookings/1` | Modifying your order |
| `DELETE` | Remove / Cancel data | `DELETE /api/bookings/1` | Cancelling your order |

---

### 4. HTTP Status Codes Explained
When a server responds to a client request, it includes a **3-digit status code**:

- **`200 OK`**: Everything went smoothly! Here is your requested data.
- **`201 Created`**: Success! A new record (booking) was created in the database.
- **`400 Bad Request`**: You (the client) sent invalid data (e.g., missing required fields like `user_email`).
- **`404 Not Found`**: The requested URL or database record does not exist (e.g., resource ID `999`).
- **`409 Conflict`**: Action blocked due to a conflict (e.g., **Double-Booking!** The room is already booked).
- **`500 Internal Server Error`**: Something broke unexpectedly inside the server code.

---

### 5. What is JSON?
**JSON (JavaScript Object Notation)** is the universal text format used by APIs to transmit data back and forth. It uses simple key-value pairs:

```json
{
  "resource_id": 1,
  "user_name": "Alex Johnson",
  "start_time": "2026-09-01T10:00:00Z"
}
```

---

## 🗄️ Chapter 2: Database Schema & Relational Design

We use **SQLite**, an embedded database that saves all database tables into a single local file named `campus_booking.db`.

### Entity Relationship Diagram (ERD)

```
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│           RESOURCES             │       │            BOOKINGS             │
├─────────────────────────────────┤       ├─────────────────────────────────┤
│ id (PK)         INTEGER         │──┐    │ id (PK)         INTEGER         │
│ name            TEXT            │  │    │ resource_id(FK) INTEGER         │◄─── Foreign Key
│ type            TEXT            │  └───►│ user_name       TEXT            │
│ location        TEXT            │       │ user_email      TEXT            │
│ capacity        INTEGER         │       │ start_time      TEXT            │
│ created_at      DATETIME        │       │ end_time        TEXT            │
└─────────────────────────────────┘       │ status          TEXT            │
                                          │ created_at      DATETIME        │
                                          └─────────────────────────────────┘
```

1. **`resources` Table**:
   - `id`: Unique identifier (Primary Key). Automatically increments (1, 2, 3...).
   - `name`: Human-readable name (e.g. "Study Room A1").
   - `type`: Category (`ROOM`, `EQUIPMENT`, `LAB`).
   - `capacity`: Maximum number of occupants.

2. **`bookings` Table**:
   - `id`: Unique identifier for each booking.
   - `resource_id`: **Foreign Key** pointing to `resources.id`. Links the reservation to a specific room/equipment!
   - `start_time` & `end_time`: ISO 8601 formatted timestamps (e.g., `2026-09-01T10:00:00Z`).
   - `status`: Tracking status (`CONFIRMED` or `CANCELLED`).

---

## 🛠️ Chapter 3: Project Building Blocks Walkthrough

Let's examine how the request flows through our project step-by-step:

### Step 1: Database Layer (`src/database.js`)
- **What it does**: Establishes connection to SQLite, initializes tables (`resources` & `bookings`), and creates clean Promise helpers (`dbRun`, `dbAll`, `dbGet`).
- **Connection Logic**:
  ```javascript
  const sqlite3 = require('sqlite3').verbose();
  const db = new sqlite3.Database('campus_booking.db');
  ```
- **Why Promise Helpers?**: Standard `sqlite3` uses callback functions `db.all(sql, (err, rows) => ...)`. By wrapping callbacks in Promises, we can use clean `async/await` syntax in our route handlers!

---

### Step 2: Express Server & Routing (`src/server.js`)
- **What it does**: Bootstraps the Express web server, attaches middleware, and mounts route handlers.
- **Middleware**:
  1. `cors()`: Allows web browsers to connect to the server from external web pages.
  2. `express.json()`: Parses incoming JSON text in request bodies so `req.body` becomes a JS object.
- **Route Mounting**:
  ```javascript
  app.use('/api/resources', resourcesRouter); // Maps all /api/resources requests to resources.js
  app.use('/api/bookings', bookingsRouter);   // Maps all /api/bookings requests to bookings.js
  ```

---

### Step 3: Resource Endpoint Logic (`src/routes/resources.js`)

#### Endpoint 1: List Resources (`GET /api/resources`)
- **Concept Connection**: When a user accesses `http://localhost:3000/api/resources?type=ROOM`, Express extracts `req.query.type` (`"ROOM"`), generates the SQL query `SELECT * FROM resources WHERE UPPER(type) = UPPER('ROOM')`, executes `dbAll()`, and returns a JSON payload with HTTP `200 OK`.

#### Endpoint 2: Get Resource Details (`GET /api/resources/:id`)
- **Concept Connection**: When a user accesses `GET /api/resources/1`, Express captures `:id` as `req.params.id`. It queries the database `SELECT * FROM resources WHERE id = 1`. If no row is returned, it immediately responds with `404 Not Found`.

---

### Step 4: Booking Endpoint & Overlap Logic (`src/routes/bookings.js`)

#### Create Reservation (`POST /api/bookings`)
This is the core business logic of the entire application!

**Step-by-step execution flow:**
1. **Body Parsing**: Client sends JSON body with `resource_id`, `user_name`, `user_email`, `start_time`, `end_time`.
2. **Field Validation**: If any key is missing, respond with `400 Bad Request`.
3. **Date Validation**: Parse ISO strings with `new Date(start_time)` and ensure `start_time < end_time`.
4. **Resource Verification**: Query database to verify `resource_id` exists in `resources` table (returns `404 Not Found` if missing).
5. **Double-Booking Overlap Check**:
   How do we check if two time ranges `[startA, endA]` and `[startB, endB]` overlap?
   Mathematically, two time intervals overlap if and only if:
   $$\text{startA} < \text{endB} \quad \text{AND} \quad \text{endA} > \text{startB}$$
   
   In our SQL query:
   ```sql
   SELECT * FROM bookings
   WHERE resource_id = ?
     AND status = 'CONFIRMED'
     AND start_time < ? -- Existing booking starts before requested end
     AND end_time > ?   -- Existing booking ends after requested start
   ```
   - If SQL returns matching rows -> **DOUBLE BOOKING DETECTED!** Return `409 Conflict`.
   - If 0 matching rows -> **SLOT IS AVAILABLE!** Execute `INSERT INTO bookings ...` and return `201 Created`.

---

## 🖥️ Chapter 4: Terminal & Visual Output Descriptions

### 1. Database Seeding Output (`npm run seed`)
When you execute `npm run seed` in your terminal, the output looks like:

```text
🌱 Seeding Campus Resource Booking Database...
✅ Successfully seeded 5 campus resources!
✅ Successfully seeded 1 sample booking!

================ Current Campus Resources ================
┌─────────┬──────────────────────────────────────────┬─────────────┬─────────────────────────────────────┬──────────┐
│ (index) │                   name                   │    type     │              location               │ capacity │
├─────────┼──────────────────────────────────────────┼─────────────┼─────────────────────────────────────┼──────────┤
│    0    │           'Quiet Study Room A1'          │   'ROOM'    │  'Library - 2nd Floor (East Wing)'  │    4     │
│    1    │      'Group Collaboration Pod B3'        │   'ROOM'    │   'Student Center - 1st Floor'      │    8     │
│    2    │      'Engineering Computer Lab 3'        │    'LAB'    │  'Engineering Building - Room 302'  │    25    │
│    3    │     '4K Ultra HD Projector Unit 2'       │ 'EQUIPMENT' │    'AV Equipment Desk - Main Desk'  │    1     │
│    4    │ 'Campus Auditorium & Lecture Hall B'     │   'ROOM'    │   'Academic Complex - Ground Floor' │   100    │
└─────────┴──────────────────────────────────────────┴─────────────┴─────────────────────────────────────┴──────────┘

🎉 Database seeding completed successfully! You can now start the server with: npm start
```

---

### 2. Server Startup Output (`npm start`)

```text
====================================================
🚀 Campus Resource Booking API Server Running!
📡 URL: http://localhost:3000
🏥 Health Check: http://localhost:3000/api/health
📚 Resources: http://localhost:3000/api/resources
📅 Bookings: http://localhost:3000/api/bookings
====================================================
```

---

### 3. Automated Test Suite Output (`npm test`)

```text
====================================================
🧪 Starting Campus Resource Booking API Test Suite
====================================================

1️⃣ Testing GET /api/health ...
   Status: 200 { success: true, message: 'Campus Resource Booking API is live and healthy!' }

2️⃣ Testing GET /api/resources ...
   Status: 200 | Found 5 resources

3️⃣ Testing GET /api/resources/1 ...
   Status: 200 | Resource Name: "Quiet Study Room A1"

4️⃣ Testing POST /api/bookings (Creating Valid Reservation) ...
   Status: 201 { success: true, message: 'Booking created successfully!', data: { id: 2, status: 'CONFIRMED' } }

5️⃣ Testing POST /api/bookings (Double-Booking Conflict Rejection) ...
   Status: 409 (Expected: 409 Conflict)
   Response Error: "Double-booking conflict! The resource is already reserved during the requested time period."
   ✅ DOUBLE-BOOKING PREVENTION VERIFIED WORKED PERFECTLY!

6️⃣ Testing GET /api/bookings ...
   Status: 200 | Total Active Bookings: 2

7️⃣ Testing DELETE /api/bookings/2 (Cancel Booking) ...
   Status: 200 Booking ID 2 successfully cancelled.

====================================================
🎉 ALL API TESTS COMPLETED SUCCESSFULLY!
====================================================
```

---

## 🎯 Chapter 5: Next Steps for Practice

1. Try running the project locally.
2. Read through the code in `src/routes/bookings.js` alongside this guide.
3. Open `INTERVIEW_QA.md` to rehearse answering interview questions out loud!
