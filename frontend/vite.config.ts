import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig } from 'vitest/config';

// Tests must not depend on the machine's timezone. Workers inherit this.
if (process.env.VITEST) process.env.TZ = 'Asia/Bangkok';

export default defineConfig(({ mode }) => ({
  // The mock service worker script is only served by `npm run dev:mock`.
  plugins: [react(), mode === 'mock' && msw({ mode: 'worker-only' })],
  server: {
    port: 5173,
    strictPort: true,
    proxy: mode === 'mock' ? undefined : { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
    // Filling in the whole booking form takes jsdom about 4 seconds, and longer on CI.
    testTimeout: 20_000,
  },
}));
