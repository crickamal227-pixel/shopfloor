import { query, run } from '../database/db.js';
import { logAction } from '../utils/auditLogger.js';

export const getDepartments = async (req, res) => {
  try {
    const depts = await query('SELECT * FROM departments');
    res.json(depts);
  } catch (error) {
    console.error('Fetch Departments Error:', error);
    res.status(500).json({ error: 'Failed to retrieve departments.' });
  }
};

export const createDepartment = async (req, res) => {
  const { id, name } = req.body;
  if (!id || !name) {
    return res.status(400).json({ error: 'ID and Name are required.' });
  }
  try {
    await run('INSERT INTO departments (id, name) VALUES (?, ?)', [id, name]);
    await logAction(req.user.id, 'CREATE_DEPT', `Created Department: ${name} (${id})`);
    res.status(201).json({ message: 'Department created successfully.', id });
  } catch (error) {
    console.error('Create Department Error:', error);
    res.status(500).json({ error: 'Failed to create department.' });
  }
};

export const getWorkCenters = async (req, res) => {
  try {
    const wcs = await query(`
      SELECT wc.id, wc.name, wc.department_id, d.name as department_name
      FROM work_centers wc
      JOIN departments d ON wc.department_id = d.id
    `);
    res.json(wcs);
  } catch (error) {
    console.error('Fetch Work Centers Error:', error);
    res.status(500).json({ error: 'Failed to retrieve work centers.' });
  }
};

export const createWorkCenter = async (req, res) => {
  const { id, name, department_id } = req.body;
  if (!id || !name || !department_id) {
    return res.status(400).json({ error: 'ID, Name, and Department ID are required.' });
  }
  try {
    await run('INSERT INTO work_centers (id, name, department_id) VALUES (?, ?, ?)', [id, name, department_id]);
    await logAction(req.user.id, 'CREATE_WC', `Created Work Center: ${name} in ${department_id}`);
    res.status(201).json({ message: 'Work center created successfully.', id });
  } catch (error) {
    console.error('Create Work Center Error:', error);
    res.status(500).json({ error: 'Failed to create work center.' });
  }
};
