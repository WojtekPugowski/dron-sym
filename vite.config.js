import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { modelRevision } from './tools/model-revision.mjs';

export default defineConfig({
  define: {
    // rewizja modelu = ostatni commit zmieniający pliki symulacji (tools/model-revision.mjs), liczona przy starcie Vite / Vitest
    __MODEL_REVISION__: JSON.stringify(modelRevision({ cwd: import.meta.dirname })),
    __KURS__: 'false', // paczka kursowa: vite.kurs.config.js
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
