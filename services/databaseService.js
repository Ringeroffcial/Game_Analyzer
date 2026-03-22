// services/databaseService.js
import pool from '../lib/databaseConnection.js';

class DatabaseService {
    constructor() {
        this.pool = pool;
    }

    // Execute query with automatic retry on failure
    async query(sql, params, retries = 3) {
        for (let i = 0; i < retries; i++) {
            const client = await this.pool.connect();
            try {
                const result = await client.query(sql, params);
                return result;
            } catch (error) {
                console.error(`Query error (attempt ${i + 1}):`, error);
                if (i === retries - 1) throw error;
                await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
            } finally {
                client.release();
            }
        }
    }

    // Batch insert for high volume operations
    async batchInsert(table, records, batchSize = 100) {
        const results = [];
        
        for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);
            const placeholders = batch.map((_, index) => {
                const offset = index * Object.keys(batch[0]).length;
                return `(${Object.keys(batch[0]).map((_, j) => `$${offset + j + 1}`).join(', ')})`;
            }).join(', ');
            
            const values = batch.flatMap(record => Object.values(record));
            const query = `INSERT INTO ${table} (${Object.keys(batch[0]).join(', ')}) VALUES ${placeholders}`;
            
            const result = await this.query(query, values);
            results.push(result);
        }
        
        return results;
    }

    // Execute multiple queries in parallel with limits
    async parallelQueries(queries, maxParallel = 5) {
        const results = [];
        const executing = [];
        
        for (let i = 0; i < queries.length; i++) {
            const promise = this.query(queries[i].sql, queries[i].params);
            executing.push(promise);
            
            if (executing.length >= maxParallel) {
                const completed = await Promise.race(executing);
                results.push(completed);
                executing.splice(executing.indexOf(completed), 1);
            }
        }
        
        const remaining = await Promise.all(executing);
        results.push(...remaining);
        
        return results;
    }
}

export const dbService = new DatabaseService();