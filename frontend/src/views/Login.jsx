import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext.jsx';
import { ShieldAlert, LogIn, Key, User } from 'lucide-react';

export default function Login() {
  const { loginUser, loading, isApiConnected } = useAppContext();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const res = await loginUser(username, password);
    if (!res.success) {
      setError(res.error || 'Authentication failed. Please check your credentials.');
    }
  };

  const triggerQuickLogin = async (userRole) => {
    let u = 'admin';
    let p = 'admin123';
    
    if (userRole === 'Supervisor') {
      u = 'supervisor';
      p = 'super123';
    } else if (userRole === 'Management') {
      u = 'management';
      p = 'mgmt123';
    }

    setError('');
    const res = await loginUser(u, p);
    if (!res.success) {
      setError(res.error || 'Quick login failed.');
    }
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      width: '100vw',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(circle at top right, hsla(196, 90%, 45%, 0.08), transparent 35%), radial-gradient(circle at bottom left, hsla(260, 85%, 65%, 0.08), transparent 35%), hsl(220, 20%, 6%)',
      padding: '1.5rem'
    }}>
      <div style={{
        maxWidth: '440px',
        width: '100%',
        background: 'hsl(var(--bg-surface-glass))',
        backdropFilter: 'var(--glass-filter)',
        WebkitBackdropFilter: 'var(--glass-filter)',
        border: '1px solid hsl(var(--border-color))',
        borderRadius: 'var(--radius-lg)',
        padding: '2.5rem',
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Brand/System Title */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>⚙️</div>
          <h2 style={{ fontSize: '1.5rem', color: 'white', fontFamily: 'Outfit' }}>ShopFloor Tracking</h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginTop: '4px' }}>
            Labour Costing & Productivity System
          </p>
        </div>

        {error && (
          <div style={{
            background: 'hsla(var(--danger), 0.12)',
            border: '1px solid hsla(var(--danger), 0.2)',
            borderRadius: '6px',
            padding: '10px 14px',
            color: 'hsl(var(--danger))',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '1.5rem'
          }}>
            <ShieldAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Key size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
              <input
                type="password"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', padding: '0.75rem', marginTop: '1rem' }}
            disabled={loading}
          >
            {loading ? (
              <div className="loading-spinner"></div>
            ) : (
              <>
                <LogIn size={18} /> Sign In
              </>
            )}
          </button>
        </form>

        <div style={{
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid hsl(var(--border-color))',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
            Quick Sandbox Logins
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button 
              className="btn-secondary" 
              style={{ fontSize: '0.8rem', width: '100%', justifyContent: 'space-between' }}
              onClick={() => triggerQuickLogin('Admin')}
              disabled={loading}
            >
              <span>🔑 Admin Console</span>
              <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>admin / admin123</span>
            </button>
            <button 
              className="btn-secondary" 
              style={{ fontSize: '0.8rem', width: '100%', justifyContent: 'space-between' }}
              onClick={() => triggerQuickLogin('Supervisor')}
              disabled={loading}
            >
              <span>👷 Supervisor Mobile View</span>
              <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>supervisor / super123</span>
            </button>
            <button 
              className="btn-secondary" 
              style={{ fontSize: '0.8rem', width: '100%', justifyContent: 'space-between' }}
              onClick={() => triggerQuickLogin('Management')}
              disabled={loading}
            >
              <span>📈 Executive Management</span>
              <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))' }}>management / mgmt123</span>
            </button>
          </div>
          {!isApiConnected && (
            <p style={{ marginTop: '1rem', fontSize: '0.7rem', color: 'hsl(var(--warning))' }}>
              ⚠️ Running in offline standalone sandbox. Database updates will persist to browser local storage.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
