import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Repassa /api ao backend, para o cookie de sessão funcionar na mesma
    // origem (ADR 0007).
    // Os testes ponta a ponta apontam para outra porta (API_URL).
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:3000' },
  },
});
