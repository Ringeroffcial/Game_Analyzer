import pool from '../lib/databaseConnection.js';

// Get user subscriptions
export const getUserSubscriptions = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const result = await pool.query(
            `SELECT subscription_id, subscription_type, type_id, created_at
             FROM subscriptions 
             WHERE userid = $1
             ORDER BY created_at DESC`,
            [userId]
        );
        
        return res.status(200).json({
            success: true,
            message: "Subscriptions fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("Error fetching subscriptions:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Subscribe to team or match
export const subscribe = async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, id } = req.body;
        
        if (!type || !id) {
            return res.status(400).json({
                error: "Subscription type and ID are required"
            });
        }
        
        if (!['team', 'match'].includes(type)) {
            return res.status(400).json({
                error: "Invalid subscription type. Allowed: team, match"
            });
        }
        
        // Validate that the team or match exists
        if (type === 'team') {
            const teamCheck = await pool.query(
                "SELECT team_id FROM teams WHERE team_id = $1",
                [id]
            );
            if (teamCheck.rows.length === 0) {
                return res.status(404).json({
                    error: "Team not found"
                });
            }
        } else {
            const matchCheck = await pool.query(
                "SELECT match_id FROM matches WHERE match_id = $1",
                [id]
            );
            if (matchCheck.rows.length === 0) {
                return res.status(404).json({
                    error: "Match not found"
                });
            }
        }
        
        // Check if already subscribed
        const existingSubscription = await pool.query(
            `SELECT subscription_id FROM subscriptions 
             WHERE userid = $1 AND subscription_type = $2 AND type_id = $3`,
            [userId, type, id]
        );
        
        if (existingSubscription.rows.length > 0) {
            return res.status(409).json({
                error: "Already subscribed to this item"
            });
        }
        
        // Create subscription
        const result = await pool.query(
            `INSERT INTO subscriptions (userid, subscription_type, type_id)
             VALUES ($1, $2, $3)
             RETURNING subscription_id, subscription_type, type_id, created_at`,
            [userId, type, id]
        );
        
        return res.status(201).json({
            success: true,
            message: `Subscribed to ${type} successfully`,
            data: result.rows[0]
        });
    } catch (err) {
        console.error("Error creating subscription:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Unsubscribe from team or match
export const unsubscribe = async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, id } = req.body;
        
        if (!type || !id) {
            return res.status(400).json({
                error: "Subscription type and ID are required"
            });
        }
        
        const result = await pool.query(
            `DELETE FROM subscriptions 
             WHERE userid = $1 AND subscription_type = $2 AND type_id = $3
             RETURNING subscription_id`,
            [userId, type, id]
        );
        
        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Subscription not found"
            });
        }
        
        return res.status(200).json({
            success: true,
            message: `Unsubscribed from ${type} successfully`
        });
    } catch (err) {
        console.error("Error deleting subscription:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};

// Get subscribers for a team or match (Admin only)
export const getSubscribers = async (req, res) => {
    try {
        const { type, id } = req.params;
        
        if (!['team', 'match'].includes(type)) {
            return res.status(400).json({
                error: "Invalid subscription type"
            });
        }
        
        const result = await pool.query(
            `SELECT s.subscription_id, s.userid, s.created_at,
                    u.username, u.email
             FROM subscriptions s
             JOIN users u ON s.userid = u.userid
             WHERE s.subscription_type = $1 AND s.type_id = $2
             ORDER BY s.created_at DESC`,
            [type, id]
        );
        
        return res.status(200).json({
            success: true,
            message: "Subscribers fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("Error fetching subscribers:", err.message);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};