import { query, queryOne, run } from '../database/db.js';
import { logAction } from '../utils/auditLogger.js';

// Get transactions (with filtering)
export const getTransactions = async (req, res) => {
  const { sales_order_id, active, start_date, end_date } = req.query;

  try {
    let sql = `
      SELECT 
        t.*, 
        so.customer_name as sales_order_customer,
        lc.name as labour_category_name,
        lc.hourly_rate as hourly_rate,
        d.name as department_name,
        wc.name as work_center_name,
        u.name as supervisor_name
      FROM transactions t
      JOIN sales_orders so ON t.sales_order_id = so.id
      JOIN labour_categories lc ON t.labour_category_id = lc.id
      LEFT JOIN departments d ON t.department_id = d.id
      LEFT JOIN work_centers wc ON t.work_center_id = wc.id
      JOIN users u ON t.supervisor_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (sales_order_id) {
      sql += ' AND t.sales_order_id = ?';
      params.push(sales_order_id);
    }

    if (active === 'true') {
      sql += ' AND t.stop_time IS NULL';
    } else if (active === 'false') {
      sql += ' AND t.stop_time IS NOT NULL';
    }

    if (start_date) {
      sql += ' AND t.start_time >= ?';
      params.push(start_date);
    }

    if (end_date) {
      sql += ' AND t.start_time <= ?';
      params.push(end_date);
    }

    sql += ' ORDER BY t.start_time DESC';

    const transactions = await query(sql, params);
    res.json(transactions);
  } catch (error) {
    console.error('Fetch Transactions Error:', error);
    res.status(500).json({ error: 'Failed to retrieve transactions.' });
  }
};

// Start a job
export const startJob = async (req, res) => {
  const {
    sales_order_id,
    labour_category_id,
    personnel_count,
    department_id,
    work_center_id,
    activity_description,
    remarks
  } = req.body;

  if (!sales_order_id || !labour_category_id || !personnel_count) {
    return res.status(400).json({ error: 'Sales Order, Labour Category, and Personnel Count are required.' });
  }

  try {
    // Check if Sales Order is active
    const so = await queryOne('SELECT status FROM sales_orders WHERE id = ?', [sales_order_id]);
    if (!so) {
      return res.status(404).json({ error: 'Sales Order not found.' });
    }
    if (so.status === 'Completed') {
      return res.status(400).json({ error: 'Cannot start labor on a completed Sales Order.' });
    }

    // Check category
    const cat = await queryOne('SELECT id FROM labour_categories WHERE id = ?', [labour_category_id]);
    if (!cat) {
      return res.status(404).json({ error: 'Labour Category not found.' });
    }

    const txId = `TX-${Date.now()}`;
    const startTime = new Date().toISOString();
    const supervisorId = req.user.id;

    await run(`
      INSERT INTO transactions (
        id, sales_order_id, labour_category_id, personnel_count, start_time, 
        department_id, work_center_id, activity_description, remarks, supervisor_id, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [txId, sales_order_id, labour_category_id, personnel_count, startTime, department_id, work_center_id, activity_description, remarks, supervisorId]
    );

    // Update SO status to "In Progress" if it was "Not Started" or "On Hold"
    if (so.status === 'Not Started' || so.status === 'On Hold') {
      await run("UPDATE sales_orders SET status = 'In Progress' WHERE id = ?", [sales_order_id]);
    }

    await logAction(supervisorId, 'START_JOB', `Started job ${txId} for SO ${sales_order_id}`);

    res.status(201).json({
      message: 'Job started successfully.',
      transaction: {
        id: txId,
        sales_order_id,
        labour_category_id,
        personnel_count,
        start_time: startTime,
        department_id,
        work_center_id,
        activity_description,
        remarks
      }
    });
  } catch (error) {
    console.error('Start Job Error:', error);
    res.status(500).json({ error: 'Failed to start job.' });
  }
};

