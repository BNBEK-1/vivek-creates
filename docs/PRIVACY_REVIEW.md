# Privacy Review — vivek.creates (Primary Integrated Repository)

Date: 2026-12-26 · Branch: `integration/antigravity-review` (local only, zero deploy, zero push).

## Data Residency & Processing Boundaries

- **Resume upload & validation (`validation.worker.ts`):** Bounded to `5,000,000` bytes (decimal 5 MB). Transferred as an `ArrayBuffer` + format only; the original filename never crosses the worker boundary.
- **Extraction (`extraction.worker.ts`, `pdfExtract.ts`, `docxExtract.ts`):** Pure local browser extraction (`10s` shared deadline, max `10` PDF pages, `100,000` chars, `40` sections, `200` entries/section). Extracted text renders strictly as plain React text (`0` `dangerouslySetInnerHTML`).
- **Scoring & editing (`engine.ts`, `PersonalResults.tsx`, `PersonalEditor.tsx`):** Volatile React state and `historyReducer` (50 snapshots) in memory only. Editing, clearing, replacing, resetting, or `pagehide` clears stale reports and drafts.
- **Optional public company research (`worker/`, `JobSearch.tsx`):** Requires explicit user opt-in per lookup. Only validated `company` and `role` leave the browser to same-origin `/api/research`; resumes, extracted text, and job descriptions never cross this boundary. Server enforces Zod allowlists, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and suppresses raw request logs.
- **Optional local AI (`model.worker.ts`, `LocalReview.tsx`):** Isolated in `model.worker` (`script-src 'self' 'wasm-unsafe-eval'`). Requires `shader-f16` WebGPU, explicit checkbox consent, and SHA-verified local model pack (`--approve-214MB`). Model outputs only select among pre-validated rule-based options (`choice: 0..8`). Zero resume content goes to external AI services.
- **PDF & DOCX exports (`pdfExport.ts`, `docxExport.tsx`):** Generated locally (`pdf-lib`, `docx`) with blank personal metadata (`title`, `author`, `subject`, `description`, `keywords`). Temporary object URLs are revoked after triggering download.

## Browser Storage & Static Security Scan

Verified across `src/**/*.ts`, `src/**/*.tsx`, and `worker/*.ts`:

- `localStorage`: **Only** `src/lib/theme.ts` (`light` / `dark` display preference).
- `sessionStorage`, `indexedDB`, `document.cookie`: **0 matches**.
- `console.*`, `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, leaked API/private keys: **0 matches**.
- Preview CSP (`vite.config.ts`): `default-src 'none'`, `script-src 'self'`, `connect-src 'self'`, `worker-src 'self'`, `frame-ancestors 'none'`, `form-action 'none'`, `base-uri 'none'`.

## Remaining Privacy Gates Before Public Deployment

1. Add a real private security reporting contact in `SECURITY.md`.
2. Configure production Cloudflare Turnstile (`TURNSTILE_SECRET`, hostname & `action === 'research'` checks), `APP_ORIGIN`, and `RATE_LIMIT` bindings before exposing `/api/research` publicly.
3. Choose an open-source `LICENSE` and audit final Git history before any push to GitHub.
