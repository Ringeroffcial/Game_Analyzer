// services/monitoringService.js
class MonitoringService {
    constructor() {
        this.metrics = {
            requests: 0,
            errors: 0,
            responseTime: [],
            activeConnections: 0,
            dbQueries: 0,
            broadcastCount: 0
        };
        
        this.startMonitoring();
    }
    
    startMonitoring() {
        setInterval(() => {
            const avgResponseTime = this.metrics.responseTime.reduce((a, b) => a + b, 0) / 
                                   (this.metrics.responseTime.length || 1);
            
            console.log(`
            📊 Performance Metrics:
            - Active Connections: ${this.metrics.activeConnections}
            - Total Requests: ${this.metrics.requests}
            - Error Rate: ${((this.metrics.errors / this.metrics.requests) * 100).toFixed(2)}%
            - Avg Response Time: ${avgResponseTime.toFixed(2)}ms
            - DB Queries: ${this.metrics.dbQueries}
            - Broadcasts: ${this.metrics.broadcastCount}
            `);
            
            // Reset response time array
            this.metrics.responseTime = [];
        }, 60000); // Every minute
    }
    
    recordRequest(duration, error = false) {
        this.metrics.requests++;
        this.metrics.responseTime.push(duration);
        if (error) this.metrics.errors++;
    }
    
    recordConnection() {
        this.metrics.activeConnections++;
    }
    
    recordDisconnection() {
        this.metrics.activeConnections--;
    }
    
    recordDBQuery() {
        this.metrics.dbQueries++;
    }
    
    recordBroadcast() {
        this.metrics.broadcastCount++;
    }
}

export const monitoringService = new MonitoringService();