// ============================================================================
// DATABASE SEED SCRIPT (src/seed.js)
// ============================================================================
// Run this script (`npm run seed`) to populate the SQLite database with sample campus resources.

const { dbRun, dbAll } = require('./database');

async function seedDatabase() {
  console.log('🌱 Seeding Campus Resource Booking Database...');

  try {
    // 1. Clear existing resources and bookings (optional reset)
    await dbRun('DELETE FROM bookings');
    await dbRun('DELETE FROM resources');

    // Reset SQL sequence primary key IDs to 1
    await dbRun("DELETE FROM sqlite_sequence WHERE name='resources' OR name='bookings'");

    // 2. Define sample campus resources to insert
    const sampleResources = [
      {
        name: 'Quiet Study Room A1',
        type: 'ROOM',
        location: 'Library - 2nd Floor (East Wing)',
        capacity: 4,
      },
      {
        name: 'Group Collaboration Pod B3',
        type: 'ROOM',
        location: 'Student Center - 1st Floor',
        capacity: 8,
      },
      {
        name: 'Engineering Computer Lab 3',
        type: 'LAB',
        location: 'Engineering Building - Room 302',
        capacity: 25,
      },
      {
        name: '4K Ultra HD Projector Unit 2',
        type: 'EQUIPMENT',
        location: 'AV Equipment Desk - Main Desk',
        capacity: 1,
      },
      {
        name: 'Campus Auditorium & Lecture Hall B',
        type: 'ROOM',
        location: 'Academic Complex - Ground Floor',
        capacity: 100,
      },
    ];

    // 3. Insert sample resources into 'resources' table
    for (const res of sampleResources) {
      await dbRun(
        'INSERT INTO resources (name, type, location, capacity) VALUES (?, ?, ?, ?)',
        [res.name, res.type, res.location, res.capacity]
      );
    }

    console.log(`✅ Successfully seeded ${sampleResources.length} campus resources!`);

    // 4. Insert 1 sample initial booking for testing
    const sampleBooking = {
      resource_id: 1, // Quiet Study Room A1
      user_name: 'Jordan Lee',
      user_email: 'jordan.lee@campus.edu',
      start_time: '2026-09-01T10:00:00Z',
      end_time: '2026-09-01T12:00:00Z',
    };

    await dbRun(
      `INSERT INTO bookings (resource_id, user_name, user_email, start_time, end_time, status)
       VALUES (?, ?, ?, ?, ?, 'CONFIRMED')`,
      [
        sampleBooking.resource_id,
        sampleBooking.user_name,
        sampleBooking.user_email,
        sampleBooking.start_time,
        sampleBooking.end_time,
      ]
    );

    console.log('✅ Successfully seeded 1 sample booking!');

    // Fetch and display resources
    const allResources = await dbAll('SELECT * FROM resources');
    console.log('\n================ Current Campus Resources ================');
    console.table(allResources);

    console.log('\n🎉 Database seeding completed successfully! You can now start the server with: npm start');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Execute seed function
seedDatabase();
