import React from 'react';

const AdminStats = ({ stats }) => {
  const statCards = [
    { title: 'Total Users', value: stats.totalUsers, icon: '👥', color: '#3b82f6', change: '+12%' },
    { title: 'Total Matches', value: stats.totalMatches, icon: '⚽', color: '#10b981', change: '+5%' },
    { title: 'Live Matches', value: stats.liveMatches, icon: '🔴', color: '#ef4444', change: 'Now' },
    { title: 'Total Teams', value: stats.totalTeams, icon: '🏆', color: '#8b5cf6', change: '+2%' },
    { title: 'Active Subs', value: stats.activeSubscriptions, icon: '🔔', color: '#f59e0b', change: '+8%' },
    { title: 'System Health', value: '98%', icon: '💚', color: '#10b981', change: 'Excellent' }
  ];

  return (
    <div className="admin-stats">
      <div className="stats-grid">
        {statCards.map((stat, idx) => (
          <div key={idx} className="stat-card" style={{ borderTopColor: stat.color }}>
            <div className="stat-header">
              <span className="stat-icon">{stat.icon}</span>
              <span className="stat-change" style={{ color: stat.color }}>
                {stat.change}
              </span>
            </div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-title">{stat.title}</div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="recent-activity">
        <h3>Recent Activity</h3>
        <div className="activity-list">
          <div className="activity-item">
            <span className="activity-icon">👤</span>
            <div className="activity-details">
              <p>New user registered: john_doe</p>
              <small>2 minutes ago</small>
            </div>
          </div>
          <div className="activity-item">
            <span className="activity-icon">⚽</span>
            <div className="activity-details">
              <p>Match updated: Team A vs Team B</p>
              <small>1 hour ago</small>
            </div>
          </div>
          <div className="activity-item">
            <span className="activity-icon">🏆</span>
            <div className="activity-details">
              <p>New team added: Eagles FC</p>
              <small>3 hours ago</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStats;