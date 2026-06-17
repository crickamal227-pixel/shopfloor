import { query, queryOne, run } from '../database/db.js';
import { logAction } from '../utils/auditLogger.js';

export const getCategories = async (req, res) => {
  try {
    const categories = await query('SELECT * FROM labour_categories');
    res.json(categories);
  } catch (error) {
    console.error('Fetch Categories Error:', error);
    res.status(500).json({ error: 'Failed to retrieve labour categories.' });
  }
};

export const createCategory = async (req, res) => {
  const { id, name, hourly_rate } = req.body;

  if (!id || !name || hourly_rate === undefined) {
    return res.status(400).json({ error: 'ID, Name, and Hourly Rate are required.' });
  }

  try {
    const existing = await queryOne('SELECT id FROM labour_categories WHERE id = ?', [id]);
    if (existing) {
      return res.status(409).json({ error: `Category with ID '${id}' already exists.` });
    }

    await run('INSERT INTO labour_categories (id, name, hourly_rate) VALUES (?, ?, ?)', [id, name, hourly_rate]);
    await logAction(req.user.id, 'CREATE_CATEGORY', `Created Labour Category ${name} (Rate: ₹${hourly_rate}/hr)`);

    res.status(201).json({ message: 'Labour Category created successfully.', id });
  } catch (error) {
    console.error('Create Category Error:', error);
    res.status(500).json({ error: 'Failed to create labour category.' });
  }
};

export const updateCategory = async (req, res) => {
  const { id } = req.params;
  const { name, hourly_rate } = req.body;

  try {
    const existing = await queryOne('SELECT id FROM labour_categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Labour Category not found.' });
    }

    await run(
      'UPDATE labour_categories SET name = COALESCE(?, name), hourly_rate = COALESCE(?, hourly_rate) WHERE id = ?',
      [name, hourly_rate, id]
    );

    await logAction(req.user.id, 'UPDATE_CATEGORY', `Updated Labour Category ${id} with new rates.`);

    res.json({ message: `Labour Category ${id} updated successfully.` });
  } catch (error) {
    console.error('Update Category Error:', error);
    res.status(500).json({ error: 'Failed to update labour category.' });
  }
};

export const deleteCategory = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await queryOne('SELECT id FROM labour_categories WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Labour Category not found.' });
    }

    await run('DELETE FROM labour_categories WHERE id = ?', [id]);
    await logAction(req.user.id, 'DELETE_CATEGORY', `Deleted Labour Category ${id}`);

    res.json({ message: `Labour Category ${id} deleted successfully.` });
  } catch (error) {
    console.error('Delete Category Error:', error);
    res.status(500).json({ error: 'Failed to delete category. It might be referenced by active employees or logs.' });
  }
};
