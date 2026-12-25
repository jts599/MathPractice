import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the app works at any GitHub Pages project path
// (e.g. https://<user>.github.io/<repo>/) without extra configuration.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    watch: {
      // The project may live on a Windows drive under WSL, where inotify
      // events are unreliable; polling guarantees edits trigger HMR.
      usePolling: true,
      interval: 300,
    },
  },
});
