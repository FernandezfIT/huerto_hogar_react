import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      // Mismo origen; nunca quitar el prefijo /api.
      '/api': { target: 'http://127.0.0.1:8085' },
      '/v3/api-docs': { target: 'http://127.0.0.1:8085' },
      '/swagger-ui': { target: 'http://127.0.0.1:8085' },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js'
  }
})
