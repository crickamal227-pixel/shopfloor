import { query, queryOne, run } from '../database/db.js';
import { logAction } from '../utils/auditLogger.js';

export const getEmployees = async (req, res) => {
  try {
    const employees = await query(`
      SELECT 
        e.id, 
        e.name, 
        e.department_id, 
        d.name as department_name, 
        e.labour_category_id, 
        lc.name as labour_category_name, 
        lc.hourly_rate as hourly_rate, 
        e.skill_level, 
        e.status
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      JOIN labour_categories lc ON e.labour_category_id = lc.id
    `);
    res.json(employees);
  } catch (error) {
    console.error('Fetch Employees Error:', error);
    res.status(500).json({ error: 'Failed to retrieve employees.' });
  }
};

export const createEmployee = async (req, res) => {
  const { id, name, department_id, labour_category_id, skill_level, status } = req.body;

  if (!id || !name || !department_id || !labour_category_id || !skill_level) {
    return res.status(400).json({ error: 'Missing required employee fields.' });
  }

  try {
    const existing = await queryOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (existing) {
      return res.status(409).json({ error: `Employee with ID '${id}' already exists.` });
    }

    const employeeStatus = status || 'Active';

    await run(`
      INSERT INTO employees (id, name, department_id, labour_category_id, skill_level, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, department_id, labour_category_id, skill_level, employeeStatus]
    );

    await logAction(req.user.id, 'CREATE_EMPLOYEE', `Registered Employee ${name} (${id})`);

    res.status(201).json({ message: 'Employee registered successfully.', id });
  } catch (error) {
    console.error('Create Employee Error:', error);
    res.status(500).json({ error: 'Failed to register employee.' });
  }
};

export const updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { name, department_id, labour_category_id, skill_level, status } = req.body;

  try {
    const existing = await queryOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    await run(`
      UPDATE employees SET 
        name = COALESCE(?, name),
        department_id = COALESCE(?, department_id),
        labour_category_id = COALESCE(?, labour_category_id),
        skill_level = COALESCE(?, skill_level),
        status = COALESCE(?, status)
      WHERE id = ?`,
      [name, department_id, labour_category_id, skill_level, status, id]
    );

    await logAction(req.user.id, 'UPDATE_EMPLOYEE', `Updated Employee details for ${id}`);

    res.json({ message: `Employee ${id} updated successfully.` });
  } catch (error) {
    console.error('Update Employee Error:', error);
    res.status(500).json({ error: 'Failed to update employee.' });
  }
};

export const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await queryOne('SELECT id FROM employees WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    await run('DELETE FROM employees WHERE id = ?', [id]);
    await logAction(req.user.id, 'DELETE_EMPLOYEE', `Deleted Employee registry for ${id}`);

    res.json({ message: `Employee ${id} deleted successfully.` });
  } catch (error) {
    console.error('Delete Employee Error:', error);
    res.status(500).json({ error: 'Failed to delete employee.' });
  }
};
