import React, { useState, useEffect } from 'react';

const TeamManagement = ({ token }) => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [newTeam, setNewTeam] = useState({
    team_name: '',
    city: '',
    stadium: '',
    founded: '',
    logo_url: '',
    coach: ''
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/teams', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setTeams(data.data || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/api/teams', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newTeam)
      });
      
      if (response.ok) {
        setShowCreateModal(false);
        setNewTeam({
          team_name: '',
          city: '',
          stadium: '',
          founded: '',
          logo_url: '',
          coach: ''
        });
        fetchTeams();
      }
    } catch (error) {
      console.error('Error creating team:', error);
    }
  };

  const handleUpdateTeam = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:3000/api/teams/${selectedTeam.team_id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(selectedTeam)
      });
      
      if (response.ok) {
        setShowEditModal(false);
        fetchTeams();
      }
    } catch (error) {
      console.error('Error updating team:', error);
    }
  };

  const handleDeleteTeam = async (teamId, teamName) => {
    if (window.confirm(`Are you sure you want to delete team "${teamName}"?`)) {
      try {
        const response = await fetch(`http://localhost:3000/api/teams/${teamId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          fetchTeams();
        }
      } catch (error) {
        console.error('Error deleting team:', error);
      }
    }
  };

  const filteredTeams = teams.filter(team =>
    team.team_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="loading">Loading teams...</div>;

  return (
    <div className="team-management">
      <div className="management-header">
        <h2>Team Management</h2>
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search teams..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="btn-add" onClick={() => setShowCreateModal(true)}>
            + Add Team
          </button>
        </div>
      </div>

      <div className="teams-grid">
        {filteredTeams.map(team => (
          <div key={team.team_id} className="team-card">
            <div className="team-logo">
              {team.logo_url ? (
                <img src={team.logo_url} alt={team.team_name} />
              ) : (
                <div className="logo-placeholder">🏆</div>
              )}
            </div>
            <div className="team-info">
              <h3>{team.team_name}</h3>
              <p className="team-city">📍 {team.city || 'City TBD'}</p>
              <p className="team-stadium">🏟️ {team.stadium || 'Stadium TBD'}</p>
              <p className="team-coach">👨‍🏫 Coach: {team.coach || 'TBD'}</p>
              {team.founded && <p className="team-founded">📅 Founded: {team.founded}</p>}
            </div>
            <div className="team-stats">
              <div className="stat-badge">
                <span>🏆</span>
                <span>{team.trophies || 0}</span>
              </div>
              <div className="stat-badge">
                <span>⚽</span>
                <span>{team.matches_played || 0}</span>
              </div>
            </div>
            <div className="team-actions">
              <button 
                className="btn-edit" 
                onClick={() => {
                  setSelectedTeam(team);
                  setShowEditModal(true);
                }}
              >
                ✏️ Edit
              </button>
              <button 
                className="btn-delete" 
                onClick={() => handleDeleteTeam(team.team_id, team.team_name)}
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add New Team</h3>
            <form onSubmit={handleCreateTeam}>
              <div className="form-group">
                <label>Team Name *</label>
                <input
                  type="text"
                  required
                  value={newTeam.team_name}
                  onChange={(e) => setNewTeam({ ...newTeam, team_name: e.target.value })}
                  placeholder="e.g., Manchester United"
                />
              </div>
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  value={newTeam.city}
                  onChange={(e) => setNewTeam({ ...newTeam, city: e.target.value })}
                  placeholder="e.g., Manchester"
                />
              </div>
              <div className="form-group">
                <label>Stadium</label>
                <input
                  type="text"
                  value={newTeam.stadium}
                  onChange={(e) => setNewTeam({ ...newTeam, stadium: e.target.value })}
                  placeholder="e.g., Old Trafford"
                />
              </div>
              <div className="form-group">
                <label>Founded Year</label>
                <input
                  type="number"
                  value={newTeam.founded}
                  onChange={(e) => setNewTeam({ ...newTeam, founded: e.target.value })}
                  placeholder="e.g., 1878"
                />
              </div>
              <div className="form-group">
                <label>Coach</label>
                <input
                  type="text"
                  value={newTeam.coach}
                  onChange={(e) => setNewTeam({ ...newTeam, coach: e.target.value })}
                  placeholder="Head coach name"
                />
              </div>
              <div className="form-group">
                <label>Logo URL</label>
                <input
                  type="url"
                  value={newTeam.logo_url}
                  onChange={(e) => setNewTeam({ ...newTeam, logo_url: e.target.value })}
                  placeholder="https://example.com/logo.png"
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit">Create Team</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {showEditModal && selectedTeam && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Team</h3>
            <form onSubmit={handleUpdateTeam}>
              <div className="form-group">
                <label>Team Name *</label>
                <input
                  type="text"
                  required
                  value={selectedTeam.team_name}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, team_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  value={selectedTeam.city || ''}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, city: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Stadium</label>
                <input
                  type="text"
                  value={selectedTeam.stadium || ''}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, stadium: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Founded Year</label>
                <input
                  type="number"
                  value={selectedTeam.founded || ''}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, founded: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Coach</label>
                <input
                  type="text"
                  value={selectedTeam.coach || ''}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, coach: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Logo URL</label>
                <input
                  type="url"
                  value={selectedTeam.logo_url || ''}
                  onChange={(e) => setSelectedTeam({ ...selectedTeam, logo_url: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;