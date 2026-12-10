import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@dcs/shared': fileURLToPath(new URL('./shared/src/index.ts', import.meta.url)) } },
  test: {
    include: ['shared/test/**/*.test.ts', 'server/test/**/*.test.ts', 'test/**/*.test.ts'],
    testTimeout: 30000,
    // One file after the other: the career run keeps a core busy, and the server tests work with real timeouts.
    fileParallelism: false,
  },
});
