import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Puts toki.json next to index.html, so the build folder can be uploaded to Toki as it is. */
const tokiJson = (): Plugin => ({
  name: 'toki-json',
  apply: 'build',
  generateBundle() {
    // "folder" only makes sense at the repository root, where it points to this build.
    const { folder: _folder, ...toki } = JSON.parse(readFileSync(new URL('../toki.json', import.meta.url), 'utf8'));
    this.emitFile({ type: 'asset', fileName: 'toki.json', source: JSON.stringify(toki, null, 2) + '\n' });
  },
});

const version = String(JSON.parse(readFileSync(new URL('../toki.json', import.meta.url), 'utf8')).version);

// Relative base: Toki serves the game from its own address, but the build must not depend on the path.
export default defineConfig({
  base: './',
  // The version shown on the title screen is the one of toki.json.
  define: { __VERSION__: JSON.stringify(version) },
  // One .env file at the repository root serves client and server.
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: { '@dcs/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)) } },
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 },
  plugins: [tokiJson()],
  server: { host: true, port: 5173 },
});
