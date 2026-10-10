import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { initCache } from './integrations/cache/index.js';
import { initSocket } from './realtime/socket.js';
import { logger } from './utils/logger.js';

async function main() {
  await connectDatabase();
  await initCache(env.REDIS_URL, env.REDIS_ENABLED);

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.API_PORT, () => {
    logger.info(`${env.APP_NAME} API listening`, {
      port: env.API_PORT,
      env: env.NODE_ENV,
      url: env.API_URL,
    });
  });
}

main().catch((error) => {
  logger.error('Failed to start server', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
