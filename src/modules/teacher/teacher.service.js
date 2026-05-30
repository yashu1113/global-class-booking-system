import pool from '../../lib/db.js';
import { convertToUTC, convertFromUTC } from '../../utils/timezone.js';
import { checkOverlap, hasInternalOverlap } from '../../utils/conflict.js';
import { Info } from 'luxon';

export const teacherService = {
  createTeacher: async ({ name, email, timezone }) => {
    if (!Info.isValidIANAZone(timezone)) {
      throw new Error(`Invalid timezone: "${timezone}"`);
    }
    const query = `
      INSERT INTO teachers (name, email, timezone)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    const { rows } = await pool.query(query, [name, email, timezone]);
    return rows[0];
  },

  createOffering: async ({ courseId, teacherId, title, timezone, sessions }) => {
    let targetZone = timezone;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const teacherRes = await client.query('SELECT timezone FROM teachers WHERE id = $1', [teacherId]);
      if (teacherRes.rowCount === 0) {
        const err = new Error(`Teacher with ID ${teacherId} does not exist`);
        err.status = 404;
        throw err;
      }
      
      if (!targetZone) {
        targetZone = teacherRes.rows[0].timezone;
      } else if (!Info.isValidIANAZone(targetZone)) {
        const err = new Error(`Invalid timezone: "${targetZone}"`);
        err.status = 400;
        throw err;
      }

      const courseRes = await client.query('SELECT id FROM courses WHERE id = $1', [courseId]);
      if (courseRes.rowCount === 0) {
        const err = new Error(`Course with ID ${courseId} does not exist`);
        err.status = 404;
        throw err;
      }

      const parsedSessions = [];
      if (sessions && sessions.length > 0) {
        for (const s of sessions) {
          const startUTC = convertToUTC(s.startTime, targetZone);
          const endUTC = convertToUTC(s.endTime, targetZone);
          if (startUTC >= endUTC) {
            const err = new Error(`Session start time (${s.startTime}) must be before end time (${s.endTime})`);
            err.status = 400;
            throw err;
          }
          parsedSessions.push({ startTime: startUTC, endTime: endUTC });
        }

        if (hasInternalOverlap(parsedSessions)) {
          const err = new Error('Provided sessions have overlapping timings');
          err.status = 400;
          throw err;
        }
      }

      const offeringQuery = `
        INSERT INTO offerings (course_id, teacher_id, title, timezone)
        VALUES ($1, $2, $3, $4)
        RETURNING *;
      `;
      const offeringRes = await client.query(offeringQuery, [courseId, teacherId, title, targetZone]);
      const offering = offeringRes.rows[0];

      const insertedSessions = [];
      for (const s of parsedSessions) {
        const sessionQuery = `
          INSERT INTO sessions (offering_id, start_time, end_time)
          VALUES ($1, $2, $3)
          RETURNING *;
        `;
        const sessionRes = await client.query(sessionQuery, [offering.id, s.startTime, s.endTime]);
        insertedSessions.push(sessionRes.rows[0]);
      }

      await client.query('COMMIT');

      return {
        ...offering,
        sessions: insertedSessions
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  addSessions: async (offeringId, sessionsList) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const offeringRes = await client.query('SELECT id, timezone FROM offerings WHERE id = $1', [offeringId]);
      if (offeringRes.rowCount === 0) {
        const err = new Error(`Offering with ID ${offeringId} does not exist`);
        err.status = 404;
        throw err;
      }
      const targetZone = offeringRes.rows[0].timezone;

      const existingSessionsRes = await client.query(
        'SELECT start_time, end_time FROM sessions WHERE offering_id = $1',
        [offeringId]
      );
      const existingSessions = existingSessionsRes.rows;

      const parsedNewSessions = [];
      for (const s of sessionsList) {
        const startUTC = convertToUTC(s.startTime, targetZone);
        const endUTC = convertToUTC(s.endTime, targetZone);
        if (startUTC >= endUTC) {
          const err = new Error(`Session start time (${s.startTime}) must be before end time (${s.endTime})`);
          err.status = 400;
          throw err;
        }
        parsedNewSessions.push({ startTime: startUTC, endTime: endUTC });
      }

      if (hasInternalOverlap(parsedNewSessions)) {
        const err = new Error('New sessions have internal overlapping timings');
        err.status = 400;
        throw err;
      }

      for (const newS of parsedNewSessions) {
        for (const existS of existingSessions) {
          if (checkOverlap(newS, existS)) {
            const err = new Error(`Session timing conflicts with an existing session in this offering`);
            err.status = 400;
            throw err;
          }
        }
      }

      const insertedSessions = [];
      for (const s of parsedNewSessions) {
        const sessionQuery = `
          INSERT INTO sessions (offering_id, start_time, end_time)
          VALUES ($1, $2, $3)
          RETURNING *;
        `;
        const sessionRes = await client.query(sessionQuery, [offeringId, s.startTime, s.endTime]);
        insertedSessions.push(sessionRes.rows[0]);
      }

      await client.query('COMMIT');
      return insertedSessions;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  getTeacherOfferings: async (teacherId) => {
    const teacherRes = await pool.query('SELECT timezone FROM teachers WHERE id = $1', [teacherId]);
    if (teacherRes.rowCount === 0) {
      const err = new Error(`Teacher with ID ${teacherId} does not exist`);
      err.status = 404;
      throw err;
    }
    const teacherZone = teacherRes.rows[0].timezone;

    const offeringsQuery = `
      SELECT o.id, o.title, o.timezone AS offering_timezone, o.course_id, c.title AS course_title
      FROM offerings o
      JOIN courses c ON c.id = o.course_id
      WHERE o.teacher_id = $1
      ORDER BY o.created_at DESC;
    `;
    const offeringsRes = await pool.query(offeringsQuery, [teacherId]);
    const offerings = offeringsRes.rows;

    const formattedOfferings = [];
    for (const offering of offerings) {
      const sessionsRes = await pool.query(
        'SELECT id, start_time, end_time FROM sessions WHERE offering_id = $1 ORDER BY start_time ASC',
        [offering.id]
      );
      
      const formattedSessions = sessionsRes.rows.map(s => ({
        id: s.id,
        startTime: convertFromUTC(s.start_time, teacherZone),
        endTime: convertFromUTC(s.end_time, teacherZone)
      }));

      formattedOfferings.push({
        id: offering.id,
        title: offering.title,
        courseId: offering.course_id,
        courseTitle: offering.course_title,
        offeringTimezone: offering.offering_timezone,
        sessions: formattedSessions
      });
    }

    return formattedOfferings;
  }
};
