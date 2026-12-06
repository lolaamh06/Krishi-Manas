import path from 'node:path';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { createDatabase } from './db/index.js';
import { startJobs } from './jobs/index.js';
import { createContext } from './lib/context.js';

const db = createDatabase(path.join(env.dataDir, 'krishimanas.db'));
const ctx = createContext({
  db,
  config: {
    jwtSecret: env.jwtSecret,
    cookieSecure: env.cookieSecure,
    loginLimit: env.loginLimit,
    identifierLimit: env.loginLimit,
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
    uploadsDir: path.join(env.dataDir, 'uploads'),
  },
});

createApp({ ctx }).listen(env.port, (error) => {
  if (error) throw error;
  startJobs(ctx);
  console.log(`KrishiManas API listening on http://localhost:${env.port}`);
  console.log(`Data directory: ${env.dataDir}`);
});
