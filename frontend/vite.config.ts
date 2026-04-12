import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:5601',
      '/internal': 'http://localhost:5601',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
