import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './frontend/tests',
  testIgnore: /tests[\\/]prod/,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // A throwaway seeded database. Stop any dev server on port 4000 first.
      command: 'node scripts/e2e-backend.mjs',
      url: 'http://localhost:4000/api/health',
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev:frontend',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
