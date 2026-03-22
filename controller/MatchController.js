import pool from '../lib/databaseConnection.js';

// Get all matches with optional filters
export const getAllMatches = async (req, res) => {
    try {
        const { status, date, team_id } = req.query;
        let query = `
            SELECT m.match_id, m.home_team, m.away_team, m.home_score, m.away_score,
                   m.status, m.stadium, m.date, m.created_at,
                   t1.team_name as home_team_name,
                   t2.team_name as away_team_name
            FROM matches m
            LEFT JOIN teams t1 ON m.home_team_id = t1.team_id
            LEFT JOIN teams t2 ON m.away_team_id = t2.team_id
            WHERE 1=1
        `;
        const params = [];
        let paramCounter = 1;
        
        if (status) {
            query += ` AND m.status = $${paramCounter++}`;
            params.push(status);
        }
        
        if (date) {
            query += ` AND DATE(m.date) = $${paramCounter++}`;
            params.push(date);
        }
        
        if (team_id) {
            query += ` AND (m.home_team_id = $${paramCounter++} OR m.away_team_id = $${paramCounter++})`;
            params.push(team_id, team_id);
        }
        
        query += ` ORDER BY m.date ASC`;
        
        const result = await pool.query(query, params);
        
        return res.status(200).json({
            success: true,
            message: "Matches fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("Error fetching matches:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get match by ID with events
export const getMatchById = async (req, res) => {
    try {
        const matchId = req.params.id;
        
        // Get match details
        const matchResult = await pool.query(
            `SELECT m.*, 
                    t1.team_name as home_team_details,
                    t2.team_name as away_team_details
             FROM matches m
             LEFT JOIN teams t1 ON m.home_team_id = t1.team_id
             LEFT JOIN teams t2 ON m.away_team_id = t2.team_id
             WHERE m.match_id = $1`,
            [matchId]
        );
        
        if (matchResult.rows.length === 0) {
            return res.status(404).json({
                error: "Match not found"
            });
        }
        
        // Get match events
        const eventsResult = await pool.query(
            `SELECT event_id, event_type, event_minute, player_name, team, description
             FROM match_events 
             WHERE match_id = $1 
             ORDER BY event_minute ASC`,
            [matchId]
        );
        
        const match = matchResult.rows[0];
        match.events = eventsResult.rows;
        
        return res.status(200).json({
            success: true,
            message: "Match fetched successfully",
            data: match
        });
    } catch (err) {
        console.error("Error fetching match:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Create match (Admin only)
export const createMatch = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { home_team, away_team, home_team_id, away_team_id, date, stadium, status = 'upcoming' } = req.body;
        
        // Validate required fields
        if (!home_team || !away_team) {
            return res.status(400).json({
                error: "Home team and away team are required"
            });
        }
        
        // Validate teams exist if IDs provided
        if (home_team_id) {
            const homeTeamCheck = await client.query(
                "SELECT team_id FROM teams WHERE team_id = $1",
                [home_team_id]
            );
            if (homeTeamCheck.rows.length === 0) {
                return res.status(400).json({ error: "Home team not found" });
            }
        }
        
        if (away_team_id) {
            const awayTeamCheck = await client.query(
                "SELECT team_id FROM teams WHERE team_id = $1",
                [away_team_id]
            );
            if (awayTeamCheck.rows.length === 0) {
                return res.status(400).json({ error: "Away team not found" });
            }
        }
        
        await client.query('BEGIN');
        
        const result = await client.query(
            `INSERT INTO matches (home_team, away_team, home_team_id, away_team_id, date, stadium, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [home_team, away_team, home_team_id, away_team_id, date, stadium, status]
        );
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'match_created', 'match', result.rows[0].match_id, 
             JSON.stringify({ home_team, away_team }), req.ip]
        );
        
        await client.query('COMMIT');
        
        return res.status(201).json({
            success: true,
            message: "Match created successfully",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Error creating match:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    } finally {
        client.release();
    }
};

// Update match score (Admin only)
export const updateMatchScore = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const matchId = req.params.id;
        const { home_score, away_score } = req.body;
        
        if (home_score === undefined || away_score === undefined) {
            return res.status(400).json({
                error: "Home score and away score are required"
            });
        }
        
        // Check if match exists and get current status
        const matchCheck = await client.query(
            "SELECT status FROM matches WHERE match_id = $1",
            [matchId]
        );
        
        if (matchCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Match not found"
            });
        }
        
        // Only allow score updates for live or halftime matches
        const currentStatus = matchCheck.rows[0].status;
        if (!['live', 'halftime'].includes(currentStatus)) {
            return res.status(400).json({
                error: `Cannot update score for match with status: ${currentStatus}`
            });
        }
        
        await client.query('BEGIN');
        
        const result = await client.query(
            `UPDATE matches 
             SET home_score = $1, away_score = $2, updated_at = CURRENT_TIMESTAMP
             WHERE match_id = $3
             RETURNING *`,
            [home_score, away_score, matchId]
        );
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'score_updated', 'match', matchId, 
             JSON.stringify({ home_score, away_score }), req.ip]
        );
        
        await client.query('COMMIT');
        
        // Emit socket event for real-time updates
        const io = req.app.get('io');
        if (io) {
            io.to(`match_${matchId}`).emit('scoreUpdate', {
                match_id: parseInt(matchId),
                home_score,
                away_score,
                timestamp: new Date().toISOString()
            });
        }
        
        return res.status(200).json({
            success: true,
            message: "Match score updated successfully",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Error updating match score:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    } finally {
        client.release();
    }
};

// Add match event (Admin only)
export const addMatchEvent = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const matchId = req.params.id;
        const { event_type, event_minute, player_name, team, description } = req.body;
        
        if (!event_type || !event_minute) {
            return res.status(400).json({
                error: "Event type and minute are required"
            });
        }
        
        const validEventTypes = ['goal', 'yellow_card', 'red_card', 'substitution', 'penalty', 'own_goal', 'injury'];
        if (!validEventTypes.includes(event_type)) {
            return res.status(400).json({
                error: `Invalid event type. Allowed: ${validEventTypes.join(', ')}`
            });
        }
        
        // Check if match exists
        const matchCheck = await client.query(
            "SELECT match_id FROM matches WHERE match_id = $1",
            [matchId]
        );
        
        if (matchCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Match not found"
            });
        }
        
        await client.query('BEGIN');
        
        const result = await client.query(
            `INSERT INTO match_events (match_id, event_type, event_minute, player_name, team, description)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [matchId, event_type, event_minute, player_name, team, description]
        );
        
        // If it's a goal, update the score
        if (event_type === 'goal') {
            const currentScore = await client.query(
                "SELECT home_score, away_score FROM matches WHERE match_id = $1",
                [matchId]
            );
            
            let newHomeScore = currentScore.rows[0].home_score;
            let newAwayScore = currentScore.rows[0].away_score;
            
            if (team === currentScore.rows[0].home_team) {
                newHomeScore++;
            } else {
                newAwayScore++;
            }
            
            await client.query(
                "UPDATE matches SET home_score = $1, away_score = $2 WHERE match_id = $3",
                [newHomeScore, newAwayScore, matchId]
            );
        }
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'match_event_added', 'match', matchId, 
             JSON.stringify({ event_type, event_minute, player_name }), req.ip]
        );
        
        await client.query('COMMIT');
        
        // Emit socket event
        const io = req.app.get('io');
        if (io) {
            io.to(`match_${matchId}`).emit('matchEvent', {
                match_id: parseInt(matchId),
                event: result.rows[0],
                timestamp: new Date().toISOString()
            });
        }
        
        return res.status(201).json({
            success: true,
            message: "Match event added successfully",
            data: result.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Error adding match event:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    } finally {
        client.release();
    }
};

// Update match status (Admin only)
export const updateMatchStatus = async (req, res) => {
    try {
        const matchId = req.params.id;
        const { status } = req.body;
        
        const validStatuses = ['upcoming', 'live', 'halftime', 'finished', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                error: `Invalid status. Allowed: ${validStatuses.join(', ')}`
            });
        }
        
        const result = await pool.query(
            `UPDATE matches 
             SET status = $1, updated_at = CURRENT_TIMESTAMP
             WHERE match_id = $2
             RETURNING *`,
            [status, matchId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Match not found"
            });
        }
        
        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, details, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.id, 'match_status_updated', 'match', matchId, 
             JSON.stringify({ status }), req.ip]
        );
        
        // Emit socket event
        const io = req.app.get('io');
        if (io) {
            io.to(`match_${matchId}`).emit('matchStatusUpdate', {
                match_id: parseInt(matchId),
                status,
                timestamp: new Date().toISOString()
            });
        }
        
        return res.status(200).json({
            success: true,
            message: "Match status updated successfully",
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Error updating match status:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Delete match (Admin only)
export const deleteMatch = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const matchId = req.params.id;
        
        // Check if match exists
        const matchCheck = await client.query(
            "SELECT match_id FROM matches WHERE match_id = $1",
            [matchId]
        );
        
        if (matchCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Match not found"
            });
        }
        
        await client.query('BEGIN');
        
        // Delete match events first (cascade should handle this, but just to be safe)
        await client.query("DELETE FROM match_events WHERE match_id = $1", [matchId]);
        
        // Delete match
        await client.query("DELETE FROM matches WHERE match_id = $1", [matchId]);
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (userid, action, entity_type, entity_id, ip_address)
             VALUES ($1, $2, $3, $4, $5)`,
            [req.user.id, 'match_deleted', 'match', matchId, req.ip]
        );
        
        await client.query('COMMIT');
        
        return res.status(200).json({
            success: true,
            message: "Match deleted successfully"
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Error deleting match:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    } finally {
        client.release();
    }
};

// Get live matches
export const getLiveMatches = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT m.match_id, m.home_team, m.away_team, m.home_score, m.away_score,
                    m.status, m.stadium, m.date,
                    t1.team_name as home_team_name,
                    t2.team_name as away_team_name
             FROM matches m
             LEFT JOIN teams t1 ON m.home_team_id = t1.team_id
             LEFT JOIN teams t2 ON m.away_team_id = t2.team_id
             WHERE m.status IN ('live', 'halftime')
             ORDER BY m.date ASC`
        );
        
        return res.status(200).json({
            success: true,
            message: "Live matches fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("Error fetching live matches:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};