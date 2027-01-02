import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/* Live mode: the browser talks to one origin, and /api goes on to Nest. The Host header stays,
   because it picks the workspace. vite preview uses the same proxy */
const api = process.env.API_PROXY_TARGET || 'http://localhost:3001';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  /* An object, not the string shorthand: that one rewrites Host */
  server: { proxy: { '/api': { target: api } } },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
