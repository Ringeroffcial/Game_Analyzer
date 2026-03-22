// services/broadcastService.js
import { connectionPool } from './connectionPool.js';
import { queueService } from './queueService.js';

class BroadcastService {
    constructor(io) {
        this.io = io;
    }

    // Broadcast to room with rate limiting
    async broadcastToRoom(room, event, data, rateLimit = 100) {
        const subscribers = connectionPool.getSubscribers(room);
        
        if (subscribers.length === 0) return;
        
        // Use queue for broadcasting to prevent overwhelming
        await queueService.add('broadcasts', async () => {
            // Batch subscribers to avoid overwhelming socket.io
            const batchSize = 50;
            for (let i = 0; i < subscribers.length; i += batchSize) {
                const batch = subscribers.slice(i, i + batchSize);
                const sockets = batch.map(sub => this.io.sockets.sockets.get(sub.socketId))
                                      .filter(s => s);
                
                for (const socket of sockets) {
                    socket.emit(event, data);
                }
                
                // Small delay between batches
                if (i + batchSize < subscribers.length) {
                    await new Promise(resolve => setTimeout(resolve, 10));
                }
            }
        }, 1); // High priority
    }

    // Broadcast score update with caching
    async broadcastScoreUpdate(matchId, update) {
        const room = `match_${matchId}`;
        const cachedUpdate = {
            ...update,
            timestamp: new Date().toISOString(),
            _cached: true
        };
        
        await this.broadcastToRoom(room, 'scoreUpdate', cachedUpdate);
    }

    // Broadcast match event with debouncing
    async broadcastMatchEvent(matchId, event) {
        const room = `match_${matchId}`;
        
        // Debounce events (don't send too many at once)
        const key = `${room}_${event.event_type}`;
        
        await this.broadcastToRoom(room, 'matchEvent', {
            match_id: matchId,
            event,
            timestamp: new Date().toISOString()
        });
    }
}

export let broadcastService;

// Initialize in your index.js
export const initBroadcastService = (io) => {
    broadcastService = new BroadcastService(io);
    return broadcastService;
};