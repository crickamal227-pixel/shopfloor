import { run } from '../database/db.js';

/**
 * Inserts a record into the audit_logs table.
 * @param {number|null} userId - The user ID who performed the action.
 * @param {string} action - The categorizing label (e.g. 'LOGIN', 'CREATE_SO', 'STOP_JOB').
 * @param {string} details - A detailed string explaining the action.
 */
export const logAction = async (userId, action, details) => {
  try {
    await run(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [userId, action, details]
    );
  } catch (error) {
    console.error('Audit Log Insertion Failed:', error.message);
  }
};
