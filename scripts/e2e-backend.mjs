// Starts the API for Playwright: a throwaway DATA_DIR outside the project, seeded with the demo data.
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(os.tmpdir(), 'km-e2e-'));
process.env.DATA_DIR = dir;
process.env.LOGIN_RATE_LIMIT ??= '100000';

const { createDatabase } = await import('../backend/src/db/index.js');
const { seedDatabase } = await import('../backend/src/db/seed/index.js');
const db = createDatabase(path.join(dir, 'krishimanas.db'));
seedDatabase(db);
db.close();
console.log(`e2e data directory: ${dir}`);

await import('../backend/src/index.js');
