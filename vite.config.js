import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  plugins: [
    {
      name: 'isolate-dev-dependency-cache',
      apply: 'serve',
      config(config) {
        // Explicit extra servers must not replace a running server's React chunks.
        // The config hook sees CLI overrides such as --host and --port too.
        const host = encodeURIComponent(String(config.server?.host ?? '127.0.0.1'))
        const port = config.server?.port ?? 5173
        return { cacheDir: config.cacheDir ?? `node_modules/.vite/${host}-${port}` }
      },
    },
    react(), 
    tailwindcss()
  ],
})
