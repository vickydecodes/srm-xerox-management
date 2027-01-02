import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"



export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
  },
  optimizeDeps: {
    include: ['docx-preview'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('@mui/x-charts')) return 'mui-charts';
          if (id.includes('@mui/x-date-pickers')) return 'mui-pickers';
          if (id.includes('@mui/') || id.includes('@emotion/')) return 'mui-core';
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
            return 'react-vendor';
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      // eslint-disable-next-line 
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    exclude: ['**/node_modules/**', '**/src/e2e/**'],
    testTimeout: 15000,
  },
})
