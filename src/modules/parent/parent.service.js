import pool from '../../lib/db.js';
import { convertFromUTC } from '../../utils/timezone.js';
import { Info } from 'luxon';

export const parentService = {
  createParent: async ({ name, email, timezone }) => {
    if (!Info.isValidIANAZone(timezone)) {
      throw new Error(`Invalid timezone: "${timezone}"`);
    }
    const query = `
      INSERT INTO parents (name, email, timezone)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [name, email, timezone]);
    return rows[0];
  },

  getAvailableOfferings: async (parentId) => {
    const parentRes = await pool.query('SELECT timezone FROM parents WHERE id = $1', [parentId]);
    if (parentRes.rowCount === 0) {
      const err = new Error(`Parent with ID ${parentId} does not exist`);
      err.status = 404;
      throw err;
    }
    const parentZone = parentRes.rows[0].timezone;

    const offeringsQuery = `
      SELECT o.id, o.title, o.timezone AS offering_timezone, o.course_id, c.title AS course_title, o.teacher_id, t.name AS teacher_name
      FROM offerings o
      JOIN courses c ON c.id = o.course_id
      JOIN teachers t ON t.id = o.teacher_id
      ORDER BY o.created_at DESC;
    `;
    const offeringsRes = await pool.query(offeringsQuery);
    const offerings = offeringsRes.rows;

    const formattedOfferings = [];
    for (const offering of offerings) {
      const sessionsRes = await pool.query(
        'SELECT id, start_time, end_time FROM sessions WHERE offering_id = $1 ORDER BY start_time ASC',
        [offering.id]
      );
      
      const formattedSessions = sessionsRes.rows.map(s => ({
        id: s.id,
        startTime: convertFromUTC(s.start_time, parentZone),
        endTime: convertFromUTC(s.end_time, parentZone)
      }));

      formattedOfferings.push({
        id: offering.id,
        title: offering.title,
        courseId: offering.course_id,
        courseTitle: offering.course_title,
        teacherId: offering.teacher_id,
        teacherName: offering.teacher_name,
        offeringTimezone: offering.offering_timezone,
        sessions: formattedSessions
      });
    }

    return formattedOfferings;
  },

  getParentBookings: async (parentId) => {
    const parentRes = await pool.query('SELECT timezone FROM parents WHERE id = $1', [parentId]);
    if (parentRes.rowCount === 0) {
      const err = new Error(`Parent with ID ${parentId} does not exist`);
      err.status = 404;
      throw err;
    }
    const parentZone = parentRes.rows[0].timezone;

    const bookingsQuery = `
      SELECT b.id AS booking_id, b.booked_at, o.id AS offering_id, o.title AS offering_title, o.course_id, c.title AS course_title, o.teacher_id, t.name AS teacher_name
      FROM bookings b
      JOIN offerings o ON o.id = b.offering_id
      JOIN courses c ON c.id = o.course_id
      JOIN teachers t ON t.id = o.teacher_id
      WHERE b.parent_id = $1
      ORDER BY b.booked_at DESC;
    `;
    const bookingsRes = await pool.query(bookingsQuery, [parentId]);
    const bookings = bookingsRes.rows;

    const formattedBookings = [];
    for (const b of bookings) {
      const sessionsRes = await pool.query(
        'SELECT id, start_time, end_time FROM sessions WHERE offering_id = $1 ORDER BY start_time ASC',
        [b.offering_id]
      );

      const formattedSessions = sessionsRes.rows.map(s => ({
        id: s.id,
        startTime: convertFromUTC(s.start_time, parentZone),
        endTime: convertFromUTC(s.end_time, parentZone)
      }));

      formattedBookings.push({
        bookingId: b.booking_id,
        bookedAt: convertFromUTC(b.booked_at, parentZone),
        offering: {
          id: b.offering_id,
          title: b.offering_title,
          courseId: b.course_id,
          courseTitle: b.course_title,
          teacherId: b.teacher_id,
          teacherName: b.teacher_name,
          sessions: formattedSessions
        }
      });
    }

    return formattedBookings;
  }
};
