import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { sqliteTriviaApiPlugin } from './viteSqlitePlugin.ts';

// https://vite.dev/config/
export default defineConfig({
  // Relative base ensures assets and lazy-loaded trivia JSON work on any GitHub Pages subpath
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss(), sqliteTriviaApiPlugin()],
});
