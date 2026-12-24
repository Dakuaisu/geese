import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const screen = (width: number, height: number) => ({ ...devices['Desktop Chrome'], viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width <= 768 });

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  timeout: 60_000,
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${port}/geese/`, trace: 'retain-on-failure' },
  projects: [
    { name: '1440x900', use: screen(1440, 900) },
    { name: '768x1024', use: screen(768, 1024) },
    { name: '390x844', use: screen(390, 844) },
    { name: '375x667', use: screen(375, 667) },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/geese/`,
    reuseExistingServer: !process.env['CI'],
  },
});
