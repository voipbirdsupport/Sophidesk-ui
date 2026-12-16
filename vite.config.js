import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Development/preview must stay local. Use a static Nginx deployment for LAN access.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.DEV_BACKEND_URL || 'http://127.0.0.1:8085',
          changeOrigin: true,
        },
      },
    },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
    build: { sourcemap: false },
  };
});
