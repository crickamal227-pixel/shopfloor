import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext.jsx';
import { FileText, Download, Printer, Filter, Calendar } from 'lucide-react';

export default function ReportsExplorer() {
  const { 
    transactions, 
    salesOrders, 
    categories, 
    departments,
    isApiConnected,
    token
  } = useAppContext();

  const [reportType, setReportType] = useState('so-wise');
  const [selectedSo, setSelectedSo] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filter transaction array locally for dynamic dashboard preview
  const getFilteredTransactions = () => {
    return transactions.filter(tx => {
      // Must be stopped
      if (!tx.stop_time) return false;

      // Filter by SO
      if (selectedSo && tx.sales_order_id !== selectedSo) return false;

      // Filter by start date
      if (startDate && tx.start_time.split('T')[0] < startDate) return false;

      // Filter by end date
      if (endDate && tx.start_time.split('T')[0] > endDate) return false;

      return true;
    });
  };

  const filteredTxs = getFilteredTransactions();

  // Compile data matrices based on Report Type
  const compileSoWiseData = () => {
    return filteredTxs.map(tx => ({
      id: tx.id,
      so: tx.sales_order_id,
      customer: tx.sales_order_customer || salesOrders.find(s => s.id === tx.sales_order_id)?.customer_name || 'N/A',
      category: tx.labour_category_name || categories.find(c => c.id === tx.labour_category_id)?.name || tx.labour_category_id,
      personnel: tx.personnel_count,
      start: new Date(tx.start_time).toLocaleString(),
      stop: new Date(tx.stop_time).toLocaleString(),
      duration: tx.duration_hours ? tx.duration_hours.toFixed(2) : '0',
      manhours: tx.manhours ? tx.manhours.toFixed(2) : '0',
      cost: tx.labour_cost ? Math.round(tx.labour_cost) : 0
    }));
  };

  const compileDailyData = () => {
    const dailyMap = {};
    filteredTxs.forEach(tx => {
      const date = tx.start_time.split('T')[0];
      const cat = tx.labour_category_name || categories.find(c => c.id === tx.labour_category_id)?.name || tx.labour_category_id;
      const key = `${date}_${cat}`;

      if (!dailyMap[key]) {
        dailyMap[key] = { date, category: cat, personnel: 0, manhours: 0, cost: 0 };
      }
      dailyMap[key].personnel += tx.personnel_count;
      dailyMap[key].manhours += tx.manhours || 0;
      dailyMap[key].cost += tx.labour_cost || 0;
    });

    return Object.values(dailyMap).sort((a, b) => b.date.localeCompare(a.date));
  };

  const compileWeeklyData = () => {
    const weeklyMap = {};
    filteredTxs.forEach(tx => {
      // Get Week Number (Approximate calculation)
      const date = new Date(tx.start_time);
      const oneJan = new Date(date.getFullYear(), 0, 1);
      const numberOfDays = Math.floor((date - oneJan) / (24 * 60 * 60 * 1000));
      const weekNumber = Math.ceil((date.getDay() + 1 + numberOfDays) / 7);
      const weekKey = `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;

      if (!weeklyMap[weekKey]) {
        weeklyMap[weekKey] = { week: weekKey, manhours: 0, cost: 0, orderIds: new Set() };
      }
      weeklyMap[weekKey].manhours += tx.manhours || 0;
      weeklyMap[weekKey].cost += tx.labour_cost || 0;
      weeklyMap[weekKey].orderIds.add(tx.sales_order_id);
    });

    return Object.keys(weeklyMap).map(key => ({
      week: key,
      manhours: weeklyMap[key].manhours.toFixed(2),
      cost: Math.round(weeklyMap[key].cost),
      activeOrders: weeklyMap[key].orderIds.size
    })).sort((a, b) => b.week.localeCompare(a.week));
  };

  const compileMonthlyData = () => {
    const monthlyMap = {};
    filteredTxs.forEach(tx => {
      const month = tx.start_time.substring(0, 7); // YYYY-MM
      const dept = tx.department_name || departments.find(d => d.id === tx.department_id)?.name || 'Unassigned';
      const so = tx.sales_order_id;
      const customer = tx.sales_order_customer || salesOrders.find(s => s.id === tx.sales_order_id)?.customer_name || 'N/A';
      const key = `${month}_${dept}_${so}`;

      if (!monthlyMap[key]) {
        monthlyMap[key] = { month, department: dept, so, customer, manhours: 0, cost: 0 };
      }
      monthlyMap[key].manhours += tx.manhours || 0;
      monthlyMap[key].cost += tx.labour_cost || 0;
    });

    return Object.values(monthlyMap).sort((a, b) => b.month.localeCompare(a.month));
  };

  // Trigger Excel (CSV) Download
  const handleExportExcel = () => {
    if (isApiConnected) {
      // Server export
      let url = `http://localhost:5000/api/reports/export/excel?type=${reportType}`;
      if (selectedSo) url += `&sales_order_id=${selectedSo}`;
      
      const link = document.createElement('a');
      link.href = url;
      link.setRequestHeader = { 'Authorization': `Bearer ${token}` };
      link.setAttribute('download', `${reportType}_report.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Local client-side generation
      let csvContent = 'data:text/csv;charset=utf-8,';
      let rows = [];

      if (reportType === 'so-wise') {
        csvContent += 'Transaction ID,Sales Order,Customer,Labour Category,Personnel Count,Start Time,Stop Time,Duration (Hrs),Manhours,Labour Cost (INR)\n';
        rows = compileSoWiseData().map(r => `"${r.id}","${r.so}","${r.customer}","${r.category}",${r.personnel},"${r.start}","${r.stop}",${r.duration},${r.manhours},${r.cost}`);
      } else if (reportType === 'daily') {
        csvContent += 'Date,Labour Category,Personnel,Manhours,Cost (INR)\n';
        rows = compileDailyData().map(r => `"${r.date}","${r.category}",${r.personnel},${r.manhours.toFixed(2)},${Math.round(r.cost)}`);
      } else if (reportType === 'weekly') {
        csvContent += 'Week,Total Manhours,Total Cost (INR),Active Sales Orders\n';
        rows = compileWeeklyData().map(r => `"${r.week}",${r.manhours},${r.cost},${r.activeOrders}`);
      } else {
        csvContent += 'Month,Department,Sales Order,Customer,Total Manhours,Total Cost (INR)\n';
        rows = compileMonthlyData().map(r => `"${r.month}","${r.department}","${r.so}","${r.customer}",${r.manhours.toFixed(2)},${Math.round(r.cost)}`);
      }

      csvContent += rows.join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `ShopFloor_${reportType}_Report_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Printable PDF view handler
  const handlePrintPDF = () => {
    window.print();
  };

  // Get active report data for preview grid
  const getReportPreviewData = () => {
    switch (reportType) {
      case 'so-wise': return compileSoWiseData();
      case 'daily': return compileDailyData();
      case 'weekly': return compileWeeklyData();
      case 'monthly': return compileMonthlyData();
      default: return [];
    }
  };

  const previewData = getReportPreviewData();

  return (
    <div style={{ animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }} className="reports-section">
      
      {/* Search Filter Header panel */}
      <section className="chart-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.5rem',
          alignItems: 'flex-end'
        }}>
          
          <div className="form-group" style={{ flexGrow: 1, minWidth: '200px', marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={14} /> Report Template
            </label>
            <select 
              className="form-control"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="so-wise">Sales Order Wise Labour Report</option>
              <option value="daily">Daily Labour Deployment Report</option>
              <option value="weekly">Weekly Utilization Summary</option>
              <option value="monthly">Monthly Consolidations Report</option>
            </select>
          </div>

          <div className="form-group" style={{ minWidth: '150px', marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={14} /> Filter Sales Order
            </label>
            <select
              className="form-control"
              value={selectedSo}
              onChange={(e) => setSelectedSo(e.target.value)}
            >
              <option value="">All Sales Orders</option>
              {salesOrders.map(so => (
                <option key={so.id} value={so.id}>{so.id}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ minWidth: '130px', marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} /> Start Date
            </label>
            <input 
              type="date" 
              className="form-control" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ minWidth: '130px', marginBottom: 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} /> End Date
            </label>
            <input 
              type="date" 
              className="form-control" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
            <button className="btn-secondary" onClick={handlePrintPDF} style={{ gap: '6px' }}>
              <Printer size={16} /> Print PDF
            </button>
            <button className="btn-primary" onClick={handleExportExcel} style={{ gap: '6px' }}>
              <Download size={16} /> Export Excel
            </button>
          </div>

        </div>
      </section>

      {/* Printable Report Preview */}
      <section className="chart-card printable-area">
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          borderBottom: '2px solid hsl(var(--border-color))',
          paddingBottom: '10px'
        }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', color: 'white' }}>
              {reportType === 'so-wise' && 'Sales Order Wise Labour Allocation Detail'}
              {reportType === 'daily' && 'Daily Deployment & Personnel Load Summary'}
              {reportType === 'weekly' && 'Weekly Labour Cost & Utilization Summary'}
              {reportType === 'monthly' && 'Monthly Consolidations Summary (by Dept / SO)'}
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginTop: '2px' }}>
              Parameters: {selectedSo || 'All Orders'} | Range: {startDate || 'Beginning'} to {endDate || 'Today'}
            </p>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
            Generated At: {new Date().toLocaleDateString()}
          </span>
        </div>

        {previewData.length > 0 ? (
          <div className="table-container">
            <table className="data-table">
              {reportType === 'so-wise' && (
                <>
                  <thead>
                    <tr>
                      <th>SO ID</th>
                      <th>Customer</th>
                      <th>Labour Category</th>
                      <th>Personnel</th>
                      <th>Duration</th>
                      <th>Total Manhours</th>
                      <th>Labour Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{row.so}</td>
                        <td>{row.customer}</td>
                        <td>{row.category}</td>
                        <td>{row.personnel} workers</td>
                        <td>{row.duration} hrs</td>
                        <td style={{ fontWeight: 600 }}>{row.manhours} man-hrs</td>
                        <td style={{ fontWeight: 600 }}>₹{row.cost.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {reportType === 'daily' && (
                <>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Labour Category</th>
                      <th>Total Personnel Deployed</th>
                      <th>Summed Manhours</th>
                      <th>Total Cost Incurred</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{row.date}</td>
                        <td>{row.category}</td>
                        <td>{row.personnel} workers</td>
                        <td>{row.manhours.toFixed(2)} hrs</td>
                        <td style={{ fontWeight: 600 }}>₹{Math.round(row.cost).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {reportType === 'weekly' && (
                <>
                  <thead>
                    <tr>
                      <th>Week ID</th>
                      <th>Active Orders</th>
                      <th>Total Consumed Hours</th>
                      <th>Total Cost Incurred</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{row.week}</td>
                        <td>{row.activeOrders} Sales Orders</td>
                        <td>{row.manhours} man-hrs</td>
                        <td style={{ fontWeight: 600 }}>₹{row.cost.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {reportType === 'monthly' && (
                <>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Department</th>
                      <th>Sales Order ID</th>
                      <th>Customer Name</th>
                      <th>Summed Manhours</th>
                      <th>Total Cost Incurred</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{row.month}</td>
                        <td>{row.department}</td>
                        <td>{row.so}</td>
                        <td>{row.customer}</td>
                        <td>{row.manhours.toFixed(2)} hrs</td>
                        <td style={{ fontWeight: 600 }}>₹{Math.round(row.cost).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <FileText size={48} />
            <h4 style={{ color: 'white', marginTop: '1rem' }}>No Data Available</h4>
            <p style={{ fontSize: '0.8rem', marginTop: '4px' }}>
              Adjust filters or verify if there are logged transaction logs matching the selected dates.
            </p>
          </div>
        )}
      </section>

      {/* Hidden printable css overrides for window.print() formatting */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
            background: white !important;
            color: black !important;
          }
          .printable-area, .printable-area * {
            visibility: visible;
          }
          .printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: none !important;
            padding: 0 !important;
          }
          .data-table th, .data-table td {
            border-bottom: 1px solid #ddd !important;
            color: black !important;
          }
        }
      `}</style>
    </div>
  );
}
