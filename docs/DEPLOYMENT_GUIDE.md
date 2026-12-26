# Deployment Guide — vivek.creates

Status: **Local-only repository.** No deployment, publishing, GitHub push, or paid services have been performed.

## 1. Static Frontend Build (`dist/`)

```powershell
npm ci
npm run lint
npm run format:check
npm test
npm run build
```

Serve `dist/` over HTTPS with SPA fallback to `/index.html` and configure equivalent headers from `vite.config.ts`:

- Default app & extraction workers: `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; worker-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'`
- Dedicated `model.worker` JS asset only (if optional WebLLM is enabled): `script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'none'`
- Security headers: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## 2. Optional Company Research Worker (`worker/`)

Local development uses Wrangler loopback (`npm run dev:worker`, `127.0.0.1:8787`, `LOCAL=1`). Before any public production deploy:

1. Set Cloudflare Worker secret/env bindings: `APP_ORIGIN` (HTTPS origin), `TURNSTILE_SECRET`, `RATE_LIMIT` binding. Do **not** set `LOCAL=1` in production.
2. Verify `worker/security.ts` rejects bad origins, missing Turnstile tokens, mismatched hostnames/actions, and rate-limit bursts (`429`).
3. Keep `Cache-Control: no-store` and suppress raw request/response logs.

## 3. Optional Offline AI Model Pack (`scripts/prepare-local-model.mjs`)

Model files are excluded from Git and not bundled automatically. Only if explicitly approved:

```powershell
npm run model:prepare -- --approve-214MB
```

This downloads pinned `SmolLM2-360M-Instruct-q4f16_1-MLC` (`Apache-2.0`, ~`214 MB`) and verifies SHA-1/SHA-256 hashes before writing `public/offline-ai/resolve/main/ready.json`.

## 4. Pre-Launch Checklist

Complete all items in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) (`LICENSE`, `SECURITY.md` contact, cross-browser check, visual export review).
