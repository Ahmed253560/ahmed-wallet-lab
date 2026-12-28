import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ahmed-wallet-lab/',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  server: {
    host: true
  }
});
