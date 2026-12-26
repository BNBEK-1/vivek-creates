import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// This response applies only to the dedicated local inference worker.
// No eval permission is added to the application or the file extraction worker.
function modelPolicy(
  server: import('vite').ViteDevServer | import('vite').PreviewServer,
) {
  server.middlewares.use((req, res, next) => {
    const path = req.url?.split('?')[0] ?? ''
    if (
      /^\/(?:assets\/model\.worker-[\w-]+\.js|src\/features\/optimization\/model\.worker\.ts)$/.test(
        path,
      ) &&
      req.headers['sec-fetch-dest'] === 'worker'
    ) {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'none'",
      )
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader('X-Content-Type-Options', 'nosniff')
    }
    next()
  })
}
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'local-inference-policy',
      configureServer: modelPolicy,
      configurePreviewServer: modelPolicy,
    },
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '^/api/(health|research)$': 'http://127.0.0.1:8787' },
  },
  worker: { format: 'es' },
  preview: {
    host: '127.0.0.1',
    proxy: { '^/api/(health|research)$': 'http://127.0.0.1:8787' },
    headers: {
      'Content-Security-Policy': [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "font-src 'self'",
        "img-src 'self'",
        "connect-src 'self'",
        "worker-src 'self'",
        "frame-ancestors 'none'",
        "form-action 'none'",
        "base-uri 'none'",
      ].join('; '),
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.{ts,tsx}'],
  },
})
