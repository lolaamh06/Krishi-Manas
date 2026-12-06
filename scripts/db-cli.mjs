// Thin entry point for database commands: migrate, seed, reset-db, create-admin.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import { env } from '../backend/src/config/env.js';
import { createDatabase } from '../backend/src/db/index.js';
import { seedDatabase } from '../backend/src/db/seed/index.js';
import { createContext } from '../backend/src/lib/context.js';
import { createUser } from '../backend/src/modules/auth/service.js';

const dbPath = path.join(env.dataDir, 'krishimanas.db');
const [command, ...args] = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

function removeDatabaseFiles() {
  for (const suffix of ['', '-wal', '-shm']) fs.rmSync(`${dbPath}${suffix}`, { force: true });
}

async function createAdmin() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const name = flag('name') ?? (await rl.question('Name: '));
  const email = flag('email') ?? (await rl.question('Email: '));
  const password = flag('password') ?? (await rl.question('Password (10+ characters): '));
  rl.close();
  if (!name || !/^\S+@\S+\.\S+$/.test(email))
    throw new Error('A name and a valid email are required.');
  if (password.length < 10) throw new Error('The password needs at least 10 characters.');
  const db = createDatabase(dbPath);
  const ctx = createContext({ db, config: { bcryptRounds: 10 } });
  createUser(ctx, {
    role: 'admin',
    status: 'active',
    name,
    lang: 'en',
    kind: 'email',
    identifier: email.toLowerCase(),
    secret: bcrypt.hashSync(password, 10),
  });
  console.log(`Admin created: ${email.toLowerCase()}`);
}

switch (command) {
  case 'migrate':
    createDatabase(dbPath).close();
    console.log(`Database ready at ${dbPath}`);
    break;
  case 'seed': {
    const db = createDatabase(dbPath);
    const result = seedDatabase(db);
    console.log(
      result.skipped
        ? 'Seed data already loaded. Nothing changed.'
        : `Seeded: ${JSON.stringify(result.summary)}`,
    );
    break;
  }
  case 'reset-db': {
    if (env.nodeEnv === 'production')
      throw new Error('reset-db refuses to run when NODE_ENV=production.');
    if (!args.includes('--yes'))
      throw new Error(`This deletes ${dbPath}. Run again with --yes to confirm.`);
    removeDatabaseFiles();
    const db = createDatabase(dbPath);
    console.log(`Database reset. Seeded: ${JSON.stringify(seedDatabase(db).summary)}`);
    break;
  }
  case 'create-admin':
    await createAdmin();
    break;
  default:
    throw new Error(
      'Usage: db-cli.mjs migrate | seed | reset-db --yes | create-admin [--name --email --password]',
    );
}
