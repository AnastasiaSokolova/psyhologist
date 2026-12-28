import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { articlePages } from './build/articlePages.js';

export default defineConfig(({ mode }) => ({
  plugins: [react(), articlePages(loadEnv(mode, process.cwd(), 'VITE_'))],
  // Served from the domain root on Cloudflare Pages. Absolute asset URLs keep the SPA fallback
  // (unknown paths → index.html) working for any path depth.
  base: '/',
  build: {
    rollupOptions: {
      // One HTML page per language: / (Ukrainian) and /en/ (English). Same app, different <head>.
      input: ['index.html', 'en/index.html'],
    },
  },
}));
