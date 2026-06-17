import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext.jsx';
import { Plus, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';

export default function AdminMasters() {
  const {
    salesOrders,
    categories,
    employees,
    departments,
    workCenters,
    saveSalesOrder,
    deleteSalesOrder,
    saveLabourCategory,
    deleteLabourCategory,
    saveEmployee,
    deleteEmployee,
    saveDepartment,
    saveWorkCenter
  } = useAppContext();

  const [activeTab, setActiveTab] = useState('sales-orders');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
  const [editId, setEditId] = useState(null);

  // Form states
  const [soForm, setSoForm] = useState({ id: '', customer_name: '', project_description: '', planned_manhours: '', planned_labour_cost: '', start_date: '', target_completion_date: '', status: 'Not Started' });
  const [catForm, setCatForm] = useState({ id: '', name: '', hourly_rate: '' });
  const [empForm, setEmpForm] = useState({ id: '', name: '', department_id: '', labour_category_id: '', skill_level: 'Intermediate', status: 'Active' });
  const [deptForm, setDeptForm] = useState({ id: '', name: '' });
  const [wcForm, setWcForm] = useState({ id: '', name: '', department_id: '' });

  const [error, setError] = useState('');

  // Tab configurations
  const tabs = [
    { id: 'sales-orders', label: 'Sales Orders' },
    { id: 'categories', label: 'Labour Categories' },
    { id: 'employees', label: 'Employee Master' },
    { id: 'depts-wcs', label: 'Departments & Work Centers' }
  ];

  // Open modal for creation
  const handleAddClick = () => {
    setModalMode('add');
    setEditId(null);
    setError('');
    
    // Reset forms
    setSoForm({ id: '', customer_name: '', project_description: '', planned_manhours: '', planned_labour_cost: '', start_date: '', target_completion_date: '', status: 'Not Started' });
    setCatForm({ id: '', name: '', hourly_rate: '' });
    setEmpForm({ id: '', name: '', department_id: departments[0]?.id || '', labour_category_id: categories[0]?.id || '', skill_level: 'Intermediate', status: 'Active' });
    setDeptForm({ id: '', name: '' });
    setWcForm({ id: '', name: '', department_id: departments[0]?.id || '' });

    setShowModal(true);
  };

  // Open modal for editing
  const handleEditClick = (item) => {
    setModalMode('edit');
    setEditId(item.id);
    setError('');

    if (activeTab === 'sales-orders') {
      setSoForm({ ...item });
    } else if (activeTab === 'categories') {
      setCatForm({ ...item });
    } else if (activeTab === 'employees') {
      setEmpForm({ ...item });
    }

    setShowModal(true);
  };

  // Form submission handler
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (activeTab === 'sales-orders') {
        if (!soForm.id || !soForm.customer_name || !soForm.planned_manhours || !soForm.planned_labour_cost || !soForm.start_date || !soForm.target_completion_date) {
          setError('Please fill in all required fields.');
          return;
        }
        await saveSalesOrder({
          ...soForm,
          planned_manhours: parseFloat(soForm.planned_manhours),
          planned_labour_cost: parseFloat(soForm.planned_labour_cost)
        }, modalMode === 'edit');
      }
      
      else if (activeTab === 'categories') {
        if (!catForm.id || !catForm.name || !catForm.hourly_rate) {
          setError('Please fill in all fields.');
          return;
        }
        await saveLabourCategory({
          ...catForm,
          hourly_rate: parseFloat(catForm.hourly_rate)
        }, modalMode === 'edit');
      }
      
      else if (activeTab === 'employees') {
        if (!empForm.id || !empForm.name || !empForm.department_id || !empForm.labour_category_id) {
          setError('Please fill in all fields.');
          return;
        }
        await saveEmployee(empForm, modalMode === 'edit');
      }
      
      else if (activeTab === 'depts-wcs') {
        // We handle Dept and WC forms separately in the UI
        if (deptForm.id) {
          if (!deptForm.name) { setError('Department Name required'); return; }
          await saveDepartment(deptForm);
        } else if (wcForm.id) {
          if (!wcForm.name || !wcForm.department_id) { setError('Work Center Details required'); return; }
          await saveWorkCenter(wcForm);
        } else {
          setError('Please fill either the Department or Work Center form.');
          return;
        }
      }

      setShowModal(false);
    } catch (err) {
      setError(err.message || 'Operation failed.');
    }
  };

  // Delete handler
  const handleDeleteClick = async (id) => {
    if (window.confirm(`Are you sure you want to delete ${id}?`)) {
      try {
        if (activeTab === 'sales-orders') await deleteSalesOrder(id);
        else if (activeTab === 'categories') await deleteLabourCategory(id);
        else if (activeTab === 'employees') await deleteEmployee(id);
      } catch (err) {
        alert(err.message || 'Deletion failed.');
      }
    }
  };

  return (
    <div style={{ animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Sub tabs navigation */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid hsl(var(--border-color))',
        marginBottom: '1.5rem',
        paddingBottom: '2px'
      }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`btn-secondary`}
              style={{
                border: 'none',
                background: 'transparent',
                borderBottom: activeTab === tab.id ? '2px solid hsl(var(--primary))' : '2px solid transparent',
                borderRadius: 0,
                color: activeTab === tab.id ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                padding: '0.75rem 1rem',
                fontWeight: activeTab === tab.id ? 600 : 400
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button className="btn-primary" style={{ height: '38px' }} onClick={handleAddClick}>
          <Plus size={16} /> Add New
        </button>
      </div>

      {/* Render Table Content based on tab */}
      <div className="table-container">
        {activeTab === 'sales-orders' && (
          <table className="data-table">
            <thead>
              <tr>
                <th>SO ID</th>
                <th>Customer</th>
                <th>Description</th>
                <th>Planned Manhours</th>
                <th>Planned Budget (INR)</th>
                <th>Dates</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {salesOrders.map(so => (
                <tr key={so.id}>
                  <td style={{ fontWeight: 600 }}>{so.id}</td>
                  <td>{so.customer_name}</td>
                  <td>{so.project_description}</td>
                  <td>{so.planned_manhours} hrs</td>
                  <td>₹{(so.planned_labour_cost || 0).toLocaleString()}</td>
                  <td style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                    {so.start_date} to {so.target_completion_date}
                  </td>
                  <td>
                    <span className={`badge ${
                      so.status === 'Completed' ? 'badge-success' : so.status === 'On Hold' ? 'badge-warning' : 'badge-info'
                    }`}>{so.status}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => handleEditClick(so)}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn-danger" style={{ padding: '4px 8px' }} onClick={() => handleDeleteClick(so.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'categories' && (
          <table className="data-table">
            <thead>
              <tr>
                <th>Category Code</th>
                <th>Category Name</th>
                <th>Hourly Rate (INR)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.id}</td>
                  <td>{c.name}</td>
                  <td style={{ fontWeight: 600 }}>₹{c.hourly_rate}/hr</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => handleEditClick(c)}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn-danger" style={{ padding: '4px 8px' }} onClick={() => handleDeleteClick(c.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'employees' && (
          <table className="data-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Labour Category</th>
                <th>Skill Level</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600 }}>{e.id}</td>
                  <td>{e.name}</td>
                  <td>{e.department_name}</td>
                  <td>{e.labour_category_name} (₹{e.hourly_rate}/hr)</td>
                  <td>{e.skill_level}</td>
                  <td>
                    <span className={`badge ${e.status === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                      {e.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => handleEditClick(e)}>
                        <Edit2 size={12} />
                      </button>
                      <button className="btn-danger" style={{ padding: '4px 8px' }} onClick={() => handleDeleteClick(e.id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'depts-wcs' && (
          <div className="grid-2" style={{ padding: '1rem' }}>
            <div>
              <h3 style={{ marginBottom: '1rem', color: 'hsl(var(--primary))' }}>Departments</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Dept ID</th>
                    <th>Name</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map(d => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>{d.id}</td>
                      <td>{d.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 style={{ marginBottom: '1rem', color: 'hsl(var(--info))' }}>Work Centers</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Center ID</th>
                    <th>Name</th>
                    <th>Department</th>
                  </tr>
                </thead>
                <tbody>
                  {workCenters.map(w => (
                    <tr key={w.id}>
                      <td style={{ fontWeight: 600 }}>{w.id}</td>
                      <td>{w.name}</td>
                      <td>{w.department_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* CRUD Pop-up Modal Form */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="card-header" style={{ marginBottom: '1.5rem' }}>
              <h3 className="card-title">
                {modalMode === 'add' ? 'Create New' : 'Edit'} {tabs.find(t => t.id === activeTab)?.label}
              </h3>
              <button
                className="btn-secondary"
                style={{ padding: '4px', borderRadius: '50%', border: 'none' }}
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{
                background: 'hsla(var(--danger), 0.12)',
                border: '1px solid hsla(var(--danger), 0.2)',
                borderRadius: '6px',
                padding: '8px 12px',
                color: 'hsl(var(--danger))',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '1rem'
              }}>
                <AlertTriangle size={14} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              {/* Sales Orders Form */}
              {activeTab === 'sales-orders' && (
                <>
                  <div className="form-group">
                    <label>Sales Order ID (Code) *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. SO-2026-005"
                      value={soForm.id}
                      onChange={(e) => setSoForm({ ...soForm, id: e.target.value })}
                      disabled={modalMode === 'edit'}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Customer Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={soForm.customer_name}
                      onChange={(e) => setSoForm({ ...soForm, customer_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Project Description</label>
                    <textarea
                      rows={2}
                      className="form-control"
                      value={soForm.project_description}
                      onChange={(e) => setSoForm({ ...soForm, project_description: e.target.value })}
                    />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Planned Hours *</label>
                      <input
                        type="number"
                        className="form-control"
                        value={soForm.planned_manhours}
                        onChange={(e) => setSoForm({ ...soForm, planned_manhours: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Planned Budget (INR) *</label>
                      <input
                        type="number"
                        className="form-control"
                        value={soForm.planned_labour_cost}
                        onChange={(e) => setSoForm({ ...soForm, planned_labour_cost: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Start Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        value={soForm.start_date}
                        onChange={(e) => setSoForm({ ...soForm, start_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Target End Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        value={soForm.target_completion_date}
                        onChange={(e) => setSoForm({ ...soForm, target_completion_date: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select
                      className="form-control"
                      value={soForm.status}
                      onChange={(e) => setSoForm({ ...soForm, status: e.target.value })}
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </>
              )}

              {/* Categories Form */}
              {activeTab === 'categories' && (
                <>
                  <div className="form-group">
                    <label>Category ID Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. CAT-WELDER"
                      value={catForm.id}
                      onChange={(e) => setCatForm({ ...catForm, id: e.target.value })}
                      disabled={modalMode === 'edit'}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Category Display Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={catForm.name}
                      onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Hourly Labor Rate (INR/hr) *</label>
                    <input
                      type="number"
                      className="form-control"
                      value={catForm.hourly_rate}
                      onChange={(e) => setCatForm({ ...catForm, hourly_rate: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              {/* Employees Form */}
              {activeTab === 'employees' && (
                <>
                  <div className="form-group">
                    <label>Employee ID Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. EMP-101"
                      value={empForm.id}
                      onChange={(e) => setEmpForm({ ...empForm, id: e.target.value })}
                      disabled={modalMode === 'edit'}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={empForm.name}
                      onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Department *</label>
                      <select
                        className="form-control"
                        value={empForm.department_id}
                        onChange={(e) => setEmpForm({ ...empForm, department_id: e.target.value })}
                        required
                      >
                        {departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Labour Category *</label>
                      <select
                        className="form-control"
                        value={empForm.labour_category_id}
                        onChange={(e) => setEmpForm({ ...empForm, labour_category_id: e.target.value })}
                        required
                      >
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label>Skill Level</label>
                      <select
                        className="form-control"
                        value={empForm.skill_level}
                        onChange={(e) => setEmpForm({ ...empForm, skill_level: e.target.value })}
                      >
                        <option value="Beginner">Beginner (Helper)</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Expert">Expert</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Status</label>
                      <select
                        className="form-control"
                        value={empForm.status}
                        onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* Dept and WC Double forms */}
              {activeTab === 'depts-wcs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Department subform */}
                  <div style={{ border: '1px dashed hsl(var(--border-color))', padding: '1rem', borderRadius: '6px' }}>
                    <h4 style={{ marginBottom: '8px', color: 'hsl(var(--primary))' }}>Add Department</h4>
                    <div className="form-group">
                      <label>Department Code (ID)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. DEPT-QA"
                        value={deptForm.id}
                        onChange={(e) => {
                          setDeptForm({ ...deptForm, id: e.target.value });
                          setWcForm({ id: '', name: '', department_id: '' }); // reset other
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label>Department Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={deptForm.name}
                        onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                      />
                    </div>
                  </div>

                  <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: 0 }}>— OR —</p>

                  {/* Work Center subform */}
                  <div style={{ border: '1px dashed hsl(var(--border-color))', padding: '1rem', borderRadius: '6px' }}>
                    <h4 style={{ marginBottom: '8px', color: 'hsl(var(--info))' }}>Add Work Center</h4>
                    <div className="form-group">
                      <label>Work Center Code (ID)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. WC-QA-01"
                        value={wcForm.id}
                        onChange={(e) => {
                          setWcForm({ ...wcForm, id: e.target.value });
                          setDeptForm({ id: '', name: '' }); // reset other
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label>Work Center Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={wcForm.name}
                        onChange={(e) => setWcForm({ ...wcForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Assign to Department</label>
                      <select
                        className="form-control"
                        value={wcForm.department_id}
                        onChange={(e) => setWcForm({ ...wcForm, department_id: e.target.value })}
                      >
                        {departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginTop: '2rem',
                paddingTop: '1rem',
                borderTop: '1px solid hsl(var(--border-color))'
              }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
