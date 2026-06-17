import { query, queryOne } from '../database/db.js';

// Get Management Dashboard KPIs and Chart Data
export const getDashboardSummary = async (req, res) => {
  try {
    // 1. Sales Order Stats
    const soStats = await queryOne(`
      SELECT 
        COUNT(CASE WHEN status != 'Completed' THEN 1 END) as open_orders,
        COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed_orders,
        SUM(planned_manhours) as total_planned_manhours,
        SUM(planned_labour_cost) as total_planned_cost
      FROM sales_orders
    `);

    // 2. Transaction aggregates (Actuals)
    const txStats = await queryOne(`
      SELECT 
        COALESCE(SUM(manhours), 0) as total_actual_manhours,
        COALESCE(SUM(labour_cost), 0) as total_actual_cost
      FROM transactions
      WHERE stop_time IS NOT NULL
    `);

    // 3. Department cost aggregates
    const deptCosts = await query(`
      SELECT 
        COALESCE(d.name, 'Unassigned') as name,
        COALESCE(SUM(t.labour_cost), 0) as value
      FROM transactions t
      LEFT JOIN departments d ON t.department_id = d.id
      WHERE t.stop_time IS NOT NULL
      GROUP BY t.department_id
    `);

    // 4. Labor category breakdown
    const categoryCosts = await query(`
      SELECT 
        lc.name as name,
        COALESCE(SUM(t.manhours), 0) as manhours,
        COALESCE(SUM(t.labour_cost), 0) as cost
      FROM transactions t
      JOIN labour_categories lc ON t.labour_category_id = lc.id
      WHERE t.stop_time IS NOT NULL
      GROUP BY lc.id
    `);

    // 5. Sales Order wise Planned vs Actual (for charts)
    const soComparison = await query(`
      SELECT 
        so.id,
        so.customer_name,
        so.planned_manhours,
        so.planned_labour_cost,
        COALESCE(SUM(t.manhours), 0) as actual_manhours,
        COALESCE(SUM(t.labour_cost), 0) as actual_labour_cost
      FROM sales_orders so
      LEFT JOIN transactions t ON so.id = t.sales_order_id AND t.stop_time IS NOT NULL
      GROUP BY so.id
    `);

    // Calculate productivity metrics for each SO
    const soComparisonProcessed = soComparison.map(so => {
      const plannedCost = so.planned_labour_cost;
      const actualCost = so.actual_labour_cost;
      const plannedHours = so.planned_manhours;
      const actualHours = so.actual_manhours;

      // Variance = Planned - Actual (Positive is good/favorable, Negative is bad/overrun)
      const costVariance = plannedCost - actualCost;
      const scheduleVariance = plannedHours - actualHours;

      // Efficiency % = (Planned Hours / Actual Hours) * 100
      let labourEfficiency = 100;
      if (actualHours > 0) {
        labourEfficiency = (plannedHours / actualHours) * 100;
      } else if (plannedHours > 0) {
        labourEfficiency = 0; // planned but not worked yet
      }

      // Productivity Index = Planned Cost / Actual Cost
      let productivityIndex = 1.0;
      if (actualCost > 0) {
        productivityIndex = plannedCost / actualCost;
      }

      return {
        ...so,
        costVariance,
        scheduleVariance,
        labourEfficiency: parseFloat(labourEfficiency.toFixed(2)),
        productivityIndex: parseFloat(productivityIndex.toFixed(2))
      };
    });

    // 6. Monthly trends of labor costs
    // SQLite: strftime('%Y-%m', start_time)
    const monthlyTrends = await query(`
      SELECT 
        strftime('%Y-%m', start_time) as month,
        SUM(labour_cost) as cost,
        SUM(manhours) as manhours
      FROM transactions
      WHERE stop_time IS NOT NULL
      GROUP BY month
      ORDER BY month ASC
    `);

    // 7. Daily/Weekly utilization (Daily aggregates for the last 7 days)
    const dailyUtilization = await query(`
      SELECT 
        strftime('%Y-%m-%d', start_time) as date,
        SUM(manhours) as manhours,
        SUM(labour_cost) as cost
      FROM transactions
      WHERE stop_time IS NOT NULL AND start_time >= date('now', '-7 days')
      GROUP BY date
      ORDER BY date ASC
    `);

    res.json({
      kpis: {
        open_sales_orders: soStats.open_orders || 0,
        completed_sales_orders: soStats.completed_orders || 0,
        planned_manhours: soStats.total_planned_manhours || 0,
        actual_manhours: txStats.total_actual_manhours || 0,
        planned_labour_cost: soStats.total_planned_cost || 0,
        actual_labour_cost: txStats.total_actual_cost || 0,
        overall_cost_variance: (soStats.total_planned_cost || 0) - (txStats.total_actual_cost || 0),
        overall_efficiency: txStats.total_actual_manhours > 0 
          ? parseFloat(((soStats.total_planned_manhours / txStats.total_actual_manhours) * 100).toFixed(2)) 
          : 100
      },
      charts: {
        deptCosts,
        categoryCosts,
        soComparison: soComparisonProcessed,
        monthlyTrends,
        dailyUtilization
      }
    });
  } catch (error) {
    console.error('Fetch Dashboard Summary Error:', error);
    res.status(500).json({ error: 'Failed to compile dashboard reports.' });
  }
};

