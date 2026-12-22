import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  server: { watch: { ignored: ['**/.tmp/**'] } },
  plugins: [react(), tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks: { charts: ['recharts'], motion: ['framer-motion'], database: ['dexie', 'zod'] },
      },
    },
  },
})
