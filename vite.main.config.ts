// vite.main.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      // Tell Vite/Rollup strictly not to bundle better-sqlite3
      external: ['better-sqlite3'],
    },
  },
});