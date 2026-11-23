import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/**
 * Rewizja modelu do nagłówka dziennika (format 2): `git rev-parse --short HEAD` + „-dirty”, gdy są
 * niezatwierdzone zmiany (także nowe pliki). Bez gita – „nieznana”. Liczona raz przy starcie Vite / Vitest.
 */
function modelRevision() {
  try {
    const opts = { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] };
    const hash = execSync('git rev-parse --short HEAD', opts).toString().trim();
    const dirty = execSync('git status --porcelain', opts).toString().trim() !== '';
    return hash ? hash + (dirty ? '-dirty' : '') : 'nieznana';
  } catch {
    return 'nieznana';
  }
}

export default defineConfig({
  define: {
    __MODEL_REVISION__: JSON.stringify(modelRevision()),
  },
  build: {
    rollupOptions: {
      input: {
        sim: resolve(import.meta.dirname, 'index.html'),
        inputTest: resolve(import.meta.dirname, 'input-test.html'),
        makietaP2: resolve(import.meta.dirname, 'makieta-p2.html'),
      },
    },
  },
  test: {
    include: ['test/**/*.test.js'],
  },
});
