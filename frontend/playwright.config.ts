import { defineConfig, devices } from '@playwright/test';

// Testes ponta a ponta das telas (ADR 0008). Sobem a API apontando para o
// banco de teste (NODE_ENV=test) e o Vite, em portas próprias, para não
// reaproveitar um servidor de desenvolvimento ligado ao banco de dev.
const PORTA_API = 3100;
const PORTA_FRONT = 5174;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/preparar.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORTA_FRONT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run dev -w backend',
      cwd: '..',
      env: { NODE_ENV: 'test', PORT: String(PORTA_API) },
      url: `http://localhost:${PORTA_API}/api/auth/eu`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${PORTA_FRONT} --strictPort`,
      env: { API_URL: `http://localhost:${PORTA_API}` },
      url: `http://localhost:${PORTA_FRONT}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
