import { query, queryOne, run } from '../database/db.js';
import { logAction } from '../utils/auditLogger.js';

// Get all Sales Orders with their aggregated actual costs and manhours
export const getSalesOrders = async (req, res) => {
  try {
    const sql = `
      SELECT 
        so.id, 
        so.customer_name, 
        so.project_description, 
        so.planned_manhours, 
        so.planned_labour_cost, 
        so.start_date, 
        so.target_completion_date, 
        so.status,
        COALESCE(SUM(tx.manhours), 0) as actual_manhours,
        COALESCE(SUM(tx.labour_cost), 0) as actual_labour_cost
      FROM sales_orders so
      LEFT JOIN transactions tx ON so.id = tx.sales_order_id
      GROUP BY so.id
    `;
    const orders = await query(sql);
    res.json(orders);
  } catch (error) {
    console.error('Fetch Sales Orders Error:', error);
    res.status(500).json({ error: 'Failed to retrieve sales orders.' });
  }
};

// Get a single Sales Order with its transaction details
export const getSalesOrderById = async (req, res) => {
  const { id } = req.params;
  try {
    const so = await queryOne(`
      SELECT 
        so.id, 
        so.customer_name, 
        so.project_description, 
        so.planned_manhours, 
        so.planned_labour_cost, 
        so.start_date, 
        so.target_completion_date, 
        so.status,
        COALESCE(SUM(tx.manhours), 0) as actual_manhours,
        COALESCE(SUM(tx.labour_cost), 0) as actual_labour_cost
      FROM sales_orders so
      LEFT JOIN transactions tx ON so.id = tx.sales_order_id
      WHERE so.id = ?
      GROUP BY so.id
    `, [id]);

    if (!so) {
      return res.status(404).json({ error: 'Sales Order not found.' });
    }

    // Category breakdown
    const categoryBreakdown = await query(`
      SELECT 
        lc.id as category_id,
        lc.name as category_name,
        COALESCE(SUM(tx.manhours), 0) as actual_manhours,
        COALESCE(SUM(tx.labour_cost), 0) as actual_labour_cost
      FROM labour_categories lc
      LEFT JOIN transactions tx ON lc.id = tx.labour_category_id AND tx.sales_order_id = ?
      GROUP BY lc.id
      HAVING actual_manhours > 0
    `, [id]);

    res.json({ ...so, categoryBreakdown });
  } catch (error) {
    console.error('Fetch Sales Order Detail Error:', error);
    res.status(500).json({ error: 'Failed to retrieve sales order details.' });
  }
};

// Create a new Sales Order
export const createSalesOrder = async (req, res) => {
  const {
    id,
    customer_name,
    project_description,
    planned_manhours,
    planned_labour_cost,
    start_date,
    target_completion_date,
    status
  } = req.body;

  if (!id || !customer_name || planned_manhours === undefined || planned_labour_cost === undefined || !start_date || !target_completion_date) {
    return res.status(400).json({ error: 'Missing required sales order fields.' });
  }

  try {
    // Check duplication
    const existing = await queryOne('SELECT id FROM sales_orders WHERE id = ?', [id]);
    if (existing) {
      return res.status(409).json({ error: `Sales Order with ID '${id}' already exists.` });
    }

    const orderStatus = status || 'Not Started';

    await run(`
      INSERT INTO sales_orders (
        id, customer_name, project_description, planned_manhours, planned_labour_cost, start_date, target_completion_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, customer_name, project_description, planned_manhours, planned_labour_cost, start_date, target_completion_date, orderStatus]
    );

    await logAction(req.user.id, 'CREATE_SO', `Created Sales Order ${id} for ${customer_name}`);

    res.status(201).json({ message: 'Sales Order created successfully.', id });
  } catch (error) {
    console.error('Create Sales Order Error:', error);
    res.status(500).json({ error: 'Failed to create sales order.' });
  }
};

// Update a Sales Order
export const updateSalesOrder = async (req, res) => {
  const { id } = req.params;
  const {
    customer_name,
    project_description,
    planned_manhours,
    planned_labour_cost,
    start_date,
    target_completion_date,
    status
  } = req.body;

  try {
    const existing = await queryOne('SELECT id FROM sales_orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Sales Order not found.' });
    }

    await run(`
      UPDATE sales_orders SET 
        customer_name = COALESCE(?, customer_name),
        project_description = COALESCE(?, project_description),
        planned_manhours = COALESCE(?, planned_manhours),
        planned_labour_cost = COALESCE(?, planned_labour_cost),
        start_date = COALESCE(?, start_date),
        target_completion_date = COALESCE(?, target_completion_date),
        status = COALESCE(?, status)
      WHERE id = ?`,
      [customer_name, project_description, planned_manhours, planned_labour_cost, start_date, target_completion_date, status, id]
    );

    await logAction(req.user.id, 'UPDATE_SO', `Updated Sales Order ${id}`);

    res.json({ message: `Sales Order ${id} updated successfully.` });
  } catch (error) {
    console.error('Update Sales Order Error:', error);
    res.status(500).json({ error: 'Failed to update sales order.' });
  }
};

// Delete a Sales Order
export const deleteSalesOrder = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await queryOne('SELECT id FROM sales_orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Sales Order not found.' });
    }

    await run('DELETE FROM sales_orders WHERE id = ?', [id]);
    await logAction(req.user.id, 'DELETE_SO', `Deleted Sales Order ${id}`);

    res.json({ message: `Sales Order ${id} deleted successfully.` });
  } catch (error) {
    console.error('Delete Sales Order Error:', error);
    res.status(500).json({ error: 'Failed to delete sales order. It may have active transaction logs.' });
  }
};
