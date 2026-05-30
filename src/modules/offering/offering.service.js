import pool from '../../lib/db.js';

export const offeringService = {
  createCourse: async ({ title, description }) => {
    const query = `
      INSERT INTO courses (title, description)
      VALUES ($1, $2)
      RETURNING *;
    `;
    const values = [title, description || null];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }
};
