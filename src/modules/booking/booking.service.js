import pool from '../../lib/db.js';
import { checkOverlap } from '../../utils/conflict.js';

export const bookingService = {
  createBooking: async ({ parentId, offeringId }) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const parentRes = await client.query(
        'SELECT id, timezone FROM parents WHERE id = $1 FOR UPDATE',
        [parentId]
      );
      if (parentRes.rowCount === 0) {
        const err = new Error(`Parent with ID ${parentId} does not exist`);
        err.status = 404;
        throw err;
      }

      const offeringRes = await client.query(
        'SELECT id FROM offerings WHERE id = $1',
        [offeringId]
      );
      if (offeringRes.rowCount === 0) {
        const err = new Error(`Offering with ID ${offeringId} does not exist`);
        err.status = 404;
        throw err;
      }

      const duplicateRes = await client.query(
        'SELECT id FROM bookings WHERE parent_id = $1 AND offering_id = $2',
        [parentId, offeringId]
      );
      if (duplicateRes.rowCount > 0) {
        const err = new Error(`Parent has already booked this offering`);
        err.status = 409;
        throw err;
      }

      const targetSessionsRes = await client.query(
        'SELECT start_time, end_time FROM sessions WHERE offering_id = $1',
        [offeringId]
      );
      const targetSessions = targetSessionsRes.rows;

      const bookedSessionsRes = await client.query(
        `SELECT s.start_time, s.end_time 
         FROM bookings b
         JOIN sessions s ON s.offering_id = b.offering_id
         WHERE b.parent_id = $1`,
        [parentId]
      );
      const bookedSessions = bookedSessionsRes.rows;

      for (const tSession of targetSessions) {
        for (const bSession of bookedSessions) {
          if (checkOverlap(tSession, bSession)) {
            const err = new Error('Booking conflict detected: One or more sessions in the selected offering overlap with your existing bookings.');
            err.status = 400;
            throw err;
          }
        }
      }

      const insertQuery = `
        INSERT INTO bookings (parent_id, offering_id)
        VALUES ($1, $2)
        RETURNING *;
      `;
      const insertRes = await client.query(insertQuery, [parentId, offeringId]);
      
      await client.query('COMMIT');
      return insertRes.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};
