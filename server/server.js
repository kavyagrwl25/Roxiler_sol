import { env } from './src/config/env.js';
import { closeDatabase } from './src/config/db.js';
import { initializeDatabase } from './src/db/init.js';
import { createApp } from './src/app.js';

async function startServer() {
  await initializeDatabase({ seed: true });

  const app = createApp();
  const server = app.listen(env.port, () => {
    const dbMode = env.databaseUrl ? 'External PostgreSQL' : 'Local PostgreSQL (PGlite)';
    console.log(`Server running at http://localhost:${env.port} [${dbMode}]`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
