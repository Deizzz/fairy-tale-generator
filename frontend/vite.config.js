import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';
const host = process.env.VITE_HOST || 'localhost';
const watchPolling = process.env.VITE_WATCH_POLLING === 'true';

export default defineConfig({
  plugins: [react()],
  server: {
    host,
    port: 5173,
    watch: watchPolling ? { usePolling: true, interval: 400 } : undefined,
    proxy: {
      '/api': {
        target: backendUrl,
        changeOrigin: true,
      },
    },
  },
});
