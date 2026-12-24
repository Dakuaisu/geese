import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const sizes = [[1440, 900], [768, 1024], [390, 844], [375, 667]] as const;

// Every change is tested in Chromium. The "Other browsers" workflow sets BROWSERS to test Firefox and Safari's engine too.
const engines = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] } as const;
const wanted = (process.env['BROWSERS'] ?? 'chromium').split(',');
const projects = Object.entries(engines).filter(([name]) => wanted.includes(name)).flatMap(([name, device]) => sizes.map(([width, height]) => ({
  name: `${width}x${height}${name === 'chromium' ? '' : ` ${name}`}`,
  use: { ...device, viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width <= 768 },
})));

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  timeout: 60_000,
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${port}/geese/`, trace: 'retain-on-failure' },
  projects,
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/geese/`,
    reuseExistingServer: !process.env['CI'],
  },
});
