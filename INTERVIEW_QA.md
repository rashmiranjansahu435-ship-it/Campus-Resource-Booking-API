# 🎙️ Interview Questions & Answers Guide: Campus Resource Booking API

This document is your secret weapon for technical software engineering interviews. It contains conversational, realistic answers to common questions interviewers will ask about this project, complete with code walkthroughs, practical live-coding questions, and follow-up responses.

---

## 🗣️ Part 1: High-Level Conceptual Questions

### Q1: "Can you give me a high-level overview of this project and why you built it?"

**Candidate Response:**
> "Sure! I built the **Campus Resource Booking API**, which is a RESTful backend web service that manages reservations for university campus facilities—things like study rooms, computer labs, and AV equipment. 
> 
> I built it because resource scheduling is a classic backend challenge. On paper, it sounds simple, but you quickly encounter real-world engineering problems like validation, relational data modeling, and most importantly, **preventing double-bookings** when multiple requests come in for the same resource at overlapping times. 
> 
> It's built with Node.js, Express, and an embedded SQLite database. It provides endpoints for listing available resources, creating conflict-free reservations, viewing user bookings, and cancelling reservations."

---

### Q2: "Explain your API architecture. How does a request flow through your system?"

**Candidate Response:**
> "My application follows a standard modular REST backend architecture divided into three clear layers: Server/Middleware layer, Router layer, and Database layer.
> 
> 1. **Client / Gateway**: A client sends an HTTP request (like a `POST /api/bookings` with a JSON body).
> 2. **Express & Middleware (`src/server.js`)**: The request hits our Express server. Middleware like `cors()` and `express.json()` parse incoming headers and convert the raw JSON string body into a native JavaScript object (`req.body`).
> 3. **Router Layer (`src/routes/bookings.js`)**: Express routes the request to the matching endpoint handler.
> 4. **Business & Validation Logic**: The handler validates that required fields exist, verifies that the requested resource ID exists, and runs an overlap SQL query to check if the resource is already booked during that time window.
> 5. **Database Layer (`src/database.js`)**: If validation passes, the server executes an SQL `INSERT` statement against SQLite and returns a `201 Created` HTTP response with the newly created booking details."

---

### Q3: "What database did you choose for this project and why?"

**Candidate Response:**
> "I chose **SQLite** using the `sqlite3` driver. 
> 
> For a lightweight service or portfolio application, SQLite is fantastic because it's a serverless, file-based SQL database. It stores the entire database in a single file (`campus_booking.db`), meaning there is zero database server administration or setup needed. 
> 
> More importantly, SQLite allows me to use **raw SQL queries** (`CREATE TABLE`, `SELECT`, `INSERT`, `UPDATE`), which gave me complete control over schema design, foreign key constraints (`FOREIGN KEY (resource_id) REFERENCES resources(id)`), and explicit time-overlap queries. In a production environment with massive concurrency, I could easily swap the SQLite driver for PostgreSQL using an ORM like Prisma or Knex."

---

## 🛠️ Part 2: Endpoint & Code Walkthrough Questions

### Q4: "Walk me through the `POST /api/bookings` endpoint step-by-step."

**Candidate Response:**
> "When a client sends a `POST` request to `/api/bookings`, my route handler performs a 5-step validation and creation process:
> 
> 1. **Extraction**: I extract `resource_id`, `user_name`, `user_email`, `start_time`, and `end_time` from `req.body`.
> 2. **Basic Validation**: I check if any of these fields are missing. If so, I immediately short-circuit and return `HTTP 400 Bad Request`.
> 3. **Date Logic Check**: I convert `start_time` and `end_time` to JavaScript `Date` objects and ensure `start_time < end_time`. If someone tries to send an end time earlier than the start time, it returns `HTTP 400`.
> 4. **Existence Check**: I run `SELECT * FROM resources WHERE id = ?` to verify the room actually exists. If not, it returns `HTTP 404 Not Found`.
> 5. **Double-Booking Overlap Query**: I query the `bookings` table for any existing `CONFIRMED` reservation for that resource where `start_time < requested_end AND end_time > requested_start`. If an overlapping row exists, I return `HTTP 409 Conflict`. Otherwise, I insert the row and return `HTTP 201 Created`."

---

## 💻 Part 3: Practical Live-Coding & Problem Solving Questions

### Q5: "How specifically do you prevent double-booking? Can you write or explain the SQL query?"

