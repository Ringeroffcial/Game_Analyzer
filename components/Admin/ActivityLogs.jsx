import React, { useState, useEffect } from 'react';

const ActivityLogs = ({ token }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/admin/logs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setLogs(data.data || sampleLogs);
    } catch (error) {
      console.error('Error fetching logs:', error);
      // Sample data for demonstration
      setLogs(sampleLogs);
    } finally {
      setLoading(false);
    }
  };

  const getLogIcon = (type) => {
    switch(type) {
      case 'user_created': return '👤';
      case 'user_deleted': return '🗑️';
      case 'user_updated': return '✏️';
      case 'match_created': return '⚽';
      case 'match_updated': return '📝';
      case 'team_created': return '🏆';
      case 'team_updated': return '🔄';
      case 'login': return '🔑';
      case 'logout': return '🚪';
      default: return '📌';
    }
  };

  const getLogColor = (type) => {
    if (type.includes('created')) return '#10b981';
    if (type.includes('deleted')) return '#ef4444';
    if (type.includes('updated')) return '#3b82f6';
    if (type.includes('login')) return '#8b5cf6';
    return '#64748b';
  };

  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.type !== filter) return false;
    if (dateRange.start && new Date(log.timestamp) < new Date(dateRange.start)) return false;
    if (dateRange.end && new Date(log.timestamp) > new Date(dateRange.end)) return false;
    return true;
  });

  if (loading) return <div className="loading">Loading activity logs...</div>;

  return (
    <div className="activity-logs">
      <div className="management-header">
        <h2>Activity Logs</h2>
        <div className="log-filters">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All Activities</option>
            <option value="user_created">User Created</option>
            <option value="user_deleted">User Deleted</option>
            <option value="user_updated">User Updated</option>
            <option value="match_created">Match Created</option>
            <option value="match_updated">Match Updated</option>
            <option value="team_created">Team Created</option>
            <option value="team_updated">Team Updated</option>
            <option value="login">Login</option>
          </select>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            placeholder="Start Date"
          />
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            placeholder="End Date"
          />
          <button className="btn-refresh" onClick={fetchLogs}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="logs-stats">
        <div className="stat-card-mini">
          <span>📊 Total Activities</span>
          <strong>{filteredLogs.length}</strong>
        </div>
        <div className="stat-card-mini">
          <span>👤 User Actions</span>
          <strong>{filteredLogs.filter(l => l.type.includes('user')).length}</strong>
        </div>
        <div className="stat-card-mini">
          <span>⚽ Match Actions</span>
          <strong>{filteredLogs.filter(l => l.type.includes('match')).length}</strong>
        </div>
        <div className="stat-card-mini">
          <span>🏆 Team Actions</span>
          <strong>{filteredLogs.filter(l => l.type.includes('team')).length}</strong>
        </div>
      </div>

      <div className="logs-table">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Type</th>
              <th>Action</th>
              <th>User</th>
              <th>Details</th>
              <th>IP Address</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log, index) => (
              <tr key={index}>
                <td className="log-time">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td>
                  <span className="log-type" style={{ background: `${getLogColor(log.type)}20`, color: getLogColor(log.type) }}>
                    {log.type.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </td>
                <td className="log-action">
                  <span className="log-icon">{getLogIcon(log.type)}</span>
                  {log.action}
                </td>
                <td>
                  <div className="log-user">
                    <strong>{log.username || 'System'}</strong>
                    <small>{log.user_email}</small>
                  </div>
                </td>
                <td className="log-details">
                  <details>
                    <summary>View Details</summary>
                    <pre>{JSON.stringify(log.details, null, 2)}</pre>
                  </details>
                </td>
                <td className="log-ip">{log.ip_address || '127.0.0.1'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredLogs.length === 0 && (
        <div className="empty-state">
          <p>📭 No activity logs found for the selected filters</p>
        </div>
      )}
    </div>
  );
};

// Sample logs for demonstration
const sampleLogs = [
  {
    type: 'user_created',
    action: 'New user registered',
    username: 'john_doe',
    user_email: 'john@example.com',
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    details: { role: 'fan', method: 'email_signup' },
    ip_address: '192.168.1.1'
  },
  {
    type: 'match_created',
    action: 'New match scheduled',
    username: 'admin',
    user_email: 'admin@sportslive.com',
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    details: { home_team: 'Eagles FC', away_team: 'Tigers FC', stadium: 'City Stadium' },
    ip_address: '192.168.1.100'
  },
  {
    type: 'login',
    action: 'User logged in',
    username: 'admin',
    user_email: 'admin@sportslive.com',
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    details: { device: 'Chrome on Windows' },
    ip_address: '192.168.1.100'
  },
  {
    type: 'match_updated',
    action: 'Match score updated',
    username: 'admin',
    user_email: 'admin@sportslive.com',
    timestamp: new Date(Date.now() - 1000 * 60 * 120),
    details: { match_id: 1, home_score: 2, away_score: 1 },
    ip_address: '192.168.1.100'
  },
  {
    type: 'team_created',
    action: 'New team added',
    username: 'admin',
    user_email: 'admin@sportslive.com',
    timestamp: new Date(Date.now() - 1000 * 60 * 180),
    details: { team_name: 'United FC', city: 'London' },
    ip_address: '192.168.1.100'
  }
];

export default ActivityLogs;