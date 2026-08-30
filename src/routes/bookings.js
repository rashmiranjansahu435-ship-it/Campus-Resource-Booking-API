// ============================================================================
// BOOKING ROUTES (src/routes/bookings.js)
// ============================================================================
// This file handles HTTP requests for Resource Reservations (Bookings).
// It includes business logic for validating booking requests, detecting double-bookings,
// listing active reservations, and cancelling existing bookings.

// Import express to construct route handlers.
const express = require('express');

// Create Express Router instance.
const router = express.Router();

// Import database query helper functions from src/database.js.
const { dbRun, dbAll, dbGet } = require('../database');

// ----------------------------------------------------------------------------
// ROUTE 1: POST /api/bookings
// Description: Create a new reservation for a campus resource.
// Request Body (JSON):
// {
//   "resource_id": 1,
//   "user_name": "Alex Johnson",
//   "user_email": "alex@campus.edu",
//   "start_time": "2026-09-01T10:00:00Z",
//   "end_time": "2026-09-01T12:00:00Z"
// }
// ----------------------------------------------------------------------------
router.post('/', async (req, res) => {
  try {
    // Step 1: Destructure user input parameters from the incoming request body
    const { resource_id, user_name, user_email, start_time, end_time } = req.body;

    // Step 2: Validate required input fields
    // If any required field is missing, return HTTP status 400 (Bad Request)
    if (!resource_id || !user_name || !user_email || !start_time || !end_time) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields. Please provide resource_id, user_name, user_email, start_time, and end_time.',
      });
    }

    // Step 3: Validate ISO Date format and logic
    const start = new Date(start_time);
    const end = new Date(end_time);

    // Check if dates are valid ISO date objects
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Please use ISO 8601 strings (e.g. "2026-09-01T10:00:00Z").',
      });
    }

    // Check if start_time is chronologically before end_time
    if (start >= end) {
      return res.status(400).json({
        success: false,
        error: 'start_time must be strictly earlier than end_time.',
      });
    }

    // Step 4: Verify if the requested resource exists in the database
    const resourceSql = 'SELECT * FROM resources WHERE id = ?';
    const resource = await dbGet(resourceSql, [resource_id]);

    if (!resource) {
      // Return HTTP status 404 (Not Found) if resource ID doesn't exist
      return res.status(404).json({
        success: false,
        error: `Resource with ID ${resource_id} does not exist.`,
      });
    }

    // Step 5: Prevent Double-Booking (Overlap Detection Algorithm)
    // Two time ranges [startA, endA] and [startB, endB] overlap IF AND ONLY IF:
    // startA < endB AND endA > startB
    // We check if there is ALREADY a CONFIRMED booking for this resource that overlaps with requested times.
    const overlapSql = `
      SELECT * FROM bookings
      WHERE resource_id = ?
        AND status = 'CONFIRMED'
        AND start_time < ?  -- existing start is before requested end
        AND end_time > ?    -- existing end is after requested start
    `;

    // Execute overlap query passing requested end_time and start_time
    const overlappingBookings = await dbAll(overlapSql, [resource_id, end_time, start_time]);

    // If matching overlapping bookings exist, reject the request with HTTP status 409 (Conflict)
    if (overlappingBookings.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Double-booking conflict! The resource is already reserved during the requested time period.',
        conflicting_booking: overlappingBookings[0], // Provide conflicting reservation details
      });
    }

    // Step 6: Insert the new confirmed booking into SQLite database
    const insertSql = `
      INSERT INTO bookings (resource_id, user_name, user_email, start_time, end_time, status)
      VALUES (?, ?, ?, ?, ?, 'CONFIRMED')
    `;

    const result = await dbRun(insertSql, [resource_id, user_name, user_email, start_time, end_time]);

    // Step 7: Fetch the newly created booking record to return in response
    const newBooking = await dbGet('SELECT * FROM bookings WHERE id = ?', [result.lastID]);

    // Return HTTP status 201 (Created) along with successful booking details
    return res.status(201).json({
      success: true,
      message: 'Booking created successfully!',
      data: newBooking,
    });
  } catch (error) {
    // Log unexpected errors
    console.error('Error creating booking:', error);

    // Return HTTP status 500
    return res.status(500).json({
      success: false,
      error: 'Failed to create booking due to a server error.',
    });
  }
});

// ----------------------------------------------------------------------------
// ROUTE 2: GET /api/bookings
// Description: Retrieve bookings list.
// Optional Query Parameters: ?user_email=alex@campus.edu or ?resource_id=1
// ----------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    // Extract optional query parameters
    const { user_email, resource_id, status } = req.query;

    // Join bookings with resources table so response includes resource name & location!
    let sql = `
      SELECT 
        b.id AS booking_id,
        b.resource_id,
        r.name AS resource_name,
        r.type AS resource_type,
        r.location AS resource_location,
        b.user_name,
        b.user_email,
        b.start_time,
        b.end_time,
        b.status,
        b.created_at
      FROM bookings b
      JOIN resources r ON b.resource_id = r.id
      WHERE 1=1
    `;
    let params = [];

    // Filter by user_email if provided
    if (user_email) {
      sql += ' AND UPPER(b.user_email) = UPPER(?)';
      params.push(user_email);
    }

    // Filter by resource_id if provided
    if (resource_id) {
      sql += ' AND b.resource_id = ?';
      params.push(resource_id);
    }

    // Filter by status if provided (default shows all or filter by 'CONFIRMED')
    if (status) {
      sql += ' AND UPPER(b.status) = UPPER(?)';
      params.push(status);
    }

    // Order bookings chronologically by start time
    sql += ' ORDER BY b.start_time DESC';

    // Execute query
    const bookings = await dbAll(sql, params);

    // Return HTTP status 200 (OK) with array of bookings
    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve bookings.',
    });
  }
});

// ----------------------------------------------------------------------------
// ROUTE 3: DELETE /api/bookings/:id
// Description: Cancel an existing resource booking by its ID.
// URL Parameter: :id (e.g. /api/bookings/5)
// ----------------------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  try {
    const bookingId = req.params.id;

    // Step 1: Check if booking exists in database
    const booking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);

    if (!booking) {
      // Return HTTP status 404 (Not Found) if booking ID doesn't exist
      return res.status(404).json({
        success: false,
        error: `Booking with ID ${bookingId} was not found.`,
      });
    }

    // Step 2: Check if booking is already cancelled
    if (booking.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        error: `Booking ID ${bookingId} is already cancelled.`,
      });
    }

    // Step 3: Update booking status to 'CANCELLED' in database
    // Note: We soft-delete (update status) instead of hard-deleting the row, which keeps audit records!
    const updateSql = "UPDATE bookings SET status = 'CANCELLED' WHERE id = ?";
    await dbRun(updateSql, [bookingId]);

    // Fetch updated record
    const updatedBooking = await dbGet('SELECT * FROM bookings WHERE id = ?', [bookingId]);

    // Return HTTP status 200 (OK) with success confirmation
    return res.status(200).json({
      success: true,
      message: `Booking ID ${bookingId} successfully cancelled.`,
      data: updatedBooking,
    });
  } catch (error) {
    console.error(`Error cancelling booking ID ${req.params.id}:`, error);
    return res.status(500).json({
      success: false,
      error: 'Failed to cancel booking.',
    });
  }
});

// Export the router module
module.exports = router;
