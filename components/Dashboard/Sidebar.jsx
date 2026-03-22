import React, { useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Sidebar = ({ active, setActive }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate(); // Fixed: capitalize Navigate to navigate

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'subscriptions', label: 'Subscriptions', icon: '🔔' },
    { id: 'favorites', label: 'Favorites', icon: '⭐' },
    { id: 'stats', label: 'Statistics', icon: '📈' },
  ];

  // Logout the user - Fixed function
  const handleLogout = () => {
    logout();
    navigate('/login'); // Fixed: navigate instead of Navigate
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">🏆</div>
          <div>
            <h2>SportsLive</h2>
            <p>Real-time sports hub</p>
          </div>
        </div>
      </div>
      
      <div className="nav-menu">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${active === item.id ? 'active' : ''}`}
            onClick={() => setActive(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      
      {/* User Info Section */}
      {user && (
        <div className="user-info" style={{ 
          padding: '16px', 
          margin: '16px', 
          background: 'rgba(255,255,255,0.1)', 
          borderRadius: '12px',
          borderBottom: '1px solid rgba(255,255,255,0.1)'
        }}>
          <div style={{ fontSize: '12px', color: 'var(--gray-light)' }}>
            Logged in as
          </div>
          <div style={{ fontWeight: '600', marginTop: '4px' }}>
            {user.username || user.email}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--gray-light)', marginTop: '4px' }}>
            {user.role || 'fan'}
          </div>
        </div>
      )}
      
      <div className='Logout-btn' style={{ padding: '16px', marginTop: 'auto' }}>
        <button
          onClick={handleLogout} // Fixed: added parentheses to call the function
          className='logout-button'
          style={{
            width: '100%',
            padding: '12px',
            background: 'rgba(239, 68, 68, 0.2)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '10px',
            color: '#ef4444',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            fontSize: '14px'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(239, 68, 68, 0.3)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'rgba(239, 68, 68, 0.2)';
          }}
        >
          🚪 Logout
        </button>
      </div>
      
      <div style={{ padding: '24px', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 'auto' }}>
        <div style={{ fontSize: '12px', color: 'var(--gray-light)', textAlign: 'center' }}>
          <p>Live updates every 30s</p>
          <p style={{ marginTop: '8px' }}>v2.0.0</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;