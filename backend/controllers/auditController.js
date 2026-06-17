import { query } from '../database/db.js';

export const getAuditLogs = async (req, res) => {
  try {
    const logs = await query(`
      SELECT 
        a.id, 
        a.action, 
        a.details, 
        a.created_at, 
        u.username,
        u.name as user_fullname,
        u.role as user_role
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 100
    `);
    res.json(logs);
  } catch (error) {
    console.error('Fetch Audit Logs Error:', error);
    res.status(500).json({ error: 'Failed to retrieve audit logs.' });
  }
};
