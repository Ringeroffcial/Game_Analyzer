import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import './AdminDashboard.css';

// Import sub-components
import AdminStats from './AdminStats';
import UserManagement from './UserManagement';
import MatchManagement from './MatchManagement';
import TeamManagement from './TeamManagement';
import SystemSettings from './SystemSettings';
import ActivityLogs from './ActivityLogs';

const AdminDashboard = () => {
  const { user, token } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalMatches: 0,
    liveMatches: 0,
    totalTeams: 0,
    activeSubscriptions: 0
  });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      // Fetch users count
      const usersRes = await fetch('http://localhost:3000/api/getallusers', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const usersData = await usersRes.json();
      
      // You'll need to add these endpoints in your backend
      const matchesRes = await fetch('http://localhost:3000/api/matches', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const matchesData = await matchesRes.json();
      
      const teamsRes = await fetch('http://localhost:3000/api/teams', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const teamsData = await teamsRes.json();

      setStats({
        totalUsers: usersData.data?.length || 0,
        totalMatches: matchesData.data?.length || 0,
        liveMatches: matchesData.data?.filter(m => m.status === 'live').length || 0,
        totalTeams: teamsData.data?.length || 0,
        activeSubscriptions: 0 // You'll need to calculate this
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'User Management', icon: '👥' },
    { id: 'matches', label: 'Match Management', icon: '⚽' },
    { id: 'teams', label: 'Team Management', icon: '🏆' },
    { id: 'logs', label: 'Activity Logs', icon: '📝' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="spinner"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <div className="admin-sidebar">
        <div className="admin-logo">
          <h2>🏆 SportsLive</h2>
          <p>Admin Panel</p>
        </div>
        
        <div className="admin-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`admin-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="nav-icon">{tab.icon}</span>
                  <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="admin-info">
          <div className="admin-avatar">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="admin-details">
            <p className="admin-name">{user?.username || 'Admin'}</p>
            <p className="admin-role">Administrator</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main">
        <div className="admin-header">
          <h1>{tabs.find(t => t.id === activeTab)?.label}</h1>
          <div className="admin-actions">
            <button className="btn-refresh" onClick={fetchDashboardStats}>
              🔄 Refresh
            </button>
          </div>
        </div>

        <div className="admin-content">
          {activeTab === 'overview' && (
            <AdminStats stats={stats} />
          )}
          {activeTab === 'users' && (
            <UserManagement token={token} />
          )}
          {activeTab === 'matches' && (
            <MatchManagement token={token} />
          )}
          {activeTab === 'teams' && (
            <TeamManagement token={token} />
          )}
          {activeTab === 'logs' && (
            <ActivityLogs token={token} />
          )}
          {activeTab === 'settings' && (
            <SystemSettings token={token} />
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;