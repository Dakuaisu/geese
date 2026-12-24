import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/geese/',
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
  test: { include: ['tests/engine/**/*.test.ts'], testTimeout: 60_000 },
});
