import React from 'react';
import { useAppContext } from '../context/AppContext.jsx';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { 
  Clock, 
  DollarSign, 
  FolderGit2, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  AlertTriangle 
} from 'lucide-react';

export default function ManagementDashboard() {
  const { salesOrders, transactions, categories, departments } = useAppContext();

  // Dynamic aggregates computed on the fly
  const activeOrdersCount = salesOrders.filter(so => so.status !== 'Completed').length;
  const completedOrdersCount = salesOrders.filter(so => so.status === 'Completed').length;

  const totalPlannedHours = salesOrders.reduce((sum, so) => sum + (so.planned_manhours || 0), 0);
  const totalPlannedCost = salesOrders.reduce((sum, so) => sum + (so.planned_labour_cost || 0), 0);

  // Filter completed transactions (with stop_time)
  const completedTxs = transactions.filter(tx => tx.stop_time);

  const totalActualHours = completedTxs.reduce((sum, tx) => sum + (tx.manhours || 0), 0);
  const totalActualCost = completedTxs.reduce((sum, tx) => sum + (tx.labour_cost || 0), 0);

  const overallCostVariance = totalPlannedCost - totalActualCost;
  const overallEfficiency = totalActualHours > 0 
    ? ((totalPlannedHours / totalActualHours) * 100).toFixed(1) 
    : '100.0';

  // Compute Cost by Department
  const deptCostMap = {};
  completedTxs.forEach(tx => {
    const deptId = tx.department_id || 'Unassigned';
    const deptName = tx.department_name || departments.find(d => d.id === deptId)?.name || 'General';
    deptCostMap[deptName] = (deptCostMap[deptName] || 0) + (tx.labour_cost || 0);
  });
  const deptCostData = Object.keys(deptCostMap).map(key => ({
    name: key,
    value: Math.round(deptCostMap[key])
  }));

  // Compute Cost by Category
  const catCostMap = {};
  completedTxs.forEach(tx => {
    const catId = tx.labour_category_id;
    const catName = tx.labour_category_name || categories.find(c => c.id === catId)?.name || catId;
    if (!catCostMap[catName]) {
      catCostMap[catName] = { name: catName, manhours: 0, cost: 0 };
    }
    catCostMap[catName].manhours += tx.manhours || 0;
    catCostMap[catName].cost += tx.labour_cost || 0;
  });
  const categoryData = Object.values(catCostMap).map(item => ({
    ...item,
    manhours: parseFloat(item.manhours.toFixed(1)),
    cost: Math.round(item.cost)
  }));

  // Planned vs Actual comparison by Sales Order
  const soComparisonData = salesOrders.map(so => {
    const soTxs = completedTxs.filter(t => t.sales_order_id === so.id);
    const actualHours = soTxs.reduce((sum, t) => sum + (t.manhours || 0), 0);
    const actualCost = soTxs.reduce((sum, t) => sum + (t.labour_cost || 0), 0);

    return {
      id: so.id,
      name: so.id,
      customer: so.customer_name,
      'Planned Cost': so.planned_labour_cost,
      'Actual Cost': Math.round(actualCost),
      'Planned Hours': so.planned_manhours,
      'Actual Hours': parseFloat(actualHours.toFixed(1))
    };
  });

  // Daily labour deployment (last 7 days)
  const dailyDeploymentMap = {};
  completedTxs.forEach(tx => {
    if (!tx.start_time) return;
    const dateStr = tx.start_time.split('T')[0];
    dailyDeploymentMap[dateStr] = (dailyDeploymentMap[dateStr] || 0) + (tx.manhours || 0);
  });
  const dailyDeploymentData = Object.keys(dailyDeploymentMap)
    .sort()
    .slice(-7)
    .map(key => ({
      date: key,
      'Manhours Consumed': parseFloat(dailyDeploymentMap[key].toFixed(1))
    }));

  // HSL Colors converted for Recharts Cells
  const COLORS = ['#0ea5e9', '#10b981', '#f97316', '#a855f7', '#ef4444', '#64748b'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'hsl(var(--bg-surface))',
          border: '1px solid hsl(var(--border-color))',
          padding: '10px 14px',
          borderRadius: '6px',
          fontSize: '0.85rem'
        }}>
          <p style={{ fontWeight: 600, marginBottom: '6px', color: 'white' }}>{label}</p>
          {payload.map((p, idx) => (
            <p key={idx} style={{ color: p.color }}>
              {p.name}: {p.value.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      
      {/* 4 KPIs Row */}
      <section className="kpi-grid">
        {/* Active Orders */}
        <div className="kpi-card primary">
          <div className="kpi-data">
            <h3>Active Orders</h3>
            <div className="kpi-value">{activeOrdersCount}</div>
            <div className="kpi-sub">
              {completedOrdersCount} orders archived completed
            </div>
          </div>
          <div className="kpi-icon">
            <FolderGit2 size={24} />
          </div>
        </div>

        {/* Labour Cost Summary */}
        <div className={`kpi-card ${overallCostVariance >= 0 ? 'success' : 'danger'}`}>
          <div className="kpi-data">
            <h3>Cost Variance</h3>
            <div className="kpi-value" style={{ display: 'flex', alignItems: 'center' }}>
              ₹{Math.abs(overallCostVariance).toLocaleString()}
            </div>
            <div className="kpi-sub" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {overallCostVariance >= 0 ? (
                <>
                  <TrendingDown size={14} style={{ color: 'hsl(var(--success))' }} />
                  <span style={{ color: 'hsl(var(--success))' }}>Favorable Variance (Under budget)</span>
                </>
              ) : (
                <>
                  <TrendingUp size={14} style={{ color: 'hsl(var(--danger))' }} />
                  <span style={{ color: 'hsl(var(--danger))' }}>Over Budget Overrun</span>
                </>
              )}
            </div>
          </div>
          <div className="kpi-icon">
            <DollarSign size={24} />
          </div>
        </div>

        {/* Total Manhours Worked */}
        <div className="kpi-card warning">
          <div className="kpi-data">
            <h3>Labour Utilization</h3>
            <div className="kpi-value">{totalActualHours.toLocaleString(undefined, {maximumFractionDigits: 1})} hrs</div>
            <div className="kpi-sub">
              Planned limit: {totalPlannedHours.toLocaleString()} manhours
            </div>
          </div>
          <div className="kpi-icon">
            <Clock size={24} />
          </div>
        </div>

        {/* System Efficiency */}
        <div className="kpi-card info">
          <div className="kpi-data">
            <h3>Labour Efficiency</h3>
            <div className="kpi-value">{overallEfficiency}%</div>
            <div className="kpi-sub">
              Overall Productivity Index
            </div>
          </div>
          <div className="kpi-icon">
            <Activity size={24} />
          </div>
        </div>
      </section>

      {/* Warning if there's any order overrun */}
      {salesOrders.some(so => {
        const soTxs = completedTxs.filter(t => t.sales_order_id === so.id);
        const actCost = soTxs.reduce((sum, t) => sum + (t.labour_cost || 0), 0);
        return actCost > so.planned_labour_cost;
      }) && (
        <div style={{
          background: 'hsla(var(--warning), 0.1)',
          border: '1px solid hsla(var(--warning), 0.2)',
          borderRadius: 'var(--radius-sm)',
          padding: '12px 18px',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '0.85rem',
          color: 'hsl(var(--warning))'
        }}>
          <AlertTriangle size={18} />
          <span><strong>Cost Overrun Warning:</strong> Some active Sales Orders have exceeded their configured planned labor cost limits. Review the Sales Order breakdown below.</span>
        </div>
      )}

      {/* Grid containing charts */}
      <section className="dashboard-grid">
        {/* Planned vs Actual Cost Chart */}
        <div className="chart-card col-8">
          <div className="card-header">
            <h3 className="card-title">Actual vs. Planned Cost by Sales Order</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Values in INR (₹)</span>
          </div>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={soComparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2e3d" />
                <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                <YAxis stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '0.85rem', paddingTop: '10px' }} />
                <Bar dataKey="Planned Cost" fill="#334155" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual Cost" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cost by Department Pie Chart */}
        <div className="chart-card col-4">
          <div className="card-header">
            <h3 className="card-title">Cost by Department</h3>
          </div>
          <div style={{ width: '100%', height: 300, display: 'flex', flexDirection: 'column', justifyItems: 'center', alignItems: 'center' }}>
            {deptCostData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={deptCostData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {deptCostData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: '240px', padding: 0 }}>
                <Activity size={32} />
                <p style={{fontSize: '0.8rem'}}>No logged costs to display</p>
              </div>
            )}
            
            {/* Legend indicators */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 15px', justifyContent: 'center', fontSize: '0.75rem', marginTop: '-10px' }}>
              {deptCostData.map((entry, index) => (
                <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span style={{ color: 'hsl(var(--text-secondary))' }}>{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Manhour Utilization Trends */}
        <div className="chart-card col-6">
          <div className="card-header">
            <h3 className="card-title">Daily Labour Deployment Trends (Hours)</h3>
          </div>
          <div style={{ width: '100%', height: 280 }}>
            {dailyDeploymentData.length > 0 ? (
              <ResponsiveContainer>
                <LineChart data={dailyDeploymentData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2e3d" />
                  <XAxis dataKey="date" stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                  <YAxis stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '0.85rem' }} />
                  <Line 
                    type="monotone" 
                    dataKey="Manhours Consumed" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    activeDot={{ r: 8 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: '100%' }}>
                <Activity size={32} />
                <p style={{fontSize: '0.8rem'}}>No recent transactions found</p>
              </div>
            )}
          </div>
        </div>

        {/* Labour Category Hours Breakdown */}
        <div className="chart-card col-6">
          <div className="card-header">
            <h3 className="card-title">Manhours consumed by Labour Category</h3>
          </div>
          <div style={{ width: '100%', height: 280 }}>
            {categoryData.length > 0 ? (
              <ResponsiveContainer>
                <BarChart data={categoryData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2e3d" />
                  <XAxis type="number" stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" style={{ fontSize: '0.8rem' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '0.85rem' }} />
                  <Bar dataKey="manhours" name="Hours consumed" fill="#a855f7" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: '100%' }}>
                <Activity size={32} />
                <p style={{fontSize: '0.8rem'}}>No category records found</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Summary Table for Sales Orders */}
      <section className="chart-card col-12">
        <div className="card-header">
          <h3 className="card-title">Sales Order Cost Summary Overview</h3>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>SO ID</th>
                <th>Customer Name</th>
                <th>Planned Cost</th>
                <th>Actual Cost</th>
                <th>Planned Hours</th>
                <th>Actual Hours</th>
                <th>Efficiency %</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {soComparisonData.map(so => {
                const actualCostVal = so['Actual Cost'];
                const plannedCostVal = so['Planned Cost'];
                const plannedHrsVal = so['Planned Hours'];
                const actualHrsVal = so['Actual Hours'];

                // Calculate efficiency
                let eff = 100;
                if (actualHrsVal > 0) {
                  eff = ((plannedHrsVal / actualHrsVal) * 100).toFixed(1);
                } else if (plannedHrsVal > 0) {
                  eff = 0;
                }

                // Check status color
                const originalSo = salesOrders.find(s => s.id === so.id);
                let badgeClass = 'badge-info';
                if (originalSo?.status === 'Completed') badgeClass = 'badge-success';
                else if (originalSo?.status === 'On Hold') badgeClass = 'badge-warning';

                return (
                  <tr key={so.id}>
                    <td style={{ fontWeight: 600 }}>{so.id}</td>
                    <td>{so.customer}</td>
                    <td>₹{plannedCostVal.toLocaleString()}</td>
                    <td style={{ 
                      color: actualCostVal > plannedCostVal ? 'hsl(var(--danger))' : 'hsl(var(--text-primary))',
                      fontWeight: actualCostVal > plannedCostVal ? 600 : 400
                    }}>
                      ₹{actualCostVal.toLocaleString()}
                    </td>
                    <td>{plannedHrsVal} hrs</td>
                    <td>{actualHrsVal} hrs</td>
                    <td style={{ 
                      color: eff >= 100 ? 'hsl(var(--success))' : (eff < 75 && eff > 0 ? 'hsl(var(--danger))' : 'inherit'),
                      fontWeight: eff !== 100 ? 600 : 400
                    }}>
                      {eff}%
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`}>
                        {originalSo?.status || 'Not Started'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
