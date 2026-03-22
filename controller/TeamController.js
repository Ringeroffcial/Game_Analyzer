import pool from '../lib/databaseConnection.js';

// Get all teams
export const getAllTeams = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT team_id, team_name, city, stadium, founded, coach, logo_url, 
                    trophies, matches_played, wins, losses, draws, created_at
             FROM teams 
             ORDER BY team_name ASC`
        );
        
        return res.status(200).json({
            success: true,
            message: "Teams fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("Error fetching teams:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get team by ID
export const getTeamById = async (req, res) => {
    try {
        const teamId = req.params.id;
        
        const result = await pool.query(
            `SELECT team_id, team_name, city, stadium, founded, coach, logo_url,
                    trophies, matches_played, wins, losses, draws, created_at, updated_at
             FROM teams 
             WHERE team_id = $1`,
            [teamId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Team not found"
            });
        }
        
        // Get team's recent matches
        const matchesResult = await pool.query(
            `SELECT match_id, home_team, away_team, home_score, away_score, status, date
             FROM matches 
             WHERE home_team_id = $1 OR away_team_id = $1
             ORDER BY date DESC
             LIMIT 5`,
            [teamId]
        );
        
        const team = result.rows[0];
        team.recent_matches = matchesResult.rows;
        
        return res.status(200).json({
            success: true,
            message: "Team fetched successfully",
            data: team
        });
    } catch (err) {
        console.error("Error fetching team:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Create team (Admin only)
export const createTeam = async (req, res) => {
    try {
        const { team_name, city, stadium, founded, coach, logo_url } = req.body;
        
        // Validate required fields
        if (!team_name || !team_name.trim()) {
            return res.status(400).json({
                error: "Team name is required"
            });
        }
        
        // Check if team already exists
        const existingTeam = await pool.query(
            "SELECT team_id FROM teams WHERE team_name = $1",
            [team_name.trim()]
        );
        
        if (existingTeam.rows.length > 0) {
            return res.status(409).json({
                error: "Team with this name already exists"
            });
        }
        
        // Create team
        const result = await pool.query(
            `INSERT INTO teams (team_name, city, stadium, founded, coach, logo_url)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING team_id, team_name, city, stadium, founded, coach, logo_url, created_at`,
            [team_name.trim(), city, stadium, founded, coach, logo_url]
        );
        
        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'team_created', 'team', result.rows[0].team_id, 
             JSON.stringify({ team_name }), req.ip]
        );
        
        return res.status(201).json({
            success: true,
            message: "Team created successfully",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Error creating team:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Update team (Admin only)
export const updateTeam = async (req, res) => {
    try {
        const teamId = req.params.id;
        const { team_name, city, stadium, founded, coach, logo_url } = req.body;
        
        // Check if team exists
        const teamCheck = await pool.query(
            "SELECT team_id FROM teams WHERE team_id = $1",
            [teamId]
        );
        
        if (teamCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Team not found"
            });
        }
        
        // Build dynamic update query
        const updates = [];
        const values = [];
        let paramCounter = 1;
        
        if (team_name !== undefined) {
            updates.push(`team_name = $${paramCounter++}`);
            values.push(team_name);
        }
        if (city !== undefined) {
            updates.push(`city = $${paramCounter++}`);
            values.push(city);
        }
        if (stadium !== undefined) {
            updates.push(`stadium = $${paramCounter++}`);
            values.push(stadium);
        }
        if (founded !== undefined) {
            updates.push(`founded = $${paramCounter++}`);
            values.push(founded);
        }
        if (coach !== undefined) {
            updates.push(`coach = $${paramCounter++}`);
            values.push(coach);
        }
        if (logo_url !== undefined) {
            updates.push(`logo_url = $${paramCounter++}`);
            values.push(logo_url);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({
                error: "No fields provided to update"
            });
        }
        
        values.push(teamId);
        
        const query = `
            UPDATE teams 
            SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE team_id = $${paramCounter}
            RETURNING team_id, team_name, city, stadium, founded, coach, logo_url
        `;
        
        const result = await pool.query(query, values);
        
        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'team_updated', 'team', teamId, 
             JSON.stringify({ updates: updates.join(', ') }), req.ip]
        );
        
        return res.status(200).json({
            success: true,
            message: "Team updated successfully",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Error updating team:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Delete team (Admin only)
export const deleteTeam = async (req, res) => {
    try {
        const teamId = req.params.id;
        
        // Check if team exists
        const teamCheck = await pool.query(
            "SELECT team_name FROM teams WHERE team_id = $1",
            [teamId]
        );
        
        if (teamCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Team not found"
            });
        }
        
        // Check if team has any matches
        const matchesCheck = await pool.query(
            "SELECT match_id FROM matches WHERE home_team_id = $1 OR away_team_id = $1 LIMIT 1",
            [teamId]
        );
        
        if (matchesCheck.rows.length > 0) {
            return res.status(400).json({
                error: "Cannot delete team with existing matches"
            });
        }
        
        const result = await pool.query(
            "DELETE FROM teams WHERE team_id = $1",
            [teamId]
        );
        
        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Team not found"
            });
        }
        
        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'team_deleted', 'team', teamId, 
             JSON.stringify({ team_name: teamCheck.rows[0].team_name }), req.ip]
        );
        
        return res.status(200).json({
            success: true,
            message: "Team deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting team:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get team statistics
export const getTeamStats = async (req, res) => {
    try {
        const teamId = req.params.id;
        
        const result = await pool.query(
            `SELECT team_name, 
                    matches_played, 
                    wins, 
                    losses, 
                    draws,
                    trophies,
                    ROUND((wins * 100.0 / NULLIF(matches_played, 0)), 1) as win_percentage
             FROM teams 
             WHERE team_id = $1`,
            [teamId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Team not found"
            });
        }
        
        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Error fetching team stats:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};