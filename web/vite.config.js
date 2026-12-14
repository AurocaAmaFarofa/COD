import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Em dev, /api vai para o back-end local: mesma origem, então o cookie de sessão funciona sem CORS.
    // API_PROXY troca o endereço quando a porta 3000 já está ocupada (ex.: o back-end no Docker).
    proxy: {
      '/api': process.env.API_PROXY || 'http://localhost:3000',
    },
  },
})
