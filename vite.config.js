import { rmSync } from 'node:fs';
import { defineConfig } from 'vite';

// Source lives in app/. The finished game is written to the top of the repository,
// because GitHub Pages serves the main branch as it is.
export default defineConfig(({ command }) => {
  if (command === 'build') rmSync('assets', { recursive: true, force: true });
  return { root: 'app', base: './', server: { host: true }, build: { outDir: '..', emptyOutDir: false, chunkSizeWarningLimit: 1500 } };
});
