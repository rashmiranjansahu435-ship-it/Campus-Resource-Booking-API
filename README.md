# 🏫 Campus Resource Booking API

> A beginner-friendly, production-style RESTful API built with **Node.js**, **Express.js**, and **SQLite** to manage bookings for university campus resources (study rooms, computer labs, AV equipment, lecture halls).

Designed specifically as a portfolio and learning project for technical software engineering interviews.

---

## 🌟 Features

- **Resource Management**: Browse available rooms, equipment, and computer labs filterable by category.
- **Conflict-Free Reservations**: Real-time double-booking prevention algorithm using SQL overlap detection (`start_time < requested_end AND end_time > requested_start`).
- **RESTful Endpoints**: Predictable URL routing, clean HTTP methods (`GET`, `POST`, `DELETE`), and standard HTTP status codes (`200`, `201`, `400`, `404`, `409`, `500`).
- **Zero Database Setup**: Uses embedded SQLite (`campus_booking.db`) requiring no external database server installations.
- **Line-by-Line Commented Code**: Every file is fully documented for effortless interview walkthroughs.
- **Automated Test Suite**: Built-in HTTP testing script (`npm test`) to verify all API endpoints and double-booking prevention.

---

## 🏗️ Architecture & Request Lifecycle

```
[ Client / Postman / Browser ]
           │
           ▼
    HTTP Request (e.g. POST /api/bookings)
           │
           ▼
┌─────────────────────────────────────────┐
│           Express Web Server            │
│  ├── cors() middleware                  │
│  └── express.json() middleware          │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│              Router Layer               │
│  ├── /api/resources  (resources.js)     │
│  └── /api/bookings   (bookings.js)      │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│     Business & Validation Logic         │
│  ├── Check missing fields (400)         │
│  ├── Validate ISO dates (400)           │
│  ├── Resource lookup (404)              │
│  └── Double-booking overlap check (409) │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│           SQLite Database               │
│  ├── resources table                    │
│  └── bookings table                     │
└─────────────────────────────────────────┘
```

---

## 📁 Repository Structure

```
Campus Resource Booking API/
├── .env.example            # Environment variables template
├── .env                    # Active server configuration (PORT, DB_PATH)
├── .gitignore              # Ignores node_modules, .db files, and .env
├── package.json            # Project dependencies and npm execution scripts
├── README.md               # Main project documentation and setup guide
├── GUIDE.md                # Comprehensive beginner guide to APIs & backend concepts
├── INTERVIEW_QA.md         # Conversational interview questions & answers guide
└── src/
    ├── database.js         # SQLite database connection, tables setup & promise helpers
    ├── server.js           # Express app setup, middleware & global error handling
    ├── seed.js             # Script to populate database with sample campus resources
    ├── test-api.js         # Interactive automated script to test all endpoints
    └── routes/
        ├── resources.js    # Routes for GET /api/resources and GET /api/resources/:id
        └── bookings.js     # Routes for POST /api/bookings, GET /api/bookings, DELETE /api/bookings/:id
```

---

## 🚀 Quick Start Guide

### Prerequisites
1. Install **Node.js** (v18 or higher recommended) from [nodejs.org](https://nodejs.org).
2. Git (optional) or terminal access.

### Installation Steps

1. **Clone or navigate to the project directory:**
   ```bash
   cd "e:/Campus Resource Booking API"
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Seed the database with sample campus resources:**
   ```bash
   npm run seed
   ```
   *This creates `campus_booking.db` and populates sample rooms, labs, and equipment.*

4. **Start the API server:**
   ```bash
   npm start
   ```
   The server will start running at: `http://localhost:3000`

5. **Run the automated API test suite (in a separate terminal):**
   ```bash
   npm test
   ```

---

## 📑 API Endpoint Documentation

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Server health check & status | `200` |
| `GET` | `/api/resources` | Fetch all campus resources (optional query `?type=ROOM`) | `200`, `500` |
| `GET` | `/api/resources/:id` | Fetch single resource by ID | `200`, `404`, `500` |
| `POST` | `/api/bookings` | Reserve a resource (includes double-booking check) | `201`, `400`, `404`, `409`, `500` |
| `GET` | `/api/bookings` | List active bookings (optional `?user_email=...`) | `200`, `500` |
| `DELETE` | `/api/bookings/:id` | Cancel a booking by ID | `200`, `400`, `404`, `500` |

---

## 🧪 Request & Response Payload Examples

### 1. Reserve a Resource (`POST /api/bookings`)

**Request Body:**
```json
{
  "resource_id": 1,
  "user_name": "Jordan Lee",
  "user_email": "jordan.lee@campus.edu",
  "start_time": "2026-09-05T14:00:00Z",
  "end_time": "2026-09-05T16:00:00Z"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Booking created successfully!",
  "data": {
    "id": 2,
    "resource_id": 1,
    "user_name": "Jordan Lee",
    "user_email": "jordan.lee@campus.edu",
    "start_time": "2026-09-05T14:00:00Z",
    "end_time": "2026-09-05T16:00:00Z",
    "status": "CONFIRMED",
    "created_at": "2026-08-31 01:40:00"
  }
}
```

**Double-Booking Conflict Response (`409 Conflict`):**
```json
{
  "success": false,
  "error": "Double-booking conflict! The resource is already reserved during the requested time period.",
  "conflicting_booking": {
    "id": 2,
    "resource_id": 1,
    "start_time": "2026-09-05T14:00:00Z",
    "end_time": "2026-09-05T16:00:00Z",
    "status": "CONFIRMED"
  }
}
```

---

## 📚 Learning & Interview Guides

- **[GUIDE.md](GUIDE.md)**: Complete step-by-step guide explaining backend concepts, REST, databases, and line-by-line code breakdowns.
- **[INTERVIEW_QA.md](INTERVIEW_QA.md)**: Practice interview questions, architecture explanations, live-coding solutions, and follow-up Q&A.

---

## 📜 License
This project is open-source under the MIT License.
