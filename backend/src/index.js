import { createApp } from './app.js';
import { env } from './config/env.js';

createApp().listen(env.port, (error) => {
  if (error) throw error;
  console.log(`KrishiManas API listening on http://localhost:${env.port}`);
  console.log(`Data directory: ${env.dataDir}`);
});
