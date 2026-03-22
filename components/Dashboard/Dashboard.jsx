import React, { useEffect, useState, useContext, useCallback } from 'react';
import Sidebar from './Sidebar';
import UserPanel from './UserPanel';
import MatchCard from './MatchCard';
import SubscriptionPanel from './SubscriptionPanel';
import { AuthContext } from '../../Context/AuthContext';
import "./Dashboard.css";

const Dashboard = () => {
  const { user, socket } = useContext(AuthContext);
  const [active, setActive] = useState(() => {
    return localStorage.getItem("dashboardActiveTab") || "dashboard";
  });
  const [matches, setMatches] = useState(() => {
    const savedMatches = localStorage.getItem("matches");
    return savedMatches ? JSON.parse(savedMatches) : [];
  });
  const [teams, setTeams] = useState(() => {
    const savedTeams = localStorage.getItem("teams");
    return savedTeams ? JSON.parse(savedTeams) : [];
  });
  const [notification, setNotification] = useState(null);
  const [stats, setStats] = useState({
    totalMatches: 0,
    liveMatches: 0,
    totalTeams: 0,
    activeSubscriptions: 0
  });

  // Show toast notification
  const showNotification = useCallback((message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  // Update statistics
  useEffect(() => {
    setStats({
      totalMatches: matches.length,
      liveMatches: matches.filter(m => m.status === 'live' || m.status === 'in_progress').length,
      totalTeams: teams.length,
      activeSubscriptions: JSON.parse(localStorage.getItem('subscriptions') || '[]').length
    });
  }, [matches, teams]);

  // Save active tab
  useEffect(() => {
    localStorage.setItem("dashboardActiveTab", active);
  }, [active]);

  // Save matches and teams
  useEffect(() => {
    localStorage.setItem("matches", JSON.stringify(matches));
  }, [matches]);

  useEffect(() => {
    localStorage.setItem("teams", JSON.stringify(teams));
  }, [teams]);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    socket.emit('getMatches');
    socket.emit('getTeams');

    const handleMatchesData = (data) => {
      setMatches(data);
      showNotification('Matches data updated!', 'success');
    };
    
    const handleTeamsData = (data) => setTeams(data);
    
    const handleScoreUpdate = (update) => {
      setMatches((prev) =>
        prev.map((match) =>
          match.match_id === update.match_id 
            ? { ...match, ...update, lastUpdated: new Date().toLocaleTimeString() } 
            : match
        )
      );
      showNotification(`Score updated! ${update.home_score} - ${update.away_score}`, 'info');
    };

    socket.on('matchesData', handleMatchesData);
    socket.on('teamsData', handleTeamsData);
    socket.on('scoreUpdate', handleScoreUpdate);

    return () => {
      socket.off('matchesData', handleMatchesData);
      socket.off('teamsData', handleTeamsData);
      socket.off('scoreUpdate', handleScoreUpdate);
    };
  }, [socket, showNotification]);

  const handleSubscribe = useCallback(({ type, id }) => {
    if (!socket) return;
    
    // Get existing subscriptions
    const subscriptions = JSON.parse(localStorage.getItem('subscriptions') || '[]');
    const newSubscription = { type, id, timestamp: new Date().toISOString() };
    
    // Check if already subscribed
    const exists = subscriptions.some(sub => sub.type === type && sub.id === id);
    
    if (!exists) {
      subscriptions.push(newSubscription);
      localStorage.setItem('subscriptions', JSON.stringify(subscriptions));
      socket.emit('subscribe', { type, id });
      
      // Find name for better notification
      let name = id;
      if (type === 'team') {
        const team = teams.find(t => t.team_id === id);
        name = team?.team_name || id;
      } else if (type === 'match') {
        const match = matches.find(m => m.match_id === id);
        name = match ? `${match.home_team} vs ${match.away_team}` : id;
      }
      
      showNotification(`✓ Subscribed to ${type}: ${name}`, 'success');
      setStats(prev => ({ ...prev, activeSubscriptions: subscriptions.length }));
    } else {
      showNotification(`Already subscribed to this ${type}!`, 'warning');
    }
  }, [socket, teams, matches, showNotification]);

  // Stats cards data
  const statsCards = [
    { title: 'Total Matches', value: stats.totalMatches, icon: '⚽', color: '#3b82f6' },
    { title: 'Live Now', value: stats.liveMatches, icon: '🔴', color: '#ef4444' },
    { title: 'Teams', value: stats.totalTeams, icon: '🏆', color: '#10b981' },
    { title: 'Subscriptions', value: stats.activeSubscriptions, icon: '🔔', color: '#8b5cf6' }
  ];

  return (
    <div className="dashboard-container">
      <Sidebar active={active} setActive={setActive} />

      <div className="dashboard-main">
        {active === 'dashboard' && (
          <>
            <div className="page-header">
              <h1>Live Sports Dashboard</h1>
              <p>Real-time scores, live updates, and match insights</p>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
              {statsCards.map((stat, idx) => (
                <div key={idx} className="stat-card">
                  <div className="stat-info">
                    <h3>{stat.title}</h3>
                    <div className="stat-number">{stat.value}</div>
                  </div>
                  <div className="stat-icon" style={{ color: stat.color }}>
                    {stat.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* Matches Section */}
            <div className="matches-container">
              {matches.length > 0 ? (
                matches.map((match) => (
                  <MatchCard 
                    key={match.match_id} 
                    match={match} 
                    onSubscribe={() => handleSubscribe({ type: 'match', id: match.match_id })}
                  />
                ))
              ) : (
                <div className="empty-state">
                  <p>🎯 No live matches available at the moment</p>
                  <p style={{ fontSize: '14px', marginTop: '8px' }}>Check back soon for exciting sports action!</p>
                </div>
              )}
            </div>
          </>
        )}

        {active === 'subscriptions' && (
          <>
            <div className="page-header">
              <h1>Manage Subscriptions</h1>
              <p>Subscribe to your favorite teams and matches for real-time updates</p>
            </div>
            <SubscriptionPanel
              teams={teams}
              matches={matches}
              onSubscribe={handleSubscribe}
            />
          </>
        )}
      </div>

      <div className="user-sidebar">
        <UserPanel user={user} />
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className="toast-notification" style={{
          background: notification.type === 'success' ? '#10b981' : 
                      notification.type === 'warning' ? '#f59e0b' : '#3b82f6'
        }}>
          {notification.message}
        </div>
      )}
    </div>
  );
};

export default Dashboard;