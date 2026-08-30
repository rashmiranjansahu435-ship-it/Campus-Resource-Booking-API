// ============================================================================
// RESOURCE ROUTES (src/routes/resources.js)
// ============================================================================
// This file handles HTTP requests for Campus Resources (rooms, equipment, labs).

// Import express to create a Router instance.
const express = require('express');

// Create a new router object to group related resource endpoints.
const router = express.Router();

// Import our database query helpers (dbAll, dbGet) from src/database.js.
const { dbAll, dbGet } = require('../database');

// ----------------------------------------------------------------------------
// ROUTE 1: GET /api/resources
// Description: Retrieve a list of all campus resources.
// Optional Query Parameter: ?type=ROOM or ?type=EQUIPMENT
// ----------------------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    // Extract the optional 'type' query parameter from the URL request (e.g. /api/resources?type=ROOM)
    const { type } = req.query;

    let sql = 'SELECT * FROM resources'; // Default SQL query to select all resources
    let params = [];                     // Dynamic array for SQL query parameter substitution

    // If a 'type' filter was provided in the query string, add a WHERE clause
    if (type) {
      sql += ' WHERE UPPER(type) = UPPER(?)'; // Convert to uppercase for case-insensitive search
      params.push(type);
    }

    // Add ORDER BY clause to list resources alphabetically by name
    sql += ' ORDER BY name ASC';

    // Execute the SQL query using our dbAll helper function
    const resources = await dbAll(sql, params);

    // Send HTTP status 200 (OK) along with the array of resources in JSON format
    return res.status(200).json({
      success: true,
      count: resources.length,
      data: resources,
    });
  } catch (error) {
    // Log unexpected database errors to the console
    console.error('Error fetching resources:', error);

    // Send HTTP status 500 (Internal Server Error) if something broke on the server
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve campus resources from database.',
    });
  }
});

// ----------------------------------------------------------------------------
// ROUTE 2: GET /api/resources/:id
// Description: Retrieve details of a single campus resource by its ID.
// URL Parameter: :id (e.g., /api/resources/1)
// ----------------------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    // Extract resource ID from the URL path parameters
    const resourceId = req.params.id;

    // Define SQL query to search for a resource matching the provided ID
    const sql = 'SELECT * FROM resources WHERE id = ?';

    // Execute the query using dbGet helper function (which returns a single row or undefined)
    const resource = await dbGet(sql, [resourceId]);

    // If no matching resource was found in the database, return HTTP status 404 (Not Found)
    if (!resource) {
      return res.status(404).json({
        success: false,
        error: `Resource with ID ${resourceId} was not found.`,
      });
    }

    // Send HTTP status 200 (OK) with the resource details
    return res.status(200).json({
      success: true,
      data: resource,
    });
  } catch (error) {
    // Log server error details
    console.error(`Error fetching resource ID ${req.params.id}:`, error);

    // Return HTTP status 500
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve resource details.',
    });
  }
});

// Export the router module so server.js can mount it under '/api/resources'
module.exports = router;
