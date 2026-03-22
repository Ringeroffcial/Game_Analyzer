import pool from "../../lib/databaseConnection.js"; // Added .js extension
import jwt from 'jsonwebtoken';
import dotenv from "dotenv";

dotenv.config();

export const AuthMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];

        // Check if authorization header exists
        if (!authHeader) {
            return res.status(401).json({
                error: "Access denied - No authorization header provided"
            });
        }

        const token = authHeader && authHeader.split(' ')[1]; // Get bearer token

        if (!token) {
            return res.status(401).json({
                error: "Access denied - No token provided"
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // FIXED: Use correct property from decoded token
        // Your token from login/CreateUser contains: { userId: user.userid, role: user.role }
        const userId = decoded.userId; // Changed from decoded.newuser.id
        
        if (!userId) {
            return res.status(401).json({
                error: "Invalid token structure"
            });
        }

        // FIXED: Use correct column names (userid, not id)
        const userResponse = await pool.query(
            "SELECT userid, username, email, role FROM users WHERE userid = $1",
            [userId]
        );

        if (userResponse.rows.length === 0) {
            return res.status(404).json({
                error: "User not found",
                code: "USER_NOT_FOUND"
            });
        }

        // FIXED: Attach user to req, not res
        req.user = {
            id: userResponse.rows[0].userid,      // Changed from id to userid
            username: userResponse.rows[0].username,
            email: userResponse.rows[0].email,
            role: userResponse.rows[0].role
        };

        next();
        
    } catch (err) {
        // FIXED: Use correct variable name 'err' not 'error'
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({
                error: "Token has expired. Please login again."
            });
        }

        if (err.name === "JsonWebTokenError") {
            return res.status(403).json({
                error: "Invalid token provided"
            });
        }

        // Log the actual error for debugging
        console.error("AuthMiddleware error:", err.message);
        
        return res.status(500).json({
            error: "Internal server error during authentication"
        });
    }
};

// Optional: Add Admin Middleware
export const AdminMiddleware = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }
    
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: "Access denied. Admin privileges required."
        });
    }
    
    next();
};
// Add this to your AuthMiddleware.js
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: "Authentication required"
            });
        }
        
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                error: `Access denied. Required role: ${roles.join(' or ')}`
            });
        }
        
        next();
    };
};