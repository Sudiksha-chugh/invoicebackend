import 'dotenv/config';
import http from 'http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startCronJobs } from './services/cron.service.js';
import { initSockets } from './sockets/index.js';

async function main() {
  await connectDB();
  console.log('MongoDB connected');

  const app = createApp();
  const server = http.createServer(app);
  initSockets(server);
  startCronJobs();

  server.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
