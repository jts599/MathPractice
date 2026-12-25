import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the app works at any GitHub Pages project path
// (e.g. https://<user>.github.io/<repo>/) without extra configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
});
