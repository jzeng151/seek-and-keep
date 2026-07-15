import { defineConfig, devices } from '@playwright/test'

// E2E runs against a dedicated Vite server, which talks to the local Supabase stack.
// Start Supabase separately (`npm run db:start && npm run db:reset`) before running.
//
// The server uses a dedicated port (not the 5173 dev default) with --strictPort and
// reuseExistingServer: false, so the run always starts its own app and never silently
// binds to an unrelated dev server that happens to hold the port.
const E2E_PORT = 5180

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `npm run dev -- --port ${E2E_PORT} --strictPort`,
    url: `http://localhost:${E2E_PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
