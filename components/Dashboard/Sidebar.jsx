import React from 'react';

const Sidebar = ({ active, setActive }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'subscriptions', label: 'Subscriptions', icon: '🔔' },
    { id: 'favorites', label: 'Favorites', icon: '⭐' },
    { id: 'stats', label: 'Statistics', icon: '📈' }
  ];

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