// Stop a job
export const stopJob = async (req, res) => {
  const { id, remarks } = req.body;

  if (!id) {
    return res.status(400).json({ error: 'Transaction ID is required.' });
  }

  try {
    const tx = await queryOne('SELECT * FROM transactions WHERE id = ?', [id]);
    if (!tx) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    if (tx.stop_time) {
      return res.status(400).json({ error: 'Job has already been stopped.' });
    }

    const stopTime = new Date().toISOString();
    
    // Calculate values
    const start = new Date(tx.start_time);
    const stop = new Date(stopTime);
    const durationHours = Math.max(0.0001, (stop - start) / (1000 * 60 * 60)); // in decimal hours
    const manhours = tx.personnel_count * durationHours;

    // Get hourly rate
    const category = await queryOne('SELECT hourly_rate FROM labour_categories WHERE id = ?', [tx.labour_category_id]);
    const rate = category ? category.hourly_rate : 0;
    const labourCost = manhours * rate;

    const finalRemarks = remarks !== undefined ? remarks : tx.remarks;

    await run(`
      UPDATE transactions SET 
        stop_time = ?,
        duration_hours = ?,
        manhours = ?,
        labour_cost = ?,
        remarks = ?,
        is_synced = 1
      WHERE id = ?`,
      [stopTime, durationHours, manhours, labourCost, finalRemarks, id]
    );

    await logAction(req.user.id, 'STOP_JOB', `Stopped job ${id}. Manhours: ${manhours.toFixed(2)}, Cost: ₹${labourCost.toFixed(2)}`);

    res.json({
      message: 'Job stopped successfully.',
      details: {
        id,
        stop_time: stopTime,
        duration_hours: durationHours,
        manhours,
        labour_cost: labourCost
      }
    });
  } catch (error) {
    console.error('Stop Job Error:', error);
    res.status(500).json({ error: 'Failed to stop job.' });
  }
};

// Sync offline transactions
export const syncTransactions = async (req, res) => {
  const { transactions } = req.body; // Expects array of transaction objects

  if (!Array.isArray(transactions)) {
    return res.status(400).json({ error: 'Invalid payload. Array of transactions expected.' });
  }

  try {
    let syncCount = 0;
    for (const tx of transactions) {
      const {
        id,
        sales_order_id,
        labour_category_id,
        personnel_count,
        start_time,
        stop_time,
        department_id,
        work_center_id,
        activity_description,
        remarks,
        supervisor_id
      } = tx;

      if (!id || !sales_order_id || !labour_category_id || !personnel_count || !start_time) {
        continue; // skip malformed records
      }

      let durationHours = null;
      let manhours = null;
      let labourCost = null;

      // Calculate if stop_time exists
      if (stop_time) {
        const start = new Date(start_time);
        const stop = new Date(stop_time);
        durationHours = Math.max(0.0001, (stop - start) / (1000 * 60 * 60));
        manhours = personnel_count * durationHours;

        const category = await queryOne('SELECT hourly_rate FROM labour_categories WHERE id = ?', [labour_category_id]);
        const rate = category ? category.hourly_rate : 0;
        labourCost = manhours * rate;
      }

      // Check if it already exists in DB
      const existing = await queryOne('SELECT id FROM transactions WHERE id = ?', [id]);

      if (existing) {
        // Update existing record
        await run(`
          UPDATE transactions SET 
            sales_order_id = ?,
            labour_category_id = ?,
            personnel_count = ?,
            start_time = ?,
            stop_time = ?,
            duration_hours = ?,
            manhours = ?,
            labour_cost = ?,
            department_id = ?,
            work_center_id = ?,
            activity_description = ?,
            remarks = ?,
            supervisor_id = ?,
            is_synced = 1
          WHERE id = ?`,
          [sales_order_id, labour_category_id, personnel_count, start_time, stop_time, durationHours, manhours, labourCost, department_id, work_center_id, activity_description, remarks, supervisor_id || req.user.id, id]
        );
      } else {
        // Insert new record
        await run(`
          INSERT INTO transactions (
            id, sales_order_id, labour_category_id, personnel_count, start_time, stop_time,
            duration_hours, manhours, labour_cost, department_id, work_center_id, 
            activity_description, remarks, supervisor_id, is_synced
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [id, sales_order_id, labour_category_id, personnel_count, start_time, stop_time, durationHours, manhours, labourCost, department_id, work_center_id, activity_description, remarks, supervisor_id || req.user.id]
        );
      }

      // Auto update Sales Order status to In Progress
      await run("UPDATE sales_orders SET status = 'In Progress' WHERE id = ? AND status = 'Not Started'", [sales_order_id]);

      syncCount++;
    }

    await logAction(req.user.id, 'SYNC_OFFLINE_JOBS', `Synced ${syncCount} transactions from mobile/offline queue`);

    res.json({ message: 'Synchronization completed.', synced_count: syncCount });
  } catch (error) {
    console.error('Sync Error:', error);
    res.status(500).json({ error: 'Failed to synchronize transactions.' });
  }
};
