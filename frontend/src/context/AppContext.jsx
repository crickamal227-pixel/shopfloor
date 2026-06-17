import React, { createContext, useState, useEffect, useContext } from 'react';

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

const API_BASE = 'http://localhost:5000/api';

export const AppProvider = ({ children }) => {
  // Authentication & Simulation States
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [simRole, setSimRole] = useState(user ? user.role : 'Admin'); // Default simulation role
  
  // Master Lists
  const [salesOrders, setSalesOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [workCenters, setWorkCenters] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Mobile Sync & Offline Simulator
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(
    JSON.parse(localStorage.getItem('offline_queue')) || []
  );

  // Status indicators
  const [loading, setLoading] = useState(false);
  const [isApiConnected, setIsApiConnected] = useState(true);

  // Synchronize token and user to localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [token, user]);

  // Synchronize offline queue to localstorage
  useEffect(() => {
    localStorage.setItem('offline_queue', JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  // Custom fetch helper
  const apiFetch = async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `HTTP error ${res.status}`);
    }

    // Check if attachment file or JSON
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('text/csv')) {
      return res.text();
    }

    return res.json();
  };

  // Check connection to API and load initial data
  const loadData = async () => {
    setLoading(true);
    try {
      // Test Ping
      await fetch('http://localhost:5000/').then(r => r.json());
      setIsApiConnected(true);

      // Load from Live Server
      const [so, cat, emp, depts, wcs, txs] = await Promise.all([
        apiFetch('/sales-orders'),
        apiFetch('/labour-categories'),
        apiFetch('/employees'),
        apiFetch('/departments'),
        apiFetch('/work-centers'),
        apiFetch('/transactions')
      ]);

      setSalesOrders(so);
      setCategories(cat);
      setEmployees(emp);
      setDepartments(depts);
      setWorkCenters(wcs);
      setTransactions(txs);

      if (user && user.role === 'Admin') {
        const logs = await apiFetch('/audit-logs');
        setAuditLogs(logs);
      }
    } catch (err) {
      console.warn('API is unreachable, loading offline mockup database storage:', err.message);
      setIsApiConnected(false);
      loadMockData();
    } finally {
      setLoading(false);
    }
  };

  // Fallback Mock Database (so dashboard works 100% when run standalone)
  const loadMockData = () => {
    // Check if mock data already exists in localstorage, otherwise seed
    if (!localStorage.getItem('mock_seeded')) {
      const initialSO = [
        { id: 'SO-2026-001', customer_name: 'Tata Motors', project_description: 'Fabrication of Chassis Frame Assemblies', planned_manhours: 150, planned_labour_cost: 45000, start_date: '2026-06-01', target_completion_date: '2026-06-25', status: 'In Progress', actual_manhours: 23, actual_labour_cost: 7350 },
        { id: 'SO-2026-002', customer_name: 'L&T Heavy Engineering', project_description: 'Machining of CNC Gear Boxes', planned_manhours: 80, planned_labour_cost: 32000, start_date: '2026-06-05', target_completion_date: '2026-06-18', status: 'Completed', actual_manhours: 26.5, actual_labour_cost: 9650 },
        { id: 'SO-2026-003', customer_name: 'Reliance Industries', project_description: 'Maintenance Piping Installation Block C', planned_manhours: 200, planned_labour_cost: 55000, start_date: '2026-06-20', target_completion_date: '2026-07-15', status: 'Not Started', actual_manhours: 0, actual_labour_cost: 0 },
        { id: 'SO-2026-004', customer_name: 'Godrej Aerospace', project_description: 'Precision Assembly Component X-71', planned_manhours: 100, planned_labour_cost: 35000, start_date: '2026-06-10', target_completion_date: '2026-07-01', status: 'On Hold', actual_manhours: 0, actual_labour_cost: 0 }
      ];
      const initialCat = [
        { id: 'CAT-FITTER', name: 'Fitter', hourly_rate: 300 },
        { id: 'CAT-WELDER', name: 'Welder', hourly_rate: 350 },
        { id: 'CAT-MACHINIST', name: 'Machinist', hourly_rate: 400 },
        { id: 'CAT-SEMISKILLED', name: 'Semi-Skilled Worker', hourly_rate: 200 },
        { id: 'CAT-HELPER', name: 'Helper', hourly_rate: 150 }
      ];
      const initialDept = [
        { id: 'DEPT-FAB', name: 'Fabrication' },
        { id: 'DEPT-MAC', name: 'Machining' },
        { id: 'DEPT-ASM', name: 'Assembly' },
        { id: 'DEPT-QA', name: 'Quality' },
        { id: 'DEPT-MNT', name: 'Maintenance' }
      ];
      const initialWc = [
        { id: 'WC-FAB-01', name: 'Welding Bay A', department_id: 'DEPT-FAB', department_name: 'Fabrication' },
        { id: 'WC-MAC-01', name: 'CNC Lathe Center', department_id: 'DEPT-MAC', department_name: 'Machining' },
        { id: 'WC-ASM-01', name: 'Main Assembly Line 1', department_id: 'DEPT-ASM', department_name: 'Assembly' }
      ];
      const initialEmp = [
        { id: 'EMP-101', name: 'Amit Patil', department_id: 'DEPT-FAB', department_name: 'Fabrication', labour_category_id: 'CAT-WELDER', labour_category_name: 'Welder', skill_level: 'Expert', status: 'Active' },
        { id: 'EMP-102', name: 'Sanjay Dutt', department_id: 'DEPT-FAB', department_name: 'Fabrication', labour_category_id: 'CAT-FITTER', labour_category_name: 'Fitter', skill_level: 'Intermediate', status: 'Active' },
        { id: 'EMP-103', name: 'Vijay Verma', department_id: 'DEPT-MAC', department_name: 'Machining', labour_category_id: 'CAT-MACHINIST', labour_category_name: 'Machinist', skill_level: 'Expert', status: 'Active' }
      ];
      const initialTx = [
        { id: 'TX-1001', sales_order_id: 'SO-2026-002', labour_category_id: 'CAT-MACHINIST', labour_category_name: 'Machinist', hourly_rate: 400, personnel_count: 2, start_time: '2026-06-06T09:00:00.000Z', stop_time: '2026-06-06T17:00:00.000Z', duration_hours: 8, manhours: 16, labour_cost: 6400, department_id: 'DEPT-MAC', department_name: 'Machining', work_center_id: 'WC-MAC-01', work_center_name: 'CNC Lathe Center', remarks: 'Completed on CNC Lathe', supervisor_name: 'Rajesh Kumar', is_synced: 1 },
        { id: 'TX-1002', sales_order_id: 'SO-2026-002', labour_category_id: 'CAT-FITTER', labour_category_name: 'Fitter', hourly_rate: 300, personnel_count: 3, start_time: '2026-06-07T08:30:00.000Z', stop_time: '2026-06-07T12:00:00.000Z', duration_hours: 3.5, manhours: 10.5, labour_cost: 3150, department_id: 'DEPT-ASM', department_name: 'Assembly', work_center_id: 'WC-ASM-01', work_center_name: 'Main Assembly Line 1', remarks: 'First gear box alignment', supervisor_name: 'Rajesh Kumar', is_synced: 1 },
        { id: 'TX-1003', sales_order_id: 'SO-2026-001', labour_category_id: 'CAT-WELDER', labour_category_name: 'Welder', hourly_rate: 350, personnel_count: 4, start_time: '2026-06-14T08:00:00.000Z', stop_time: '2026-06-14T12:30:00.000Z', duration_hours: 4.5, manhours: 18, labour_cost: 6300, department_id: 'DEPT-FAB', department_name: 'Fabrication', work_center_id: 'WC-FAB-01', work_center_name: 'Welding Bay A', remarks: 'Chassis main frames', supervisor_name: 'Rajesh Kumar', is_synced: 1 },
        { id: 'TX-1004', sales_order_id: 'SO-2026-001', labour_category_id: 'CAT-FITTER', labour_category_name: 'Fitter', hourly_rate: 300, personnel_count: 2, start_time: '2026-06-15T09:00:00.000Z', stop_time: '2026-06-15T16:00:00.000Z', duration_hours: 7, manhours: 5, labour_cost: 1050, department_id: 'DEPT-FAB', department_name: 'Fabrication', work_center_id: 'WC-FAB-02', work_center_name: 'Welding Bay A', remarks: 'Structural ribs', supervisor_name: 'Rajesh Kumar', is_synced: 1 }
      ];
      const initialLogs = [
        { id: 1, action: 'DATABASE_SEED', details: 'Database mock seeded locally in browser', created_at: new Date().toISOString(), username: 'admin', user_fullname: 'Aman Sharma', user_role: 'Admin' }
      ];

      localStorage.setItem('salesOrders', JSON.stringify(initialSO));
      localStorage.setItem('categories', JSON.stringify(initialCat));
      localStorage.setItem('employees', JSON.stringify(initialEmp));
      localStorage.setItem('departments', JSON.stringify(initialDept));
      localStorage.setItem('workCenters', JSON.stringify(initialWc));
      localStorage.setItem('transactions', JSON.stringify(initialTx));
      localStorage.setItem('auditLogs', JSON.stringify(initialLogs));
      localStorage.setItem('mock_seeded', 'true');
    }

    setSalesOrders(JSON.parse(localStorage.getItem('salesOrders')));
    setCategories(JSON.parse(localStorage.getItem('categories')));
    setEmployees(JSON.parse(localStorage.getItem('employees')));
    setDepartments(JSON.parse(localStorage.getItem('departments')));
    setWorkCenters(JSON.parse(localStorage.getItem('workCenters')));
    setTransactions(JSON.parse(localStorage.getItem('transactions')));
    setAuditLogs(JSON.parse(localStorage.getItem('auditLogs')));
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Login handler
  const loginUser = async (username, password) => {
    setLoading(true);
    try {
      if (isApiConnected) {
        const data = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password })
        });
        setToken(data.token);
        setUser(data.user);
        setSimRole(data.user.role);
        return { success: true };
      } else {
        // Local simulation login
        let mockUser = { id: 1, username: 'admin', role: 'Admin', name: 'Aman Sharma' };
        if (username === 'supervisor') {
          mockUser = { id: 2, username: 'supervisor', role: 'Supervisor', name: 'Rajesh Kumar' };
        } else if (username === 'management') {
          mockUser = { id: 3, username: 'management', role: 'Management', name: 'Vikram Mehta' };
        }
        setToken('MOCK_JWT_TOKEN_' + mockUser.role);
        setUser(mockUser);
        setSimRole(mockUser.role);
        return { success: true };
      }
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logoutUser = () => {
    setToken('');
    setUser(null);
  };

  // Sync Offline Queue to API
  const syncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    try {
      if (isApiConnected) {
        const response = await apiFetch('/transactions/sync', {
          method: 'POST',
          body: JSON.stringify({ transactions: offlineQueue })
        });
        setOfflineQueue([]);
        await loadData();
        return { success: true, count: response.synced_count };
      } else {
        // Sync in offline mock storage: merge queued transactions to local transactions array
        const mockTxList = JSON.parse(localStorage.getItem('transactions')) || [];
        const mockSOList = JSON.parse(localStorage.getItem('salesOrders')) || [];
        const mockCatList = JSON.parse(localStorage.getItem('categories')) || [];

        let syncedCount = 0;
        const mergedList = [...mockTxList];

        for (const item of offlineQueue) {
          const index = mergedList.findIndex(t => t.id === item.id);
          let tx = { ...item };

          // recalculate if stopped
          if (tx.stop_time) {
            const start = new Date(tx.start_time);
            const stop = new Date(tx.stop_time);
            const duration = Math.max(0.0001, (stop - start) / (1000 * 60 * 60));
            tx.duration_hours = duration;
            tx.manhours = tx.personnel_count * duration;

            const categoryInfo = mockCatList.find(c => c.id === tx.labour_category_id);
            tx.hourly_rate = categoryInfo ? categoryInfo.hourly_rate : 0;
            tx.labour_cost = tx.manhours * tx.hourly_rate;
          }

          tx.is_synced = 1;

          if (index !== -1) {
            mergedList[index] = tx;
          } else {
            mergedList.push(tx);
          }
          syncedCount++;

          // Auto update Sales Order status to In Progress
          const soIndex = mockSOList.findIndex(s => s.id === tx.sales_order_id);
          if (soIndex !== -1 && mockSOList[soIndex].status === 'Not Started') {
            mockSOList[soIndex].status = 'In Progress';
          }
        }

        // recalculate SO actual summaries based on all transactions
        mockSOList.forEach(so => {
          const finishedTx = mergedList.filter(t => t.sales_order_id === so.id && t.stop_time);
          so.actual_manhours = finishedTx.reduce((sum, t) => sum + t.manhours, 0);
          so.actual_labour_cost = finishedTx.reduce((sum, t) => sum + t.labour_cost, 0);
        });

        localStorage.setItem('transactions', JSON.stringify(mergedList));
        localStorage.setItem('salesOrders', JSON.stringify(mockSOList));
        
        // Add audit log
        const logs = JSON.parse(localStorage.getItem('auditLogs')) || [];
        logs.unshift({
          id: Date.now(),
          action: 'SYNC_OFFLINE_JOBS',
          details: `Simulated sync for ${syncedCount} transaction records offline`,
          created_at: new Date().toISOString(),
          username: user.username,
          user_fullname: user.name,
          user_role: user.role
        });
        localStorage.setItem('auditLogs', JSON.stringify(logs));

        setOfflineQueue([]);
        setTransactions(mergedList);
        setSalesOrders(mockSOList);
        setAuditLogs(logs);

        return { success: true, count: syncedCount };
      }
    } catch (error) {
      console.error('Sync error:', error);
      return { success: false, error: error.message };
    }
  };

  // Helper CRUD Mock Functions to support standalone local operations
  const writeLocal = (key, data, logsDetail = null) => {
    localStorage.setItem(key, JSON.stringify(data));
    if (logsDetail) {
      const logs = JSON.parse(localStorage.getItem('auditLogs')) || [];
      logs.unshift({
        id: Date.now(),
        action: logsDetail.action,
        details: logsDetail.details,
        created_at: new Date().toISOString(),
        username: user?.username || 'system',
        user_fullname: user?.name || 'System',
        user_role: user?.role || 'Admin'
      });
      localStorage.setItem('auditLogs', JSON.stringify(logs));
      setAuditLogs(logs);
    }
  };

  // API + Mock Integration CRUD wrappers
  const saveSalesOrder = async (orderData, isEdit = false) => {
    if (isApiConnected) {
      const method = isEdit ? 'PUT' : 'POST';
      const endpoint = isEdit ? `/sales-orders/${orderData.id}` : '/sales-orders';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(orderData)
      });
      await loadData();
    } else {
      let current = [...salesOrders];
      if (isEdit) {
        current = current.map(so => so.id === orderData.id ? { ...so, ...orderData } : so);
      } else {
        current.push({ ...orderData, actual_manhours: 0, actual_labour_cost: 0 });
      }
      setSalesOrders(current);
      writeLocal('salesOrders', current, {
        action: isEdit ? 'UPDATE_SO' : 'CREATE_SO',
        details: `${isEdit ? 'Updated' : 'Created'} Sales Order ${orderData.id}`
      });
    }
  };

  const deleteSalesOrder = async (id) => {
    if (isApiConnected) {
      await apiFetch(`/sales-orders/${id}`, { method: 'DELETE' });
      await loadData();
    } else {
      const current = salesOrders.filter(so => so.id !== id);
      setSalesOrders(current);
      writeLocal('salesOrders', current, {
        action: 'DELETE_SO',
        details: `Deleted Sales Order ${id}`
      });
    }
  };

  const saveLabourCategory = async (catData, isEdit = false) => {
    if (isApiConnected) {
      const method = isEdit ? 'PUT' : 'POST';
      const endpoint = isEdit ? `/labour-categories/${catData.id}` : '/labour-categories';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(catData)
      });
      await loadData();
    } else {
      let current = [...categories];
      if (isEdit) {
        current = current.map(c => c.id === catData.id ? { ...c, ...catData } : c);
      } else {
        current.push(catData);
      }
      setCategories(current);
      writeLocal('categories', current, {
        action: isEdit ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY',
        details: `${isEdit ? 'Updated' : 'Created'} Category ${catData.id}`
      });
    }
  };

  const deleteLabourCategory = async (id) => {
    if (isApiConnected) {
      await apiFetch(`/labour-categories/${id}`, { method: 'DELETE' });
      await loadData();
    } else {
      const current = categories.filter(c => c.id !== id);
      setCategories(current);
      writeLocal('categories', current, {
        action: 'DELETE_CATEGORY',
        details: `Deleted Labour Category ${id}`
      });
    }
  };

  const saveEmployee = async (empData, isEdit = false) => {
    if (isApiConnected) {
      const method = isEdit ? 'PUT' : 'POST';
      const endpoint = isEdit ? `/employees/${empData.id}` : '/employees';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(empData)
      });
      await loadData();
    } else {
      let current = [...employees];
      const dept = departments.find(d => d.id === empData.department_id);
      const cat = categories.find(c => c.id === empData.labour_category_id);
      
      const fullEmp = {
        ...empData,
        department_name: dept ? dept.name : '',
        labour_category_name: cat ? cat.name : '',
        hourly_rate: cat ? cat.hourly_rate : 0
      };

      if (isEdit) {
        current = current.map(e => e.id === empData.id ? fullEmp : e);
      } else {
        current.push(fullEmp);
      }
      setEmployees(current);
      writeLocal('employees', current, {
        action: isEdit ? 'UPDATE_EMPLOYEE' : 'CREATE_EMPLOYEE',
        details: `${isEdit ? 'Updated' : 'Registered'} Employee ${empData.name} (${empData.id})`
      });
    }
  };

  const deleteEmployee = async (id) => {
    if (isApiConnected) {
      await apiFetch(`/employees/${id}`, { method: 'DELETE' });
      await loadData();
    } else {
      const current = employees.filter(e => e.id !== id);
      setEmployees(current);
      writeLocal('employees', current, {
        action: 'DELETE_EMPLOYEE',
        details: `Deleted Employee registry for ${id}`
      });
    }
  };

  const saveDepartment = async (deptData) => {
    if (isApiConnected) {
      await apiFetch('/departments', {
        method: 'POST',
        body: JSON.stringify(deptData)
      });
      await loadData();
    } else {
      const current = [...departments, deptData];
      setDepartments(current);
      writeLocal('departments', current, {
        action: 'CREATE_DEPT',
        details: `Created Department ${deptData.name}`
      });
    }
  };

  const saveWorkCenter = async (wcData) => {
    if (isApiConnected) {
      await apiFetch('/work-centers', {
        method: 'POST',
        body: JSON.stringify(wcData)
      });
      await loadData();
    } else {
      const dept = departments.find(d => d.id === wcData.department_id);
      const fullWc = {
        ...wcData,
        department_name: dept ? dept.name : ''
      };
      const current = [...workCenters, fullWc];
      setWorkCenters(current);
      writeLocal('workCenters', current, {
        action: 'CREATE_WC',
        details: `Created Work Center ${wcData.name}`
      });
    }
  };

  return (
    <AppContext.Provider value={{
      token,
      user,
      simRole,
      setSimRole,
      salesOrders,
      categories,
      employees,
      departments,
      workCenters,
      transactions,
      auditLogs,
      loading,
      isApiConnected,
      isOfflineMode,
      setIsOfflineMode,
      offlineQueue,
      setOfflineQueue,
      syncOfflineQueue,
      loginUser,
      logoutUser,
      loadData,
      saveSalesOrder,
      deleteSalesOrder,
      saveLabourCategory,
      deleteLabourCategory,
      saveEmployee,
      deleteEmployee,
      saveDepartment,
      saveWorkCenter,
      apiFetch
    }}>
      {children}
    </AppContext.Provider>
  );
};
