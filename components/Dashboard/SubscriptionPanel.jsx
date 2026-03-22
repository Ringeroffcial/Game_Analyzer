import React, { useState, useEffect } from 'react';

const SubscriptionPanel = ({ teams, matches, onSubscribe }) => {
  const [selectedTeam, setSelectedTeam] = useState('');
  const [selectedMatch, setSelectedMatch] = useState('');
  const [subscriptions, setSubscriptions] = useState([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('subscriptions') || '[]');
    setSubscriptions(saved);
  }, []);

  const handleSubscribe = () => {
    if (selectedTeam) {
      onSubscribe({ type: 'team', id: selectedTeam });
      setSelectedTeam('');
    } else if (selectedMatch) {
      onSubscribe({ type: 'match', id: selectedMatch });
      setSelectedMatch('');
    }
  };

  const getTeamName = (id) => {
    const team = teams.find(t => t.team_id === id);
    return team?.team_name || id;
  };

  const getMatchName = (id) => {
    const match = matches.find(m => m.match_id === id);
    return match ? `${match.home_team} vs ${match.away_team}` : id;
  };

  return (
    <div className="subscription-panel">
      <h3>🎯 Subscribe to Updates</h3>
      <p style={{ color: 'var(--gray)', marginBottom: '24px', fontSize: '14px' }}>
        Get instant notifications for your favorite teams and matches
      </p>
      
      <div className="form-group">
        <label>🏆 Select Team</label>
        <select value={selectedTeam} onChange={e => setSelectedTeam(e.target.value)}>
          <option value="">-- Choose a team --</option>
          {teams.map(team => (
            <option key={team.team_id} value={team.team_id}>
              {team.team_name}
            </option>
          ))}
        </select>
      </div>
      
      <div className="form-group">
        <label>⚽ Select Match</label>
        <select value={selectedMatch} onChange={e => setSelectedMatch(e.target.value)}>
          <option value="">-- Choose a match --</option>
          {matches.map(match => (
            <option key={match.match_id} value={match.match_id}>
              {match.home_team} vs {match.away_team} - {match.status}
            </option>
          ))}
        </select>
      </div>
      
      <button className="subscribe-btn" onClick={handleSubscribe}>
        🔔 Subscribe Now
      </button>
      
      {subscriptions.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <h4 style={{ marginBottom: '16px' }}>Your Subscriptions</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {subscriptions.map((sub, idx) => (
              <div key={idx} style={{
                padding: '10px',
                background: 'var(--bg-light)',
                borderRadius: '8px',
                fontSize: '13px'
              }}>
                {sub.type === 'team' ? '🏆' : '⚽'} {sub.type === 'team' ? getTeamName(sub.id) : getMatchName(sub.id)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionPanel;