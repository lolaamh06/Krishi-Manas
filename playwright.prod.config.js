import { defineConfig, devices } from '@playwright/test';

// Runs checks that need the production build, served by `vite preview`. Build first (see `npm run test:e2e:prod`).
export default defineConfig({
  testDir: './frontend/tests/prod',
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview -w @krishimanas/frontend -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
