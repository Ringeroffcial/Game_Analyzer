// services/queueService.js
import { EventEmitter } from 'events';

class QueueService extends EventEmitter {
    constructor() {
        super();
        this.queues = new Map(); // queueName -> { tasks, processing }
        this.maxConcurrent = 5;
        this.processing = new Map();
    }

    // Add task to queue
    async add(queueName, task, priority = 0) {
        if (!this.queues.has(queueName)) {
            this.queues.set(queueName, {
                tasks: [],
                processing: false
            });
        }

        const queue = this.queues.get(queueName);
        queue.tasks.push({ task, priority, addedAt: Date.now() });
        
        // Sort by priority (higher priority first)
        queue.tasks.sort((a, b) => b.priority - a.priority);
        
        this.processQueue(queueName);
        
        return new Promise((resolve, reject) => {
            this.once(`task_${queueName}_${Date.now()}`, resolve);
        });
    }

    // Process queue
    async processQueue(queueName) {
        const queue = this.queues.get(queueName);
        if (!queue || queue.processing) return;
        
        if (this.processing.get(queueName) >= this.maxConcurrent) return;
        
        queue.processing = true;
        
        while (queue.tasks.length > 0) {
            const { task } = queue.tasks.shift();
            
            try {
                const result = await task();
                this.emit(`task_${queueName}_completed`, result);
            } catch (error) {
                console.error(`Queue ${queueName} task error:`, error);
                this.emit(`task_${queueName}_error`, error);
            }
        }
        
        queue.processing = false;
    }
}

export const queueService = new QueueService();