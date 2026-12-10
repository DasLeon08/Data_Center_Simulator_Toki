import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Relative base: Toki serves the game from its own address, but the build must not depend on the path.
export default defineConfig({
  base: './',
  // One .env file at the repository root serves client and server.
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: { '@dcs/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)) } },
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 },
  server: { host: true, port: 5173 },
});
