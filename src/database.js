// ============================================================================
// DATABASE CONNECTION & HELPER METHODS (src/database.js)
// ============================================================================
// This file sets up our SQLite database connection, creates our database tables,
// and provides clean Promise-based helper functions so our routes can use async/await.

// Import the 'path' module from Node.js to safely build file paths across Operating Systems.
const path = require('path');

// Import the 'sqlite3' library to interact with SQLite databases.
// verbose() provides more detailed error traces, which helps tremendously during debugging.
const sqlite3 = require('sqlite3').verbose();

// Import 'dotenv' to load environment variables from our .env file.
require('dotenv').config();

// Determine the database file path from environment variables, or fallback to 'campus_booking.db'.
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'campus_booking.db');

// Create and open the SQLite database connection.
// If the file 'campus_booking.db' does not exist yet, SQLite will automatically create it!
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    // Log an error if we fail to open the database file.
    console.error('❌ Error connecting to SQLite database:', err.message);
  } else {
    // Log success when connected to the database.
    console.log(`✅ Connected to SQLite database at: ${dbPath}`);
  }
});

// Initialize database tables using db.serialize().
// serialize() ensures that SQL statements execute sequentially in order.
db.serialize(() => {
  // Enforce foreign key constraints in SQLite (SQLite disables foreign keys by default for backwards compatibility).
  db.run('PRAGMA foreign_keys = ON;');

  // 1. Create the 'resources' table if it doesn't exist already.
  // This table stores items that can be booked (e.g., Study Rooms, Projectors, Labs).
  db.run(`
    CREATE TABLE IF NOT EXISTS resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,  -- Unique numeric ID for each resource (1, 2, 3...)
      name TEXT NOT NULL,                     -- Resource name (e.g., "Quiet Study Room A")
      type TEXT NOT NULL,                     -- Resource category (e.g., "ROOM", "EQUIPMENT", "LAB")
      location TEXT NOT NULL,                 -- Physical location (e.g., "Library 2nd Floor")
      capacity INTEGER DEFAULT 1,             -- Maximum capacity/people allowed
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP -- Automatic timestamp of when resource was added
    )
  `);

  // 2. Create the 'bookings' table if it doesn't exist already.
  // This table stores reservations made by users for specific resources.
  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,  -- Unique numeric ID for each booking reservation
      resource_id INTEGER NOT NULL,          -- Foreign key linking to resources.id
      user_name TEXT NOT NULL,               -- Name of the person booking (e.g., "Alex Johnson")
      user_email TEXT NOT NULL,              -- Email of the person booking (e.g., "alex@campus.edu")
      start_time TEXT NOT NULL,              -- Booking start time in ISO 8601 string format
      end_time TEXT NOT NULL,                -- Booking end time in ISO 8601 string format
      status TEXT DEFAULT 'CONFIRMED',       -- Booking status ('CONFIRMED' or 'CANCELLED')
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- Automatic timestamp of reservation creation
      FOREIGN KEY (resource_id) REFERENCES resources (id) ON DELETE CASCADE
    )
  `);
});

// ----------------------------------------------------------------------------
// PROMISE-BASED HELPER FUNCTIONS
// The standard sqlite3 library uses callbacks (err, result).
// Wrapping them in Promises allows us to write clean async/await code in our routes.
// ----------------------------------------------------------------------------

// Helper 1: Run SQL commands like INSERT, UPDATE, or DELETE (returns changes / lastID)
function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    // db.run executes SQL statements that do not return rows.
    // We use regular function() syntax instead of arrow function because 'this' contains lastID and changes.
    db.run(sql, params, function (err) {
      if (err) {
        reject(err); // Reject the Promise if an error occurred
      } else {
        // Resolve with the inserted ID (lastID) and number of affected rows (changes)
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
}

// Helper 2: Fetch all matching rows (e.g. for SELECT queries returning multiple rows)
function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    // db.all executes SQL statements and passes an array of result rows to callback
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows); // Resolve with the array of database rows
      }
    });
  });
}

// Helper 3: Fetch a single matching row (e.g. for SELECT queries by ID)
function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    // db.get executes SQL statements and passes the first matching row to callback
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row); // Resolve with the single row object (or undefined if not found)
      }
    });
  });
}

// Export the database instance and our promise helper functions so other files can import them.
module.exports = {
  db,
  dbRun,
  dbAll,
  dbGet,
};
