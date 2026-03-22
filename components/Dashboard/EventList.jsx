import React from 'react';

const EventList = ({ events }) => {
  const getEventIcon = (type) => {
    const icons = {
      'goal': '⚽',
      'yellow_card': '🟨',
      'red_card': '🟥',
      'substitution': '🔄',
      'penalty': '🎯',
      'own_goal': '😅'
    };
    return icons[type?.toLowerCase()] || '📌';
  };

  if (!events || !events.length) {
    return (
      <div className="event-list" style={{ textAlign: 'center', padding: '20px', color: 'var(--gray)' }}>
        <p>No events recorded yet</p>
      </div>
    );
  }

  return (
    <ul className="event-list">
      {events.map((event, index) => (
        <li key={index}>
          <span className="event-minute">{getEventIcon(event.event_type)} {event.event_minute}'</span>
          <span className="event-type">{event.event_type?.toUpperCase()}</span>
          <span className="event-player">{event.player_name || 'Player'}</span>
          {event.assist && <span className="event-assist">(assist: {event.assist})</span>}
        </li>
      ))}
    </ul>
  );
};

export default EventList;