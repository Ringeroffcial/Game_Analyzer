import React, { useState } from 'react';
import EventList from './EventList';

const MatchCard = ({ match, onSubscribe }) => {
  const [showEvents, setShowEvents] = useState(false);
  
  const getStatusBadge = (status) => {
    const statusMap = {
      'live': { text: '🔴 LIVE', class: 'live-badge' },
      'in_progress': { text: '⚡ IN PROGRESS', class: 'live-badge' },
      'finished': { text: '✅ FINISHED', class: '' },
      'upcoming': { text: '⏰ UPCOMING', class: '' },
      'halftime': { text: '⏸️ HALF TIME', class: '' }
    };
    const info = statusMap[status?.toLowerCase()] || { text: status || 'SCHEDULED', class: '' };
    return <span className={`match-status ${info.class}`}>{info.text}</span>;
  };

  return (
    <div className="match-card">
      <div className="match-header">
        <div className="match-teams">
          {match.home_team} vs {match.away_team}
        </div>
        {getStatusBadge(match.status)}
      </div>
      
      <div className="match-score">
        <div className="score-team">
          <span>{match.home_team}</span>
          <div className="score-value">{match.home_score || 0}</div>
        </div>
        <div className="score-team">
          <span>{match.away_team}</span>
          <div className="score-value">{match.away_score || 0}</div>
        </div>
      </div>
      
      <div className="match-details">
        <div className="match-info">
          <span>🏟️ {match.stadium || 'TBD'}</span>
          <span>📅 {match.date || new Date().toLocaleDateString()}</span>
        </div>
        
        {match.lastUpdated && (
          <div className="match-info">
            <span>🕐 Last update: {match.lastUpdated}</span>
          </div>
        )}
        
        <button 
          onClick={() => setShowEvents(!showEvents)}
          style={{
            width: '100%',
            padding: '8px',
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            cursor: 'pointer',
            marginTop: '12px',
            fontSize: '12px',
            color: 'var(--gray)'
          }}
        >
          {showEvents ? '📋 Hide Events' : '📋 Show Match Events'}
        </button>
        
        {showEvents && (
          <EventList events={match.events || []} />
        )}
        
        {match.status === 'live' && (
          <button 
            onClick={onSubscribe}
            style={{
              width: '100%',
              padding: '10px',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              marginTop: '16px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px'
            }}
          >
            🔔 Subscribe to this match
          </button>
        )}
      </div>
    </div>
  );
};

export default MatchCard;