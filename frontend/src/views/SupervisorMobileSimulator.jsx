import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext.jsx';
import { 
  Wifi, 
  WifiOff, 
  Play, 
  Square, 
  RefreshCw, 
  Smartphone, 
  QrCode, 
  Layers, 
  AlertCircle, 
  FileText,
  UserCheck
} from 'lucide-react';

export default function SupervisorMobileSimulator() {
  const {
    salesOrders,
    categories,
    departments,
    workCenters,
    transactions,
    isOfflineMode,
    setIsOfflineMode,
    offlineQueue,
    setOfflineQueue,
    syncOfflineQueue,
    apiFetch,
    loadData,
    isApiConnected,
    user
  } = useAppContext();

  // Active transaction running locally or fetched from DB
  const [activeTx, setActiveTx] = useState(null);
  
  // Start job form
  const [soId, setSoId] = useState('');
  const [catId, setCatId] = useState('');
  const [personnel, setPersonnel] = useState(1);
  const [deptId, setDeptId] = useState('');
  const [wcId, setWcId] = useState('');
  const [desc, setDesc] = useState('');
  const [remarks, setRemarks] = useState('');
  
  // Stop job form remarks
  const [stopRemarks, setStopRemarks] = useState('');

  // Live timer state
  const [elapsedText, setElapsedText] = useState('00:00:00');
  
  const [feedback, setFeedback] = useState({ type: '', msg: '' });
  const [scanning, setScanning] = useState(false);

  // Sync state
  const [syncing, setSyncing] = useState(false);

  // Check for active job (running transaction without stop_time)
  const locateActiveJob = () => {
    // Check offline queue first for any running jobs
    const activeOffline = offlineQueue.find(t => !t.stop_time);
    if (activeOffline) {
      setActiveTx(activeOffline);
      return;
    }

    // Otherwise check database transactions
    const activeDb = transactions.find(t => !t.stop_time);
    if (activeDb) {
      setActiveTx(activeDb);
      return;
    }

    setActiveTx(null);
  };

  useEffect(() => {
    locateActiveJob();
  }, [transactions, offlineQueue]);

  // Initial form defaults
  useEffect(() => {
    if (salesOrders.length > 0 && !soId) {
      const activeSOs = salesOrders.filter(so => so.status !== 'Completed');
      if (activeSOs.length > 0) setSoId(activeSOs[0].id);
    }
    if (categories.length > 0 && !catId) {
      setCatId(categories[0].id);
    }
    if (departments.length > 0 && !deptId) {
      setDeptId(departments[0].id);
    }
    if (workCenters.length > 0 && !wcId) {
      setWcId(workCenters[0].id);
    }
  }, [salesOrders, categories, departments, workCenters]);

  // Live HH:MM:SS counter ticker effect
  useEffect(() => {
    let timerInterval = null;

    if (activeTx && activeTx.start_time) {
      const updateTimer = () => {
        const start = new Date(activeTx.start_time);
        const now = new Date();
        const diffMs = Math.max(0, now - start);

        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

        const pad = (num) => String(num).padStart(2, '0');
        setElapsedText(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
      };

      updateTimer(); // run once immediately
      timerInterval = setInterval(updateTimer, 1000);
    } else {
      setElapsedText('00:00:00');
    }

    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, [activeTx]);

  // Start Job handler
  const handleStartJob = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', msg: '' });

    if (!soId || !catId || personnel < 1) {
      setFeedback({ type: 'error', msg: 'Missing tracking parameters.' });
      return;
    }

    const txPayload = {
      sales_order_id: soId,
      labour_category_id: catId,
      personnel_count: parseInt(personnel),
      department_id: deptId || null,
      work_center_id: wcId || null,
      activity_description: desc || '',
      remarks: remarks || '',
      supervisor_id: user.id
    };

    if (isOfflineMode) {
      // Offline Flow - save to queue in local state
      const offlineTx = {
        ...txPayload,
        id: `TX-OFFLINE-${Date.now()}`,
        start_time: new Date().toISOString(),
        stop_time: null,
        is_synced: 0
      };

      setOfflineQueue([...offlineQueue, offlineTx]);
      setFeedback({ type: 'success', msg: 'Job started offline locally.' });
      setRemarks('');
      setDesc('');
    } else {
      // Online Flow - send to API
      try {
        if (isApiConnected) {
          await apiFetch('/transactions/start', {
            method: 'POST',
            body: JSON.stringify(txPayload)
          });
          await loadData();
          setFeedback({ type: 'success', msg: 'Job registered to live database.' });
        } else {
          // Connected check failed but not in offline mode toggle. Trigger local mock write.
          triggerStandaloneStart(txPayload);
        }
        setRemarks('');
        setDesc('');
      } catch (err) {
        setFeedback({ type: 'error', msg: err.message || 'Server error starting job.' });
      }
    }
  };

  const triggerStandaloneStart = (payload) => {
    const mockTx = {
      ...payload,
      id: `TX-MOCK-${Date.now()}`,
      start_time: new Date().toISOString(),
      stop_time: null,
      is_synced: 1
    };
    
    // Save to localStorage transactions list
    const list = JSON.parse(localStorage.getItem('transactions')) || [];
    list.unshift(mockTx);
    
    // Update SO status
    const soList = JSON.parse(localStorage.getItem('salesOrders')) || [];
    const idx = soList.findIndex(s => s.id === payload.sales_order_id);
    if (idx !== -1 && soList[idx].status === 'Not Started') {
      soList[idx].status = 'In Progress';
    }
    
    localStorage.setItem('transactions', JSON.stringify(list));
    localStorage.setItem('salesOrders', JSON.stringify(soList));

    // Audit Log
    const logs = JSON.parse(localStorage.getItem('auditLogs')) || [];
    logs.unshift({
      id: Date.now(),
      action: 'START_JOB',
      details: `Started job on SO ${payload.sales_order_id} (Standalone)`,
      created_at: new Date().toISOString(),
      username: user.username,
      user_fullname: user.name,
      user_role: user.role
    });
    localStorage.setItem('auditLogs', JSON.stringify(logs));

    loadData(); // reload context state
    setFeedback({ type: 'success', msg: 'Started job inside standalone sandbox.' });
  };

  // Stop Job handler
  const handleStopJob = async () => {
    if (!activeTx) return;
    setFeedback({ type: '', msg: '' });

    if (isOfflineMode) {
      // Offline Flow - update queue record
      const stopTime = new Date().toISOString();
      const updatedQueue = offlineQueue.map(item => {
        if (item.id === activeTx.id) {
          return {
            ...item,
            stop_time: stopTime,
            remarks: stopRemarks || item.remarks
          };
        }
        return item;
      });

      setOfflineQueue(updatedQueue);
      setFeedback({ type: 'success', msg: 'Job stopped offline locally.' });
      setStopRemarks('');
    } else {
      // Online Flow
      try {
        if (isApiConnected) {
          await apiFetch('/transactions/stop', {
            method: 'POST',
            body: JSON.stringify({
              id: activeTx.id,
              remarks: stopRemarks || activeTx.remarks
            })
          });
          await loadData();
          setFeedback({ type: 'success', msg: 'Job stopped and costs archived.' });
        } else {
          triggerStandaloneStop();
        }
        setStopRemarks('');
      } catch (err) {
        setFeedback({ type: 'error', msg: err.message || 'Server error stopping job.' });
      }
    }
  };

  const triggerStandaloneStop = () => {
    const list = JSON.parse(localStorage.getItem('transactions')) || [];
    const idx = list.findIndex(t => t.id === activeTx.id);
    if (idx === -1) return;

    const stopTime = new Date().toISOString();
    const tx = list[idx];
    const duration = (new Date(stopTime) - new Date(tx.start_time)) / (1000 * 60 * 60);
    
    // Get category rate
    const mockCats = JSON.parse(localStorage.getItem('categories')) || [];
    const categoryInfo = mockCats.find(c => c.id === tx.labour_category_id);
    const rate = categoryInfo ? categoryInfo.hourly_rate : 0;
    
    tx.stop_time = stopTime;
    tx.duration_hours = duration;
    tx.manhours = tx.personnel_count * duration;
    tx.hourly_rate = rate;
    tx.labour_cost = tx.manhours * rate;
    tx.remarks = stopRemarks || tx.remarks;
    tx.supervisor_name = user.name;

    // Recalculate Sales Order actual totals
    const soList = JSON.parse(localStorage.getItem('salesOrders')) || [];
    const soIdx = soList.findIndex(s => s.id === tx.sales_order_id);
    if (soIdx !== -1) {
      const finished = list.filter(t => t.sales_order_id === tx.sales_order_id && t.stop_time);
      soList[soIdx].actual_manhours = finished.reduce((sum, t) => sum + (t.manhours || 0), 0) + tx.manhours;
      soList[soIdx].actual_labour_cost = finished.reduce((sum, t) => sum + (t.labour_cost || 0), 0) + tx.labour_cost;
    }

    localStorage.setItem('transactions', JSON.stringify(list));
    localStorage.setItem('salesOrders', JSON.stringify(soList));

    // Audit Log
    const logs = JSON.parse(localStorage.getItem('auditLogs')) || [];
    logs.unshift({
      id: Date.now(),
      action: 'STOP_JOB',
      details: `Stopped job on SO ${tx.sales_order_id}. Manhours: ${tx.manhours.toFixed(2)}, Cost: ₹${tx.labour_cost.toFixed(2)} (Standalone)`,
      created_at: new Date().toISOString(),
      username: user.username,
      user_fullname: user.name,
      user_role: user.role
    });
    localStorage.setItem('auditLogs', JSON.stringify(logs));

    loadData();
    setFeedback({ type: 'success', msg: 'Job stopped inside standalone sandbox.' });
  };

  // Trigger simulated bulk sync
  const triggerBulkSync = async () => {
    setSyncing(true);
    setFeedback({ type: '', msg: '' });
    try {
      const res = await syncOfflineQueue();
      if (res.success) {
        setFeedback({ type: 'success', msg: `Successfully synchronized ${res.count} transactions to database!` });
      } else {
        setFeedback({ type: 'error', msg: res.error || 'Synchronization failed.' });
      }
    } catch (error) {
      setFeedback({ type: 'error', msg: 'Error uploading offline transactions.' });
    } finally {
      setSyncing(false);
    }
  };

  // Simulate scanning QR Code on the floor
  const simulateQrScan = () => {
    setScanning(true);
    setFeedback({ type: '', msg: '' });
    setTimeout(() => {
      // Pick a random active Sales Order to simulate barcode scan
      const activeSOs = salesOrders.filter(so => so.status !== 'Completed');
      if (activeSOs.length > 0) {
        const randomSO = activeSOs[Math.floor(Math.random() * activeSOs.length)];
        setSoId(randomSO.id);
        setFeedback({ type: 'success', msg: `NFC/QR Scan Success: Decoded order code [${randomSO.id}]` });
      } else {
        setFeedback({ type: 'error', msg: 'No active orders available to scan.' });
      }
      setScanning(false);
    }, 1200);
  };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 380px',
      gap: '2.5rem',
      alignItems: 'start',
      animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
    }}>
      
      {/* Description & Instruction Panel */}
      <section className="chart-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
        <div className="card-header">
          <h3 className="card-title">Real-Time Mobile Job Tracking Sandbox</h3>
        </div>
        
        <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: '1.6' }}>
          This interface simulates the **Android Supervisor Mobile App** used directly on the manufacturing shop floor. 
          Supervisors utilize mobile or tablet devices to log labor deployment in real time.
        </p>

        <div style={{
          background: 'hsla(var(--primary), 0.05)',
          border: '1px solid hsla(var(--primary), 0.15)',
          padding: '1rem',
          borderRadius: '8px',
          fontSize: '0.85rem'
        }}>
          <h4 style={{ color: 'hsl(var(--primary))', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={16} /> Key Workflow Steps
          </h4>
          <ul style={{ paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '6px', color: 'hsl(var(--text-secondary))' }}>
            <li><strong>Select Master Records:</strong> Choose the active Sales Order, Labour Category, and headcount.</li>
            <li><strong>Barcode / QR Tracking:</strong> Tapping the scan button simulates scanning work slips.</li>
            <li><strong>Click START:</strong> A live clock ticker runs indicating active labor consumption.</li>
            <li><strong>Click STOP:</strong> System records the duration, computes total manhours, and calculates actual labor cost immediately.</li>
          </ul>
        </div>

        {/* Sync panel */}
        {offlineQueue.length > 0 && (
          <div style={{
            background: 'hsla(var(--warning), 0.08)',
            border: '1px solid hsla(var(--warning), 0.2)',
            padding: '1.2rem',
            borderRadius: '8px',
            marginTop: 'auto'
          }}>
            <h4 style={{ color: 'hsl(var(--warning))', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} /> Offline Queue Sync Required
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem' }}>
              You have <strong>{offlineQueue.length} unsynced transactions</strong> logged while simulated in offline mode.
            </p>
            <button 
              className="btn-primary" 
              style={{ background: 'hsl(var(--warning))', color: 'white', width: '100%', gap: '8px' }}
              onClick={triggerBulkSync}
              disabled={syncing}
            >
              <RefreshCw size={16} className={syncing ? 'loading-spinner' : ''} />
              {syncing ? 'Syncing...' : 'Sync Transactions Now'}
            </button>
          </div>
        )}
      </section>

      {/* Android Device Simulator */}
      <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '360px',
          height: '680px',
          background: 'hsl(222, 25%, 6%)',
          border: '12px solid #27272a',
          borderRadius: '40px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Phone Speaker Notch */}
          <div style={{
            width: '120px',
            height: '24px',
            background: '#27272a',
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            borderBottomLeftRadius: '15px',
            borderBottomRightRadius: '15px',
            zIndex: 20
          }}></div>

          {/* Android StatusBar */}
          <div style={{
            height: '38px',
            padding: '12px 24px 0 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.75rem',
            color: 'hsl(var(--text-secondary))',
            zIndex: 10
          }}>
            <span>23:04</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {isOfflineMode ? <WifiOff size={12} style={{ color: 'hsl(var(--danger))' }} /> : <Wifi size={12} style={{ color: 'hsl(var(--success))' }} />}
              <span>5G</span>
              <div style={{ width: '18px', height: '10px', border: '1px solid currentColor', borderRadius: '2px', padding: '1px', display: 'flex' }}>
                <div style={{ flexGrow: 1, backgroundColor: 'currentColor', borderRadius: '1px' }}></div>
              </div>
            </div>
          </div>

          {/* Simulated App screen body */}
          <div style={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            padding: '1rem',
            color: 'white',
            overflowY: 'auto'
          }}>
            
            {/* App Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.2rem',
              borderBottom: '1px solid #1f2937',
              paddingBottom: '8px'
            }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, fontFamily: 'Outfit' }}>ShopFloor Mobile</h4>
                <p style={{ fontSize: '0.65rem', color: '#9ca3af' }}>Supervisor Console</p>
              </div>
              
              {/* Offline mode button slider */}
              <button
                style={{
                  fontSize: '0.65rem',
                  padding: '3px 8px',
                  borderRadius: '30px',
                  background: isOfflineMode ? 'hsla(var(--danger), 0.15)' : 'hsla(var(--success), 0.15)',
                  border: `1px solid ${isOfflineMode ? 'hsl(var(--danger))' : 'hsl(var(--success))'}`,
                  color: isOfflineMode ? 'hsl(var(--danger))' : 'hsl(var(--success))',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                onClick={() => setIsOfflineMode(!isOfflineMode)}
              >
                {isOfflineMode ? 'OFFLINE' : 'ONLINE'}
              </button>
            </div>

            {/* Mobile notification feedback alerts */}
            {feedback.msg && (
              <div style={{
                background: feedback.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                border: `1px solid ${feedback.type === 'error' ? '#ef4444' : '#10b981'}`,
                color: feedback.type === 'error' ? '#f87171' : '#34d399',
                padding: '8px 12px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                marginBottom: '1rem'
              }}>
                {feedback.msg}
              </div>
            )}

            {/* Main view swap: if active job exists vs start job */}
            {activeTx ? (
              /* Active job tracking layout */
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexGrow: 1,
                gap: '1.5rem',
                textAlign: 'center'
              }}>
                <div style={{
                  padding: '6px 12px',
                  background: 'hsla(var(--success), 0.12)',
                  border: '1px solid hsla(var(--success), 0.2)',
                  borderRadius: '50px',
                  fontSize: '0.7rem',
                  color: 'hsl(var(--success))',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  animation: 'pulse 2s infinite',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'currentColor' }}></span>
                  LABOUR JOB RUNNING
                </div>

                <div>
                  <h3 style={{ fontSize: '1.8rem', fontFamily: 'Outfit', color: 'white' }}>{activeTx.sales_order_id}</h3>
                  <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>
                    Category: {categories.find(c => c.id === activeTx.labour_category_id)?.name || activeTx.labour_category_id}
                  </p>
                </div>

                {/* Clock face ticker */}
                <div style={{
                  width: '180px',
                  height: '180px',
                  borderRadius: '50%',
                  border: '4px solid #1f2937',
                  borderTopColor: 'hsl(var(--primary))',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
                  background: '#0c0f17'
                }}>
                  <span style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'monospace', letterSpacing: '1px' }}>
                    {elapsedText}
                  </span>
                  <span style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', marginTop: '4px' }}>
                    Active Duration
                  </span>
                </div>

                <div style={{ width: '100%', textAlign: 'left', background: '#111827', padding: '12px', borderRadius: '8px', border: '1px solid #1f2937' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '6px' }}>
                    <span style={{ color: '#9ca3af' }}>Personnel Deployed:</span>
                    <span style={{ fontWeight: 600 }}>{activeTx.personnel_count} workers</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                    <span style={{ color: '#9ca3af' }}>Work Center:</span>
                    <span style={{ fontWeight: 600 }}>{activeTx.work_center_id || 'Not Configured'}</span>
                  </div>
                </div>

                {/* Stop Form */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                    placeholder="Closing remarks / details"
                    value={stopRemarks}
                    onChange={(e) => setStopRemarks(e.target.value)}
                  />
                  <button 
                    className="btn-danger" 
                    style={{ width: '100%', padding: '0.75rem', fontWeight: 700 }}
                    onClick={handleStopJob}
                  >
                    <Square size={16} fill="white" /> STOP LABOR JOB
                  </button>
                </div>
              </div>
            ) : (
              /* Start job tracking form */
              <form onSubmit={handleStartJob} style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                
                {/* Simulated Scan Row */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '1rem', background: '#111827', padding: '8px', borderRadius: '8px', border: '1px solid #1f2937', alignItems: 'center' }}>
                  <QrCode size={20} style={{ color: 'hsl(var(--primary))' }} />
                  <div style={{ flexGrow: 1 }}>
                    <p style={{ fontSize: '0.7rem', fontWeight: 600 }}>Floor Barcode Scanner</p>
                    <p style={{ fontSize: '0.6rem', color: '#9ca3af' }}>Scan job ticket for quick entry</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 8px', fontSize: '0.7rem', height: '28px' }}
                    onClick={simulateQrScan}
                    disabled={scanning}
                  >
                    {scanning ? 'Reading...' : 'Scan'}
                  </button>
                </div>

                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.75rem' }}>Select Sales Order *</label>
                  <select
                    className="form-control"
                    style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                    value={soId}
                    onChange={(e) => setSoId(e.target.value)}
                    required
                  >
                    {salesOrders.filter(so => so.status !== 'Completed').map(so => (
                      <option key={so.id} value={so.id}>{so.id} - {so.customer_name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.75rem' }}>Labour Category *</label>
                  <select
                    className="form-control"
                    style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                    value={catId}
                    onChange={(e) => setCatId(e.target.value)}
                    required
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name} (₹{c.hourly_rate}/hr)</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.75rem' }}>Personnel Count (Workers) *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ width: '32px', height: '32px', padding: 0 }}
                      onClick={() => setPersonnel(Math.max(1, personnel - 1))}
                    >
                      -
                    </button>
                    <span style={{ width: '30px', textAlign: 'center', fontWeight: 'bold' }}>{personnel}</span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ width: '32px', height: '32px', padding: 0 }}
                      onClick={() => setPersonnel(personnel + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '8px', marginBottom: '0.75rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem' }}>Department</label>
                    <select
                      className="form-control"
                      style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                      value={deptId}
                      onChange={(e) => setDeptId(e.target.value)}
                    >
                      {departments.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.75rem' }}>Work Center</label>
                    <select
                      className="form-control"
                      style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                      value={wcId}
                      onChange={(e) => setWcId(e.target.value)}
                    >
                      {workCenters.map(w => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.75rem' }}>Activity Description</label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ background: '#1f2937', borderColor: '#374151', fontSize: '0.8rem', padding: '6px 10px' }}
                    placeholder="e.g. Arc Welding joint A"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{ width: '100%', padding: '0.75rem', fontWeight: 700, marginTop: 'auto', gap: '8px' }}
                >
                  <Play size={16} fill="white" /> START LABOR JOB
                </button>
              </form>
            )}

            {/* Bottom active log list preview */}
            <div style={{ marginTop: '1.2rem', paddingTop: '8px', borderTop: '1px solid #1f2937' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', color: '#9ca3af', marginBottom: '6px' }}>
                <span>RECENT TRACKED RUNS</span>
                <span>Active Supervisor: {user.name}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '72px', overflowY: 'auto' }}>
                {transactions
                  .filter(tx => tx.stop_time)
                  .slice(0, 2)
                  .map(tx => (
                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', background: '#111827', padding: '4px 8px', borderRadius: '4px' }}>
                      <span>{tx.sales_order_id} ({categories.find(c => c.id === tx.labour_category_id)?.name || tx.labour_category_id})</span>
                      <span style={{ color: 'hsl(var(--success))', fontWeight: 600 }}>₹{Math.round(tx.labour_cost)}</span>
                    </div>
                  ))}
              </div>
            </div>

          </div>

          {/* Android Home navigation bar */}
          <div style={{
            height: '24px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10
          }}>
            <div style={{
              width: '100px',
              height: '4px',
              background: '#4b5563',
              borderRadius: '2px',
              marginBottom: '8px'
            }}></div>
          </div>
        </div>
      </section>
    </div>
  );
}
