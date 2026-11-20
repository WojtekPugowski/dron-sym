import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        sim: resolve(import.meta.dirname, 'index.html'),
        inputTest: resolve(import.meta.dirname, 'input-test.html'),
      },
    },
  },
  test: {
    include: ['test/**/*.test.js'],
  },
});
