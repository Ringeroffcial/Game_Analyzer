import React, { useState, useEffect } from 'react';

const UserPanel = ({ user }) => {
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  return (
    <div className="user-panel">
      <div className="user-avatar">
        {user?.username?.[0]?.toUpperCase() || '👤'}
      </div>
      
      <h3>{greeting}, {user?.username || 'Sports Fan'}!</h3>
      <p>{user?.email || 'fan@sportslive.com'}</p>
      
      <div className="user-role">
        {user?.role === 'admin' ? '👑 Administrator' : '⚡ Premium Fan'}
      </div>
      
      <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <span style={{ fontSize: '13px', color: 'var(--gray)' }}>Notifications</span>
          <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary)' }}>ON</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '13px', color: 'var(--gray)' }}>Auto-refresh</span>
          <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--success)' }}>Live</span>
        </div>
      </div>
      
      <div style={{ marginTop: '24px' }}>
        <div className="stat-card" style={{ padding: '16px', textAlign: 'left' }}>
          <div style={{ fontSize: '12px', color: 'var(--gray)' }}>Today's matches</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '4px' }}>8</div>
        </div>
      </div>
    </div>
  );
};

export default UserPanel;