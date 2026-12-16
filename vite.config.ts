import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { svelteTesting } from '@testing-library/svelte/vite'

// Seed dates and expected display strings in the test suite use UTC.
if (process.env.VITEST) process.env.TZ = 'UTC'
export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  // Discover the lazy file readers before the first import. A late Vite
  // dependency optimization would reload the page and discard the draft.
  optimizeDeps: { include: ['fflate', 'pdfjs-dist'] },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'component',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.ts'],
          include: ['tests/component/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          environment: 'node',
          include: ['tests/integration/**/*.test.ts'],
          // Serialize DB tests so they don't race on shared tables.
          fileParallelism: false,
        },
      },
    ],
  },
})
