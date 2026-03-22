// services/rateLimitService.js
import redis from 'redis';

class RateLimitService {
    constructor() {
        this.client = redis.createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379'
        });
        
        this.client.on('error', (err) => console.error('Redis Error:', err));
        this.client.connect();
    }

    async checkLimit(key, maxRequests, windowMs) {
        const now = Date.now();
        const windowStart = now - windowMs;
        
        // Remove old entries
        await this.client.zRemRangeByScore(key, 0, windowStart);
        
        // Count requests in window
        const count = await this.client.zCard(key);
        
        if (count >= maxRequests) {
            const oldest = await this.client.zRange(key, 0, 0);
            const retryAfter = Math.ceil((windowStart - oldest) / 1000);
            return { allowed: false, retryAfter };
        }
        
        // Add current request
        await this.client.zAdd(key, { score: now, value: `${now}:${Math.random()}` });
        await this.client.expire(key, Math.ceil(windowMs / 1000));
        
        return { allowed: true };
    }
}

export const rateLimitService = new RateLimitService();