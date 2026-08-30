// ============================================================================
// EXPRESS SERVER ENTRY POINT (src/server.js)
// ============================================================================
// Main server configuration file that bootstraps our Express REST API application.

// Load environment variables from .env file into process.env
require('dotenv').config();

// Import Express web framework
const express = require('express');

// Import CORS middleware to allow cross-origin requests from frontend apps
const cors = require('cors');

// Import route modules
const resourcesRouter = require('./routes/resources');
const bookingsRouter = require('./routes/bookings');

// Create Express application instance
const app = express();

// Set port from environment variables or default to 3000
const PORT = process.env.PORT || 3000;

// ----------------------------------------------------------------------------
// MIDDLEWARE CONFIGURATION
// Middleware functions execute in order for every HTTP request entering the server.
// ----------------------------------------------------------------------------

// 1. Enable CORS so web browsers can make requests to this API from any domain
app.use(cors());

// 2. Enable Express built-in JSON parser middleware
// This parses incoming JSON request bodies and makes them accessible under req.body
app.use(express.json());

// ----------------------------------------------------------------------------
// ROUTES MOUNTING
// ----------------------------------------------------------------------------

// Root Welcome Endpoint (returns API overview when visiting base URL)
app.get('/', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Welcome to the Campus Resource Booking API!',
    documentation: 'See README.md and GUIDE.md for full instructions.',
    available_endpoints: {
      health_check: 'GET /api/health',
      all_resources: 'GET /api/resources',
      filter_resources_by_type: 'GET /api/resources?type=ROOM',
      resource_details: 'GET /api/resources/:id',
      all_bookings: 'GET /api/bookings',
      create_booking: 'POST /api/bookings',
      cancel_booking: 'DELETE /api/bookings/:id'
    }
  });
});

// Health Check Endpoint (useful to verify if server is online)
app.get('/api/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Campus Resource Booking API is live and healthy!',
    timestamp: new Date().toISOString(),
  });
});

// Mount Resource Routes (e.g. GET /api/resources, GET /api/resources/:id)
app.use('/api/resources', resourcesRouter);

// Mount Booking Routes (e.g. POST /api/bookings, GET /api/bookings, DELETE /api/bookings/:id)
app.use('/api/bookings', bookingsRouter);

// ----------------------------------------------------------------------------
// ERROR HANDLING MIDDLEWARE
// ----------------------------------------------------------------------------

// Handler for 404 Not Found (triggers if request URL does not match any route above)
app.use((req, res, next) => {
  return res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global 500 Error Handler (catches unhandled server errors)
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack);
  return res.status(500).json({
    success: false,
    error: 'An internal server error occurred.',
  });
});

// ----------------------------------------------------------------------------
// START SERVER LISTENER
// ----------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`🚀 Campus Resource Booking API Server Running!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`📚 Resources: http://localhost:${PORT}/api/resources`);
  console.log(`📅 Bookings: http://localhost:${PORT}/api/bookings`);
  console.log('====================================================');
});

// Export app for testing purposes
module.exports = app;
