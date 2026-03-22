import pool from '../lib/databaseConnection.js';

// Get system statistics
export const getSystemStats = async (req, res) => {
    try {
        const stats = {};
        
        // Total users
        const usersResult = await pool.query(
            "SELECT COUNT(*) as total FROM users WHERE is_active = true"
        );
        stats.totalUsers = parseInt(usersResult.rows[0].total);
        
        // Total matches
        const matchesResult = await pool.query(
            "SELECT COUNT(*) as total FROM matches"
        );
        stats.totalMatches = parseInt(matchesResult.rows[0].total);
        
        // Live matches
        const liveMatchesResult = await pool.query(
            "SELECT COUNT(*) as total FROM matches WHERE status IN ('live', 'halftime')"
        );
        stats.liveMatches = parseInt(liveMatchesResult.rows[0].total);
        
        // Total teams
        const teamsResult = await pool.query(
            "SELECT COUNT(*) as total FROM teams"
        );
        stats.totalTeams = parseInt(teamsResult.rows[0].total);
        
        // Total subscriptions
        const subsResult = await pool.query(
            "SELECT COUNT(*) as total FROM subscriptions"
        );
        stats.totalSubscriptions = parseInt(subsResult.rows[0].total);
        
        // Recent activity (last 24 hours)
        const recentActivity = await pool.query(
            `SELECT COUNT(*) as count 
             FROM activity_logs 
             WHERE created_at > NOW() - INTERVAL '24 hours'`
        );
        stats.activity24h = parseInt(recentActivity.rows[0].count);
        
        return res.status(200).json({
            success: true,
            data: stats
        });
    } catch (err) {
        console.error("Error fetching system stats:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get activity logs with filters
export const getActivityLogs = async (req, res) => {
    try {
        const { limit = 50, offset = 0, action, user_id, start_date, end_date } = req.query;
        
        let query = `
            SELECT l.log_id, l.action, l.entity_type, l.entity_id, l.details, 
                   l.ip_address, l.created_at,
                   u.userid, u.username, u.email
            FROM activity_logs l
            LEFT JOIN users u ON l.userid = u.userid
            WHERE 1=1
        `;
        const params = [];
        let paramCounter = 1;
        
        if (action) {
            query += ` AND l.action = $${paramCounter++}`;
            params.push(action);
        }
        
        if (user_id) {
            query += ` AND l.userid = $${paramCounter++}`;
            params.push(user_id);
        }
        
        if (start_date) {
            query += ` AND l.created_at >= $${paramCounter++}`;
            params.push(start_date);
        }
        
        if (end_date) {
            query += ` AND l.created_at <= $${paramCounter++}`;
            params.push(end_date);
        }
        
        query += ` ORDER BY l.created_at DESC LIMIT $${paramCounter++} OFFSET $${paramCounter++}`;
        params.push(limit, offset);
        
        const result = await pool.query(query, params);
        
        // Get total count
        const countResult = await pool.query(
            "SELECT COUNT(*) as total FROM activity_logs"
        );
        
        return res.status(200).json({
            success: true,
            data: result.rows,
            pagination: {
                limit: parseInt(limit),
                offset: parseInt(offset),
                total: parseInt(countResult.rows[0].total)
            }
        });
    } catch (err) {
        console.error("Error fetching activity logs:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get system settings (can be extended)
export const getSystemSettings = async (req, res) => {
    try {
        // You can store settings in a separate table or return defaults
        const settings = {
            site_name: "SportsLive",
            site_description: "Real-time sports updates and live scores",
            contact_email: process.env.FROM_EMAIL,
            allow_signups: true,
            auto_refresh_interval: 30,
            default_role: "fan"
        };
        
        return res.status(200).json({
            success: true,
            data: settings
        });
    } catch (err) {
        console.error("Error fetching settings:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Update system settings
export const updateSystemSettings = async (req, res) => {
    try {
        const updates = req.body;
        
        // In a real implementation, you'd store these in a settings table
        // For now, just return success
        await pool.query(
            `INSERT INTO activity_logs (userid, action, entity_type, details, ip_address)
             VALUES ($1, $2, $3, $4, $5)`,
            [req.user.id, 'settings_updated', 'system', JSON.stringify(updates), req.ip]
        );
        
        return res.status(200).json({
            success: true,
            message: "Settings updated successfully"
        });
    } catch (err) {
        console.error("Error updating settings:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Dashboard overview data
export const getDashboardOverview = async (req, res) => {
    try {
        const overview = {};
        
        // User statistics by role
        const userRoles = await pool.query(
            "SELECT role, COUNT(*) as count FROM users GROUP BY role"
        );
        overview.userRoles = userRoles.rows;
        
        // Matches by status
        const matchStatus = await pool.query(
            "SELECT status, COUNT(*) as count FROM matches GROUP BY status"
        );
        overview.matchStatus = matchStatus.rows;
        
        // Recent matches
        const recentMatches = await pool.query(
            `SELECT match_id, home_team, away_team, home_score, away_score, status, date
             FROM matches
             ORDER BY date DESC
             LIMIT 5`
        );
        overview.recentMatches = recentMatches.rows;
        
        // Top subscribed teams
        const topTeams = await pool.query(
            `SELECT t.team_id, t.team_name, COUNT(s.subscription_id) as subscriber_count
             FROM teams t
             LEFT JOIN subscriptions s ON s.type_id = t.team_id AND s.subscription_type = 'team'
             GROUP BY t.team_id, t.team_name
             ORDER BY subscriber_count DESC
             LIMIT 5`
        );
        overview.topTeams = topTeams.rows;
        
        // Activity last 7 days
        const weeklyActivity = await pool.query(
            `SELECT DATE(created_at) as date, COUNT(*) as count
             FROM activity_logs
             WHERE created_at > NOW() - INTERVAL '7 days'
             GROUP BY DATE(created_at)
             ORDER BY date DESC`
        );
        overview.weeklyActivity = weeklyActivity.rows;
        
        return res.status(200).json({
            success: true,
            data: overview
        });
    } catch (err) {
        console.error("Error fetching dashboard overview:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};