import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The backend CORS origin is fixed, so fail instead of silently moving to another port.
    strictPort: true,
  },
})