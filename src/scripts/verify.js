import http from 'http';
import app from '../app.js';

async function runVerification() {
  console.log('--------------------------------------------------');
  console.log('🚀 STARTING FUNCTIONAL & CONCURRENCY VERIFICATION');
  console.log('--------------------------------------------------');

  // 1. Spin up the Express server on a dynamic port
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`Server started programmatically on ${baseUrl}`);

  let createdTeacherId = null;
  let createdCourseId = null;
  let offering1Id = null;
  let offering2Id = null;
  let createdParentId = null;

  try {
    // --------------------------------------------------
    // TEST 1: Create Course
    // --------------------------------------------------
    console.log('\n--- TEST 1: Create Course ---');
    const courseRes = await fetch(`${baseUrl}/api/offerings/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Art & Drawing Camp',
        description: 'Vibrant sketches and watercolor painting for beginners.'
      })
    });
    const course = await courseRes.json();
    console.log('Response Status:', courseRes.status);
    console.log('Created Course:', course);
    createdCourseId = course.id;

    // --------------------------------------------------
    // TEST 2: Create Teacher Profile
    // --------------------------------------------------
    console.log('\n--- TEST 2: Create Teacher Profile ---');
    const teacherRes = await fetch(`${baseUrl}/api/teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Oliver Smith',
        email: 'oliver.smith@undoschool.com',
        timezone: 'Europe/London'
      })
    });
    const teacher = await teacherRes.json();
    console.log('Response Status:', teacherRes.status);
    console.log('Created Teacher:', teacher);
    createdTeacherId = teacher.id;

    // --------------------------------------------------
    // TEST 3: Create Offering 1 (No overlap)
    // --------------------------------------------------
    console.log('\n--- TEST 3: Create Offering 1 with Sessions ---');
    const offering1Res = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Watercolor Sketching Sunday Batch',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-05 10:00', endTime: '2026-07-05 11:30' },
          { startTime: '2026-07-12 10:00', endTime: '2026-07-12 11:30' }
        ]
      })
    });
    const offering1 = await offering1Res.json();
    console.log('Response Status:', offering1Res.status);
    console.log('Created Offering 1:', offering1);
    offering1Id = offering1.id;

    // --------------------------------------------------
    // TEST 4: Create Offering 2 (Overlapping sessions)
    // --------------------------------------------------
    console.log('\n--- TEST 4: Create Offering 2 with Internal Overlap (Should Fail) ---');
    const offering2FailRes = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Watercolor Sketching Midday Batch',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-05 11:00', endTime: '2026-07-05 12:00' }, // Overlaps internally with the session below!
          { startTime: '2026-07-05 10:30', endTime: '2026-07-05 11:30' }
        ]
      })
    });
    const offering2Fail = await offering2FailRes.json();
    console.log('Response Status (Expected 400):', offering2FailRes.status);
    console.log('Error Message:', offering2Fail);

    // Create Offering 2 properly (starts 1 hour after Offering 1 ends - NO overlap)
    console.log('\nCreating Offering 2 properly...');
    const offering2Res = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Watercolor Sketching Afternoon Batch',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-05 13:00', endTime: '2026-07-05 14:30' },
          { startTime: '2026-07-12 13:00', endTime: '2026-07-12 14:30' }
        ]
      })
    });
    const offering2 = await offering2Res.json();
    console.log('Response Status:', offering2Res.status);
    console.log('Created Offering 2:', offering2);
    offering2Id = offering2.id;

    // --------------------------------------------------
    // TEST 5: Create Parent Profile
    // --------------------------------------------------
    console.log('\n--- TEST 5: Create Parent Profile ---');
    const parentRes = await fetch(`${baseUrl}/api/parents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Michael Miller',
        email: 'michael.miller@gmail.com',
        timezone: 'America/New_York'
      })
    });
    const parent = await parentRes.json();
    console.log('Response Status:', parentRes.status);
    console.log('Created Parent:', parent);
    createdParentId = parent.id;

    // --------------------------------------------------
    // TEST 6: Available Offerings (Timezone Translated)
    // --------------------------------------------------
    console.log('\n--- TEST 6: Get Available Offerings (Translated to New York Time) ---');
    const getOfferingsRes = await fetch(`${baseUrl}/api/parents/${createdParentId}/offerings`);
    const availableOfferings = await getOfferingsRes.json();
    console.log('Response Status:', getOfferingsRes.status);
    
    // Let's filter to our created offerings and inspect the converted timings
    const filteredOfferings = availableOfferings.filter(o => o.id === offering1Id || o.id === offering2Id);
    console.log('Translated Offerings in NY Time:');
    console.log(JSON.stringify(filteredOfferings, null, 2));

    // Note check:
    // Europe/London is UTC+1 in July 2026 (British Summer Time).
    // America/New_York is UTC-4 in July 2026 (Eastern Daylight Time).
    // Difference is 5 hours.
    // London 10:00 AM -> New York 5:00 AM.
    // Let's verify this conversion in our console output.

    // --------------------------------------------------
    // TEST 7: Book Offering 1
    // --------------------------------------------------
    console.log('\n--- TEST 7: Book Offering 1 ---');
    const book1Res = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parentId: createdParentId,
        offeringId: offering1Id
      })
    });
    const booking1 = await book1Res.json();
    console.log('Response Status:', book1Res.status);
    console.log('Booking Result:', booking1);

    // --------------------------------------------------
    // TEST 8: Try to book Offering 1 again (Duplicate Check)
    // --------------------------------------------------
    console.log('\n--- TEST 8: Book Offering 1 Again (Should Fail - Duplicate) ---');
    const duplicateRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parentId: createdParentId,
        offeringId: offering1Id
      })
    });
    const duplicateBooking = await duplicateRes.json();
    console.log('Response Status (Expected 409):', duplicateRes.status);
    console.log('Error Message:', duplicateBooking);

    // --------------------------------------------------
    // TEST 9: Add Conflicting Sessions (Should Fail)
    // --------------------------------------------------
    console.log('\n--- TEST 9: Add Conflicting Sessions to Offering 2 (Should Fail) ---');
    const addSessionFailRes = await fetch(`${baseUrl}/api/teachers/offerings/${offering2Id}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessions: [
          { startTime: '2026-07-05 13:30', endTime: '2026-07-05 14:00' } // Conflicts with existing 13:00 - 14:30
        ]
      })
    });
    const addSessionFail = await addSessionFailRes.json();
    console.log('Response Status (Expected 400):', addSessionFailRes.status);
    console.log('Error Message:', addSessionFail);

    // --------------------------------------------------
    // TEST 10: Create a third offering that overlaps with Offering 1
    // --------------------------------------------------
    console.log('\n--- TEST 10: Create Offering 3 that overlaps with Offering 1 and try to book it ---');
    const offering3Res = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Watercolor Sketching Overlapping Sunday Batch',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-05 11:00', endTime: '2026-07-05 12:00' } // Overlaps with Offering 1 (10:00 - 11:30)
        ]
      })
    });
    const offering3 = await offering3Res.json();
    console.log('Created Offering 3 (Overlapping):', offering3);

    const book3Res = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parentId: createdParentId,
        offeringId: offering3.id
      })
    });
    const book3Error = await book3Res.json();
    console.log('Booking Offering 3 Status (Expected 400):', book3Res.status);
    console.log('Error Message:', book3Error);

    // --------------------------------------------------
    // TEST 11: Concurrent Overlap Booking Handling (Pessimistic Locking Validation)
    // --------------------------------------------------
    console.log('\n--- TEST 11: Concurrent Overlap Booking Handling (Pessimistic Locking Validation) ---');
    
    // Create offering 4 and offering 5 that overlap with each other, but not with Offering 1.
    // Parent will attempt to book both parallelly.
    // Due to locking, only one can succeed, and the second must be rejected with 400 conflict.
    
    const offering4Res = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Parallel Test Offering A',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-20 15:00', endTime: '2026-07-20 16:00' }
        ]
      })
    });
    const offering4 = await offering4Res.json();

    const offering5Res = await fetch(`${baseUrl}/api/teachers/offerings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        teacherId: createdTeacherId,
        title: 'Parallel Test Offering B (Overlaps with A)',
        timezone: 'Europe/London',
        sessions: [
          { startTime: '2026-07-20 15:30', endTime: '2026-07-20 16:30' } // Overlaps 15:30 - 16:00 with A!
        ]
      })
    });
    const offering5 = await offering5Res.json();

    console.log('Firing both booking requests concurrently via Promise.all...');
    const [resA, resB] = await Promise.all([
      fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: createdParentId, offeringId: offering4.id })
      }),
      fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: createdParentId, offeringId: offering5.id })
      })
    ]);

    const dataA = await resA.json();
    const dataB = await resB.json();

    console.log('Request A Response Status:', resA.status);
    console.log('Request A Response Body:', dataA);
    console.log('Request B Response Status:', resB.status);
    console.log('Request B Response Body:', dataB);

    // Assertions
    const statusCodes = [resA.status, resB.status];
    const okCount = statusCodes.filter(s => s === 210 || s === 201).length;
    const failCount = statusCodes.filter(s => s === 400).length;

    console.log('\n--- Concurrency Verification Summary ---');
    console.log(`Successful Bookings: ${okCount} (Expected: 1)`);
    console.log(`Rejected (Conflict) Bookings: ${failCount} (Expected: 1)`);

    if (okCount === 1 && failCount === 1) {
      console.log('✨ CONCURRENCY PESSIMISTIC LOCKING VERIFICATION PASSED BEAUTIFULLY! ✨');
    } else {
      console.error('❌ CONCURRENCY VERIFICATION FAILED!');
    }

    // --------------------------------------------------
    // TEST 12: Get Parent Bookings
    // --------------------------------------------------
    console.log('\n--- TEST 12: Get Parent Bookings (Translated to New York Time) ---');
    const bookingsRes = await fetch(`${baseUrl}/api/parents/${createdParentId}/bookings`);
    const bookingsList = await bookingsRes.json();
    console.log('Response Status:', bookingsRes.status);
    console.log('Parent Bookings:');
    console.log(JSON.stringify(bookingsList, null, 2));

  } catch (error) {
    console.error('Error during E2E verification:', error);
  } finally {
    // Shutdown the server cleanly
    console.log('\nShutting down server listener...');
    server.close();
    console.log('Done!');
  }
}

runVerification();
