import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolveDataDir } from './data-dir.js';

const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));

describe('resolveDataDir', () => {
  let temp;

  beforeEach(() => {
    temp = mkdtempSync(path.join(os.tmpdir(), 'km-data-'));
  });

  afterEach(() => {
    rmSync(temp, { recursive: true, force: true });
  });

  it('uses DATA_DIR when set and creates it on demand', () => {
    const target = path.join(temp, 'nested', 'data');
    expect(existsSync(target)).toBe(false);
    expect(resolveDataDir({ env: { DATA_DIR: target } })).toBe(target);
    expect(existsSync(target)).toBe(true);
  });

  it('defaults to %LOCALAPPDATA%/krishimanas on Windows', () => {
    const result = resolveDataDir({ env: { LOCALAPPDATA: temp, DATA_DIR: '' }, platform: 'win32' });
    expect(result).toBe(path.join(temp, 'krishimanas'));
    expect(existsSync(result)).toBe(true);
  });

  it('defaults to ~/.local/share/krishimanas elsewhere', () => {
    const result = resolveDataDir({ env: {}, platform: 'linux', homeDir: temp });
    expect(result).toBe(path.join(temp, '.local', 'share', 'krishimanas'));
    expect(existsSync(result)).toBe(true);
  });

  it('keeps the default outside the project folder', () => {
    const result = resolveDataDir({ env: {}, platform: 'linux', homeDir: temp });
    expect(path.relative(projectRoot, result).startsWith('..')).toBe(true);
  });
});
