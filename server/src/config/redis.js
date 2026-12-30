const Redis = require('ioredis');
const { Queue } = require('bullmq');
require('dotenv').config();

const redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null
});

// Background job queues
const depositQueue = new Queue('deposit-processing', { 
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000
    }
  }
});
const notificationQueue = new Queue('notifications', { connection: redisConnection });
const lateFeeQueue = new Queue('late-fees', { connection: redisConnection });

module.exports = { 
  redisConnection, 
  depositQueue, 
  notificationQueue, 
  lateFeeQueue 
};