// Export to Excel (Generates CSV)
export const exportExcel = async (req, res) => {
  const { type, sales_order_id } = req.query;

  try {
    let csvContent = '';
    let filename = 'report.csv';

    if (type === 'so-wise') {
      filename = `SO_Wise_Labour_Report_${Date.now()}.csv`;
      const rows = await query(`
        SELECT 
          t.id as Transaction_ID,
          t.sales_order_id as Sales_Order_ID,
          so.customer_name as Customer,
          lc.name as Labour_Category,
          t.personnel_count as Personnel_Count,
          t.start_time as Start_Time,
          t.stop_time as Stop_Time,
          t.duration_hours as Duration_Hours,
          t.manhours as Manhours,
          t.labour_cost as Labour_Cost,
          d.name as Department,
          wc.name as Work_Center,
          t.remarks as Remarks
        FROM transactions t
        JOIN sales_orders so ON t.sales_order_id = so.id
        JOIN labour_categories lc ON t.labour_category_id = lc.id
        LEFT JOIN departments d ON t.department_id = d.id
        LEFT JOIN work_centers wc ON t.work_center_id = wc.id
        WHERE t.stop_time IS NOT NULL
        ${sales_order_id ? 'AND t.sales_order_id = ?' : ''}
        ORDER BY t.sales_order_id, t.start_time DESC
      `, sales_order_id ? [sales_order_id] : []);

      // Build CSV Headers
      csvContent += 'Transaction ID,Sales Order,Customer,Labour Category,Personnel Count,Start Time,Stop Time,Duration (Hrs),Manhours,Labour Cost (INR),Department,Work Center,Remarks\n';
      rows.forEach(r => {
        csvContent += `"${r.Transaction_ID}","${r.Sales_Order_ID}","${r.Customer}","${r.Labour_Category}",${r.Personnel_Count},"${r.Start_Time}","${r.Stop_Time}",${r.Duration_Hours.toFixed(2)},${r.Manhours.toFixed(2)},${r.Labour_Cost.toFixed(2)},"${r.Department || ''}","${r.Work_Center || ''}","${r.Remarks || ''}"\n`;
      });

    } else if (type === 'daily') {
      filename = `Daily_Labour_Deployment_${Date.now()}.csv`;
      const rows = await query(`
        SELECT 
          strftime('%Y-%m-%d', t.start_time) as Date,
          lc.name as Labour_Category,
          SUM(t.personnel_count) as Total_Personnel,
          SUM(t.manhours) as Total_Manhours,
          SUM(t.labour_cost) as Total_Cost
        FROM transactions t
        JOIN labour_categories lc ON t.labour_category_id = lc.id
        WHERE t.stop_time IS NOT NULL
        GROUP BY Date, lc.id
        ORDER BY Date DESC, lc.name ASC
      `);

      csvContent += 'Date,Labour Category,Total Personnel Deployed,Total Manhours,Total Cost (INR)\n';
      rows.forEach(r => {
        csvContent += `"${r.Date}","${r.Labour_Category}",${r.Total_Personnel},${r.Total_Manhours.toFixed(2)},${r.Total_Cost.toFixed(2)}\n`;
      });

    } else if (type === 'weekly') {
      filename = `Weekly_Utilization_${Date.now()}.csv`;
      // We will group by ISO week using SQLite strftime
      const rows = await query(`
        SELECT 
          strftime('%Y-%W', t.start_time) as Week,
          SUM(t.manhours) as Total_Manhours,
          SUM(t.labour_cost) as Total_Cost,
          COUNT(DISTINCT t.sales_order_id) as Active_Orders
        FROM transactions t
        WHERE t.stop_time IS NOT NULL
        GROUP BY Week
        ORDER BY Week DESC
      `);

      csvContent += 'Week (Year-WeekNumber),Total Manhours,Total Labour Cost (INR),Active Sales Orders\n';
      rows.forEach(r => {
        csvContent += `"${r.Week}",${r.Total_Manhours.toFixed(2)},${r.Total_Cost.toFixed(2)},${r.Active_Orders}\n`;
      });

    } else { // monthly or default general cost report
      filename = `Monthly_Summary_Report_${Date.now()}.csv`;
      const rows = await query(`
        SELECT 
          strftime('%Y-%m', t.start_time) as Month,
          d.name as Department,
          so.id as Sales_Order_ID,
          so.customer_name as Customer,
          SUM(t.manhours) as Total_Manhours,
          SUM(t.labour_cost) as Total_Cost
        FROM transactions t
        JOIN sales_orders so ON t.sales_order_id = so.id
        LEFT JOIN departments d ON t.department_id = d.id
        WHERE t.stop_time IS NOT NULL
        GROUP BY Month, t.department_id, t.sales_order_id
        ORDER BY Month DESC, Department ASC
      `);

      csvContent += 'Month,Department,Sales Order,Customer,Total Manhours,Total Cost (INR)\n';
      rows.forEach(r => {
        csvContent += `"${r.Month}","${r.Department || 'Unassigned'}","${r.Sales_Order_ID}","${r.Customer}",${r.Total_Manhours.toFixed(2)},${r.Total_Cost.toFixed(2)}\n`;
      });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csvContent);
  } catch (error) {
    console.error('CSV Export Error:', error);
    res.status(500).json({ error: 'Failed to generate export file.' });
  }
};
