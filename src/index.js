import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

// Import all routers
import userRoutes from '../routers/userRoutes.js'
import teamRoutes from "../routers/teamRoutes.js";
import matchRoutes from "../routers/matchRoutes.js";
import subscriptionRoutes from "../routers/subscriptionRoutes.js";
import adminRoutes from "../routers/adminRoutes.js";

// Import middleware
import { errorHandler } from "../middlewares/Error/ErrorMiddleware.js";

dotenv.config();

const PORT = process.env.PORT || 3000;
const app = express();

// ============================================
// MIDDLEWARE
// ============================================

// Security middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// Logging
app.use(morgan("dev"));

// Compression
app.use(compression());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// API ROUTES
// ============================================

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "SportsLive API is running",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        uptime: process.uptime()
    });
});

// API routes
app.use("/api/auth", userRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/admin", adminRoutes);

// ============================================
// 404 HANDLER - FIXED (NO "*" pattern)
// ============================================

// This catches all undefined routes - NO "*" needed
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: {
            message: `Route not found: ${req.method} ${req.originalUrl}`,
            statusCode: 404,
            path: req.originalUrl,
            method: req.method
        }
    });
});

// ============================================
// ERROR HANDLER (must be last)
// ============================================

app.use(errorHandler);

// ============================================
// SOCKET.IO SETUP
// ============================================

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ["websocket", "polling"]
});

// Make io accessible to routes
app.set("io", io);

// Store connected users
const connectedUsers = new Map();

io.on("connection", (socket) => {
    console.log(`🔌 New client connected: ${socket.id}`);

    // Authenticate socket connection
    socket.on("authenticate", (token) => {
        try {
            // In a real app, verify JWT token here
            const userId = token;
            connectedUsers.set(socket.id, { userId, subscriptions: new Set() });
            console.log(`✅ User ${userId} authenticated on socket ${socket.id}`);
            
            socket.emit("authenticated", { success: true, message: "Socket authenticated" });
        } catch (error) {
            socket.emit("authenticated", { success: false, message: "Authentication failed" });
        }
    });

    // Subscribe to match or team updates
    socket.on("subscribe", ({ type, id }) => {
        const room = `${type}_${id}`;
        socket.join(room);
        
        const userData = connectedUsers.get(socket.id);
        if (userData) {
            userData.subscriptions.add(room);
            connectedUsers.set(socket.id, userData);
        }
        
        console.log(`📡 Socket ${socket.id} subscribed to ${room}`);
        socket.emit("subscribed", { type, id, message: `Subscribed to ${type}: ${id}` });
    });

    // Unsubscribe from updates
    socket.on("unsubscribe", ({ type, id }) => {
        const room = `${type}_${id}`;
        socket.leave(room);
        
        const userData = connectedUsers.get(socket.id);
        if (userData) {
            userData.subscriptions.delete(room);
            connectedUsers.set(socket.id, userData);
        }
        
        console.log(`📡 Socket ${socket.id} unsubscribed from ${room}`);
        socket.emit("unsubscribed", { type, id, message: `Unsubscribed from ${type}: ${id}` });
    });

    // Handle disconnection
    socket.on("disconnect", () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
        connectedUsers.delete(socket.id);
    });
});

// ============================================
// BROADCAST FUNCTIONS
// ============================================

export const broadcastScoreUpdate = (matchId, update) => {
    io.to(`match_${matchId}`).emit("scoreUpdate", {
        match_id: matchId,
        ...update,
        timestamp: new Date().toISOString()
    });
    console.log(`📢 Score update broadcasted for match ${matchId}`);
};

export const broadcastMatchEvent = (matchId, event) => {
    io.to(`match_${matchId}`).emit("matchEvent", {
        match_id: matchId,
        event,
        timestamp: new Date().toISOString()
    });
    console.log(`📢 Match event broadcasted for match ${matchId}`);
};

export const broadcastMatchStatus = (matchId, status) => {
    io.to(`match_${matchId}`).emit("matchStatusUpdate", {
        match_id: matchId,
        status,
        timestamp: new Date().toISOString()
    });
    console.log(`📢 Match status update broadcasted for match ${matchId}`);
};

// ============================================
// START SERVER
// ============================================

server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🏆 SPORTSLIVE BACKEND SERVER 🏆                        ║
║                                                          ║
║   Server: http://localhost:${PORT}                        ║
║   API:    http://localhost:${PORT}/api                    ║
║   Health: http://localhost:${PORT}/api/health             ║
║                                                          ║
║   Environment: ${process.env.NODE_ENV || "development"}                         ║
║   Socket.IO:  Active                                     ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on("SIGTERM", () => {
    console.log("SIGTERM signal received: closing HTTP server");
    server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
    });
});

process.on("SIGINT", () => {
    console.log("SIGINT signal received: closing HTTP server");
    server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
    });
});