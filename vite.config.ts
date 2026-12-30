import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    // Fichiers hashés dans /static/ (cache immuable côté nginx), distincts
    // de public/assets/ dont les noms ne changent pas entre déploiements.
    assetsDir: 'static',
  },
})
