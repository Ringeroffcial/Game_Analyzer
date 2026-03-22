import React, { useState, useEffect } from 'react';

const MatchManagement = ({ token }) => {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMatch, setNewMatch] = useState({
    home_team: '',
    away_team: '',
    date: '',
    stadium: '',
    status: 'upcoming'
  });

  useEffect(() => {
    fetchMatches();
    fetchTeams();
  }, []);

  const fetchMatches = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/matches', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setMatches(data.data || []);
    } catch (error) {
      console.error('Error fetching matches:', error);
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/teams', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setTeams(data.data || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  };

  const handleCreateMatch = async (e) => {
    e.preventDefault();
    try {
      await fetch('http://localhost:3000/api/matches', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newMatch)
      });
      setShowCreateModal(false);
      fetchMatches();
    } catch (error) {
      console.error('Error creating match:', error);
    }
  };

  const handleUpdateScore = async (matchId, homeScore, awayScore) => {
    try {
      await fetch(`http://localhost:3000/api/matches/${matchId}/score`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ home_score: homeScore, away_score: awayScore })
      });
      fetchMatches();
    } catch (error) {
      console.error('Error updating score:', error);
    }
  };

  return (
    <div className="match-management">
      <div className="management-header">
        <h2>Match Management</h2>
        <button className="btn-add" onClick={() => setShowCreateModal(true)}>
          + Create Match
        </button>
      </div>

      <div className="matches-grid">
        {matches.map(match => (
          <div key={match.match_id} className="match-card-admin">
            <div className="match-header">
              <h3>{match.home_team} vs {match.away_team}</h3>
              <span className={`match-status ${match.status}`}>{match.status}</span>
            </div>
            <div className="match-score-admin">
              <input
                type="number"
                value={match.home_score || 0}
                onChange={(e) => handleUpdateScore(match.match_id, e.target.value, match.away_score)}
                className="score-input"
              />
              <span>-</span>
              <input
                type="number"
                value={match.away_score || 0}
                onChange={(e) => handleUpdateScore(match.match_id, match.home_score, e.target.value)}
                className="score-input"
              />
            </div>
            <div className="match-details">
              <p>🏟️ {match.stadium || 'TBD'}</p>
              <p>📅 {new Date(match.date).toLocaleString()}</p>
            </div>
            <div className="match-actions">
              <button className="btn-edit">✏️ Edit</button>
              <button className="btn-delete">🗑️ Delete</button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Match Modal */}
      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Create New Match</h3>
            <form onSubmit={handleCreateMatch}>
              <div className="form-group">
                <label>Home Team</label>
                <select
                  required
                  onChange={(e) => setNewMatch({ ...newMatch, home_team: e.target.value })}
                >
                  <option value="">Select Team</option>
                  {teams.map(team => (
                    <option key={team.team_id} value={team.team_name}>
                      {team.team_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Away Team</label>
                <select
                  required
                  onChange={(e) => setNewMatch({ ...newMatch, away_team: e.target.value })}
                >
                  <option value="">Select Team</option>
                  {teams.map(team => (
                    <option key={team.team_id} value={team.team_name}>
                      {team.team_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  onChange={(e) => setNewMatch({ ...newMatch, date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Stadium</label>
                <input
                  type="text"
                  placeholder="Stadium name"
                  onChange={(e) => setNewMatch({ ...newMatch, stadium: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit">Create Match</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchManagement;