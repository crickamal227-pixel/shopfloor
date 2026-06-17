import React, { useState, useEffect } from 'react';
import { AppProvider, useAppContext } from './context/AppContext.jsx';
import Login from './views/Login.jsx';
import ManagementDashboard from './views/ManagementDashboard.jsx';
import AdminMasters from './views/AdminMasters.jsx';
import SupervisorMobileSimulator from './views/SupervisorMobileSimulator.jsx';
import ReportsExplorer from './views/ReportsExplorer.jsx';
import { 
  LayoutDashboard, 
  Settings, 
  Smartphone, 
  FileText, 
  History, 
  LogOut, 
  ShieldCheck, 
  Wifi, 
  WifiOff 
} from 'lucide-react';

function AppContent() {
  const { 
    token, 
    user, 
    simRole, 
    setSimRole, 
    logoutUser, 
    isApiConnected, 
    offlineQueue 
  } = useAppContext();
  
  const [activeView, setActiveView] = useState('dashboard');

  // Change default active view when switching roles to match their main dashboard
  useEffect(() => {
    if (simRole === 'Supervisor') {
      setActiveView('mobile-simulator');
    } else {
      setActiveView('dashboard');
    }
  }, [simRole]);

  if (!token) {
    return <Login />;
  }

  // Define Navigation based on Simulated Role
  const getNavLinks = () => {
    const links = [];
    
    if (simRole === 'Admin' || simRole === 'Management') {
      links.push({ id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> });
    }
    
    if (simRole === 'Admin') {
      links.push({ id: 'masters', label: 'Master Configs', icon: <Settings size={18} /> });
    }
    
    if (simRole === 'Supervisor' || simRole === 'Admin') {
      links.push({ id: 'mobile-simulator', label: 'Supervisor App', icon: <Smartphone size={18} /> });
    }
    
    if (simRole === 'Admin' || simRole === 'Management') {
      links.push({ id: 'reports', label: 'Reports Explorer', icon: <FileText size={18} /> });
    }

    return links;
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <ManagementDashboard />;
      case 'masters':
        return <AdminMasters />;
      case 'mobile-simulator':
        return <SupervisorMobileSimulator />;
      case 'reports':
        return <ReportsExplorer />;
      default:
        return <ManagementDashboard />;
    }
  };

  return (
    <div className="app-container">
      {/* Navigation Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">⚙️</div>
          <div>
            <h2>ShopFloor</h2>
            <p style={{fontSize: '0.7rem', color: 'hsl(var(--text-muted))'}}>Labour Tracking</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {getNavLinks().map(link => (
            <a
              key={link.id}
              className={`sidebar-link ${activeView === link.id ? 'active' : ''}`}
              onClick={() => setActiveView(link.id)}
            >
              {link.icon}
              <span>{link.label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="user-avatar">
              {user.name ? user.name.charAt(0) : 'U'}
            </div>
            <div className="user-info">
              <h4>{user.name || 'User'}</h4>
              <p>{user.role} (Actual)</p>
            </div>
          </div>
          <a className="sidebar-link" onClick={logoutUser} style={{marginTop: '10px', color: 'hsl(var(--danger))'}}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </a>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="main-content">
        <header className="header-container">
          <div className="header-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h1>Real-Time Labour Costing</h1>
              {isApiConnected ? (
                <span className="badge badge-success" style={{ gap: '4px', fontSize: '0.7rem' }}>
                  <Wifi size={12} /> Connected
                </span>
              ) : (
                <span className="badge badge-warning" style={{ gap: '4px', fontSize: '0.7rem' }}>
                  <WifiOff size={12} /> Standalone Mode
                </span>
              )}
              {offlineQueue.length > 0 && (
                <span className="badge badge-danger" style={{ fontSize: '0.7rem' }}>
                  {offlineQueue.length} Unsynced
                </span>
              )}
            </div>
            <p>Manufacturing Floor Resource Utilization & Tracking System</p>
          </div>

          {/* Simulation controller */}
          <div className="sim-controls">
            <span className="sim-label">Simulate Role:</span>
            <select 
              className="sim-select" 
              value={simRole} 
              onChange={(e) => setSimRole(e.target.value)}
            >
              <option value="Admin">Administrator</option>
              <option value="Supervisor">Supervisor (Mobile)</option>
              <option value="Management">Executive Management</option>
            </select>
          </div>
        </header>

        {/* View render container */}
        <div className="view-container">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
