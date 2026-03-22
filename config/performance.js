// config/performance.js
export const performanceConfig = {
    // Database
    DB_POOL_SIZE: 30,
    DB_IDLE_TIMEOUT: 30000,
    DB_QUERY_TIMEOUT: 10000,
    
    // Socket.IO
    SOCKET_PING_INTERVAL: 25000,
    SOCKET_PING_TIMEOUT: 60000,
    MAX_CONNECTIONS_PER_USER: 5,
    
    // Queue
    QUEUE_CONCURRENT: 5,
    QUEUE_BATCH_SIZE: 50,
    
    // Broadcasting
    BROADCAST_RATE_LIMIT: 100, // per second
    BROADCAST_BATCH_SIZE: 50,
    
    // Caching
    CACHE_TTL: 300, // 5 minutes
    REDIS_ENABLED: false, // Set true if you have Redis
};