**Candidate Response:**
> "Double-booking prevention boils down to time interval overlap detection. 
> 
> Suppose an existing booking runs from $10:00$ to $12:00$. 
> If a user requests $11:00$ to $13:00$, they overlap. 
> If a user requests $09:00$ to $10:30$, they overlap.
> 
> Mathematically, two intervals $[A_{start}, A_{end}]$ and $[B_{start}, B_{end}]$ overlap if:
> $$A_{start} < B_{end} \quad \text{and} \quad A_{end} > B_{start}$$

**Code Snippet to explain:**
```javascript
// Overlap query in src/routes/bookings.js
const overlapSql = `
  SELECT * FROM bookings
  WHERE resource_id = ?
    AND status = 'CONFIRMED'
    AND start_time < ?  -- Existing start is earlier than requested end
    AND end_time > ?    -- Existing end is later than requested start
`;

// Pass [resource_id, requested_end_time, requested_start_time]
const conflicts = await dbAll(overlapSql, [resource_id, end_time, start_time]);

if (conflicts.length > 0) {
  return res.status(409).json({
    success: false,
    error: "Resource is already booked during the requested time period."
  });
}
```

---

### Q6: "How did you implement booking cancellation? Did you hard-delete or soft-delete?"

**Candidate Response:**
> "I chose to implement a **soft-delete** strategy using a `status` column rather than a hard SQL `DELETE FROM bookings` statement.
> 
> When a user sends a `DELETE /api/bookings/:id` request, my code updates the `status` column in SQLite from `'CONFIRMED'` to `'CANCELLED'`.
> 
> **Why Soft-Delete?**
> 1. **Audit History**: Campus administrators often need historical records to analyze room usage patterns.
> 2. **Data Safety**: If a student accidentally cancels a booking, support staff can restore it without data loss.
> 3. **Overlap Safety**: Cancelled bookings are ignored by our double-booking query (`WHERE status = 'CONFIRMED'`), freeing up the time slot for other users while preserving history."

**Code Snippet to explain:**
```javascript
// Soft delete logic in src/routes/bookings.js
const updateSql = "UPDATE bookings SET status = 'CANCELLED' WHERE id = ?";
await dbRun(updateSql, [bookingId]);
```

---

### Q7: "How do you handle timezones in your API?"

**Candidate Response:**
> "To prevent timezone confusion between clients in different regions or DST (Daylight Saving Time) changes, all timestamps in the database and API payload are standardized to **ISO 8601 strings in UTC** format (ending with `Z`, e.g., `"2026-09-01T14:00:00Z"`).
> 
> The backend server treats timestamps strictly as UTC strings when storing and performing comparisons in SQLite. The client frontend is responsible for converting the UTC string into the student's local browser timezone for display."

---

## 🚀 Part 4: Technical Deep Dive & Follow-Up Questions

### Follow-Up Question 1:
**Interviewer:** *"What if two users submit a booking request for the exact same room at the exact same millisecond? How do you prevent a race condition?"*

**Candidate Prepared Answer:**
> "Great question! That's a classic concurrency race condition issue. In SQLite or PostgreSQL, I would handle this using **Database Transactions with Locking** or **Database Level Exclusions**:
> 
> 1. **SQL Transactions**: Wrap the overlap check and insertion inside an explicit transaction (`BEGIN TRANSACTION` ... `COMMIT`).
> 2. **Database Row Locks**: In PostgreSQL, we can use `SELECT ... FOR UPDATE` to lock the resource row while checking for overlaps, ensuring no other concurrent request can read or write until the first transaction finishes.
> 3. **Redis Lock**: In high-throughput distributed systems, we could acquire a distributed mutex lock in Redis keyed by `resource_id` before evaluating the booking logic."

---

### Follow-Up Question 2:
**Interviewer:** *"If the `bookings` table grows to millions of rows, how would you ensure the double-booking query remains fast?"*

**Candidate Prepared Answer:**
> "As the `bookings` table scales, executing a full table scan for overlap checks would slow down. I would optimize this by adding a **Composite Database Index** on `(resource_id, status, start_time, end_time)`:
> 
> ```sql
> CREATE INDEX idx_bookings_lookup ON bookings (resource_id, status, start_time, end_time);
> ```
> 
> This allows the B-Tree database index to instantly filter down to rows for that specific resource and status in $O(\log N)$ time, avoiding costly full table scans."

---

## 💡 Quick Tips for your Interview Day

1. **Be Conversational**: Don't memorize definitions like a textbook. Use analogies (e.g., "API is like a digital waiter").
2. **Highlight Decisions**: Explain *why* you chose something (e.g., "I used soft-delete instead of hard-delete to preserve audit logs").
3. **Be Honest**: If asked about something you haven't implemented (like OAuth or Redis), say: *"In my current version I used simplified validation, but for production I would add JWT authentication or Redis locks."* Interviewers love when candidates understand production trade-offs!
