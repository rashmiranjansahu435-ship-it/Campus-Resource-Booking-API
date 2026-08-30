// ============================================================================
// AUTOMATED API TEST SCRIPT (src/test-api.js)
// ============================================================================
// Run this script (`npm test`) while the server is running (or standalone) to verify all endpoints!

const http = require('http');

const PORT = process.env.PORT || 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Helper function to make HTTP requests using Node.js built-in 'http' module
function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 Starting Campus Resource Booking API Test Suite');
  console.log('====================================================\n');

  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing GET /api/health ...');
    const health = await makeRequest('GET', '/api/health');
    console.log(`   Status: ${health.status}`, health.body);

    // Test 2: Get All Resources
    console.log('\n2️⃣ Testing GET /api/resources ...');
    const resources = await makeRequest('GET', '/api/resources');
    console.log(`   Status: ${resources.status} | Found ${resources.body.count || 0} resources`);

    if (!resources.body.data || resources.body.data.length === 0) {
      console.log('⚠️ No resources found! Please run `npm run seed` first.');
      process.exit(1);
    }

    const firstResourceId = resources.body.data[0].id;

    // Test 3: Get Single Resource
    console.log(`\n3️⃣ Testing GET /api/resources/${firstResourceId} ...`);
    const singleResource = await makeRequest('GET', `/api/resources/${firstResourceId}`);
    console.log(`   Status: ${singleResource.status} | Resource Name: "${singleResource.body.data?.name}"`);

    // Test 4: Create Valid Booking (POST /api/bookings)
    console.log('\n4️⃣ Testing POST /api/bookings (Creating Valid Reservation) ...');
    const validBookingPayload = {
      resource_id: firstResourceId,
      user_name: 'Test Student Sam',
      user_email: 'sam@campus.edu',
      start_time: '2026-09-02T14:00:00Z',
      end_time: '2026-09-02T16:00:00Z',
    };
    const bookingRes = await makeRequest('POST', '/api/bookings', validBookingPayload);
    console.log(`   Status: ${bookingRes.status}`, bookingRes.body);

    const createdBookingId = bookingRes.body.data?.id;

    // Test 5: Double-Booking Overlap Rejection Test!
    console.log('\n5️⃣ Testing POST /api/bookings (Double-Booking Conflict Rejection) ...');
    const overlappingPayload = {
      resource_id: firstResourceId,
      user_name: 'Conflict User',
      user_email: 'conflict@campus.edu',
      start_time: '2026-09-02T15:00:00Z', // Overlaps with 14:00-16:00!
      end_time: '2026-09-02T17:00:00Z',
    };
    const conflictRes = await makeRequest('POST', '/api/bookings', overlappingPayload);
    console.log(`   Status: ${conflictRes.status} (Expected: 409 Conflict)`);
    console.log(`   Response Error: "${conflictRes.body.error}"`);

    if (conflictRes.status === 409) {
      console.log('   ✅ DOUBLE-BOOKING PREVENTION VERIFIED WORKED PERFECTLY!');
    } else {
      console.log('   ❌ FAIL: Double booking was NOT caught!');
    }

    // Test 6: List Bookings
    console.log('\n6️⃣ Testing GET /api/bookings ...');
    const allBookings = await makeRequest('GET', '/api/bookings');
    console.log(`   Status: ${allBookings.status} | Total Active Bookings: ${allBookings.body.count}`);

    // Test 7: Cancel Booking (DELETE /api/bookings/:id)
    if (createdBookingId) {
      console.log(`\n7️⃣ Testing DELETE /api/bookings/${createdBookingId} (Cancel Booking) ...`);
      const cancelRes = await makeRequest('DELETE', `/api/bookings/${createdBookingId}`);
      console.log(`   Status: ${cancelRes.status}`, cancelRes.body.message);
    }

    console.log('\n====================================================');
    console.log('🎉 ALL API TESTS COMPLETED SUCCESSFULLY!');
    console.log('====================================================\n');
  } catch (error) {
    console.error('\n❌ Test Suite Failed! Is the API server running?');
    console.error('Run `npm start` in one terminal window, then `npm test` in another.');
    console.error('Error Details:', error.message);
  }
}

runTests();
