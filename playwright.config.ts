import { defineConfig, devices } from '@playwright/test';

// Only a local, explicitly named test database can be used by the fixture setup.
const databaseUrl = process.env.E2E_DATABASE_URL;
if (!databaseUrl) throw new Error('Set E2E_DATABASE_URL to a dedicated local test database.');
const db = new URL(databaseUrl);
if (
  !['localhost', '127.0.0.1', '::1', '[::1]'].includes(db.hostname) ||
  !db.pathname.endsWith('_test')
) {
  throw new Error('E2E_DATABASE_URL must point to a local database whose name ends in _test.');
}

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev:api',
      url: 'http://localhost:4000/api/health',
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        DATABASE_URL: databaseUrl,
        JWT_SECRET: 'e2e-test-secret',
        CORS_ORIGIN: 'http://localhost:5173',
        PORT: '4000',
      },
    },
    {
      command: 'npm run preview --workspace=packages/frontend-client -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
