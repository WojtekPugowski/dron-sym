import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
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
