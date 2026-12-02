import { mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Resolve the folder that holds the database and uploads, creating it if missing.
 * @param {object} [options]
 * @param {Record<string, string | undefined>} [options.env]
 * @param {NodeJS.Platform} [options.platform]
 * @param {string} [options.homeDir]
 * @returns {string} absolute path
 */
export function resolveDataDir({
  env = process.env,
  platform = process.platform,
  homeDir = os.homedir(),
} = {}) {
  const dir = env.DATA_DIR?.trim() || defaultDataDir(env, platform, homeDir);
  const resolved = path.resolve(dir);
  mkdirSync(resolved, { recursive: true });
  return resolved;
}

function defaultDataDir(env, platform, homeDir) {
  if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA || path.join(homeDir, 'AppData', 'Local');
    return path.join(localAppData, 'krishimanas');
  }
  return path.join(homeDir, '.local', 'share', 'krishimanas');
}
