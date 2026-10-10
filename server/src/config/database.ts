import mongoose from 'mongoose';
import { env, isTest } from './env.js';
import { logger } from '../utils/logger.js';

let memoryServer: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

export async function connectDatabase(uri = env.MONGODB_URI): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      autoIndex: env.NODE_ENV !== 'production',
      serverSelectionTimeoutMS: 5000,
    });
    logger.info('Connected to MongoDB', { uri: uri.replace(/\/\/.*@/, '//***@') });
    return mongoose;
  } catch (error) {
    if (isTest || env.NODE_ENV === 'development') {
      logger.warn('MongoDB unavailable, starting in-memory MongoDB', {
        error: error instanceof Error ? error.message : String(error),
      });
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      await mongoose.connect(`${memUri}devdesk`);
      logger.info('Connected to in-memory MongoDB');
      return mongoose;
    }
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function getDatabaseStatus(): 'up' | 'down' {
  return mongoose.connection.readyState === 1 ? 'up' : 'down';
}
