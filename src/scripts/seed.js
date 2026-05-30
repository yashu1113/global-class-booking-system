import pg from 'pg';
import 'dotenv/config';
import { convertToUTC } from '../utils/timezone.js';

const { Client } = pg;

async function runSeed() {
  const dbName = process.env.DB_NAME || 'global_class_booking';
  console.log(`Connecting to target database "${dbName}" for seeding...`);

  const client = new Client({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: dbName,
  });

  try {
    await client.connect();

    // 1. Truncate existing data to prevent duplicate keys and starts clean
    console.log('Truncating existing tables cleanly...');
    await client.query('TRUNCATE TABLE bookings, sessions, offerings, parents, teachers, courses RESTART IDENTITY CASCADE;');

    // 2. Insert Courses
    console.log('Inserting courses...');
    const courseRes = await client.query(`
      INSERT INTO courses (title, description)
      VALUES 
        ('Minecraft Coding', 'Learn basic coding using Minecraft world building block systems.'),
        ('Python Programming', 'Introduction to core Python logic, lists, and variables.')
      RETURNING *;
    `);
    const courses = courseRes.rows;
    console.log(`Seeded ${courses.length} courses.`);

    // 3. Insert Teachers
    console.log('Inserting teachers...');
    const teacherRes = await client.query(`
      INSERT INTO teachers (name, email, timezone)
      VALUES 
        ('Anjali Sharma', 'anjali@undoschool.com', 'Asia/Kolkata'),
        ('Oliver Smith', 'oliver@undoschool.com', 'Europe/London')
      RETURNING *;
    `);
    const teachers = teacherRes.rows;
    console.log(`Seeded ${teachers.length} teachers.`);

    // 4. Insert Parents
    console.log('Inserting parents...');
    const parentRes = await client.query(`
      INSERT INTO parents (name, email, timezone)
      VALUES 
        ('Michael Miller', 'michael@gmail.com', 'America/New_York'),
        ('Yuki Tanaka', 'yuki@gmail.com', 'Asia/Tokyo')
      RETURNING *;
    `);
    const parents = parentRes.rows;
    console.log(`Seeded ${parents.length} parents.`);

    // 5. Insert Offerings & Sessions
    console.log('Inserting offering for Teacher Anjali (Asia/Kolkata)...');
    const offering1Res = await client.query(`
      INSERT INTO offerings (course_id, teacher_id, title, timezone)
      VALUES ($1, $2, 'Minecraft Saturday Batch', 'Asia/Kolkata')
      RETURNING *;
    `, [courses[0].id, teachers[0].id]);
    const offering1 = offering1Res.rows[0];

    // Seed sessions for offering 1:
    // Every Saturday 18:00 - 19:00 for Anjali is:
    // UTC for 2026-06-13 18:00 (Asia/Kolkata) => 12:30 UTC
    const s1Start = convertToUTC('2026-06-13 18:00', 'Asia/Kolkata');
    const s1End = convertToUTC('2026-06-13 19:00', 'Asia/Kolkata');
    const s2Start = convertToUTC('2026-06-20 18:00', 'Asia/Kolkata');
    const s2End = convertToUTC('2026-06-20 19:00', 'Asia/Kolkata');

    await client.query(`
      INSERT INTO sessions (offering_id, start_time, end_time)
      VALUES 
        ($1, $2, $3),
        ($1, $4, $5);
    `, [offering1.id, s1Start, s1End, s2Start, s2End]);

    console.log('Inserting offering for Teacher Oliver (Europe/London)...');
    const offering2Res = await client.query(`
      INSERT INTO offerings (course_id, teacher_id, title, timezone)
      VALUES ($1, $2, 'Python Evening Batch', 'Europe/London')
      RETURNING *;
    `, [courses[1].id, teachers[1].id]);
    const offering2 = offering2Res.rows[0];

    // Seed sessions for offering 2:
    // Saturday 17:00 - 18:00 (Europe/London is British Summer Time UTC+1 in June)
    // 2026-06-13 17:00 (Europe/London) => 16:00 UTC (Does NOT overlap with Anjali's 12:30 UTC session)
    const o2s1Start = convertToUTC('2026-06-13 17:00', 'Europe/London');
    const o2s1End = convertToUTC('2026-06-13 18:00', 'Europe/London');
    const o2s2Start = convertToUTC('2026-06-20 17:00', 'Europe/London');
    const o2s2End = convertToUTC('2026-06-20 18:00', 'Europe/London');

    await client.query(`
      INSERT INTO sessions (offering_id, start_time, end_time)
      VALUES 
        ($1, $2, $3),
        ($1, $4, $5);
    `, [offering2.id, o2s1Start, o2s1End, o2s2Start, o2s2End]);

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error during database seed:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runSeed();
