// services/connectionPool.js
class ConnectionPool {
    constructor() {
        this.connections = new Map(); // socketId -> connection info
        this.userConnections = new Map(); // userId -> Set of socketIds
        this.roomSubscriptions = new Map(); // room -> Set of socketIds
        this.maxConnectionsPerUser = 5;
        this.connectionTimeout = 300000; // 5 minutes
    }

    addConnection(socket, userId) {
        // Check if user has too many connections
        const userSockets = this.userConnections.get(userId) || new Set();
        if (userSockets.size >= this.maxConnectionsPerUser) {
            // Remove oldest connection
            const oldestSocketId = Array.from(userSockets)[0];
            this.removeConnection(oldestSocketId);
        }

        const connectionInfo = {
            socketId: socket.id,
            userId,
            connectedAt: Date.now(),
            lastActivity: Date.now(),
            subscriptions: new Set(),
            ip: socket.handshake.address
        };

        this.connections.set(socket.id, connectionInfo);
        userSockets.add(socket.id);
        this.userConnections.set(userId, userSockets);

        // Set up activity tracking
        socket.on('activity', () => {
            connectionInfo.lastActivity = Date.now();
        });

        return connectionInfo;
    }

    removeConnection(socketId) {
        const connection = this.connections.get(socketId);
        if (connection) {
            const userSockets = this.userConnections.get(connection.userId);
            if (userSockets) {
                userSockets.delete(socketId);
                if (userSockets.size === 0) {
                    this.userConnections.delete(connection.userId);
                }
            }

            // Remove from rooms
            for (const room of connection.subscriptions) {
                const roomSockets = this.roomSubscriptions.get(room);
                if (roomSockets) {
                    roomSockets.delete(socketId);
                    if (roomSockets.size === 0) {
                        this.roomSubscriptions.delete(room);
                    }
                }
            }

            this.connections.delete(socketId);
        }
    }

    addSubscription(socketId, room) {
        const connection = this.connections.get(socketId);
        if (connection) {
            connection.subscriptions.add(room);
            
            let roomSockets = this.roomSubscriptions.get(room);
            if (!roomSockets) {
                roomSockets = new Set();
                this.roomSubscriptions.set(room, roomSockets);
            }
            roomSockets.add(socketId);
        }
    }

    removeSubscription(socketId, room) {
        const connection = this.connections.get(socketId);
        if (connection) {
            connection.subscriptions.delete(room);
            
            const roomSockets = this.roomSubscriptions.get(room);
            if (roomSockets) {
                roomSockets.delete(socketId);
                if (roomSockets.size === 0) {
                    this.roomSubscriptions.delete(room);
                }
            }
        }
    }

    getSubscribers(room) {
        const roomSockets = this.roomSubscriptions.get(room);
        if (!roomSockets) return [];
        
        return Array.from(roomSockets).map(socketId => {
            const conn = this.connections.get(socketId);
            return conn ? { socketId, userId: conn.userId } : null;
        }).filter(Boolean);
    }

    cleanup() {
        const now = Date.now();
        for (const [socketId, connection] of this.connections) {
            if (now - connection.lastActivity > this.connectionTimeout) {
                // Timeout - remove stale connection
                this.removeConnection(socketId);
            }
        }
    }
}

export const connectionPool = new ConnectionPool();

// Cleanup every 5 minutes
setInterval(() => {
    connectionPool.cleanup();
}, 300000);