# Release Checklist — vivek.creates

Branch: `integration/antigravity-review` · Status: **READY FOR INDEPENDENT CODEX REVIEW** (local only; no deploy, push, or paid services).

## Verified Complete

- [x] `npm run lint` (`0` errors, `0` warnings)
- [x] `npm run format:check` passes across all files
- [x] `npm test` passes (**15/15 files, 166/166 unit & round-trip tests**)
- [x] `npm run build` passes strict TypeScript (`tsc --noEmit`) and Vite production bundle (`index.js` `485.54 kB`)
- [x] `npm audit` reports `0 vulnerabilities`
- [x] Security scan finds zero leaked keys, `console.*`, `innerHTML`, `eval`, or unapproved storage
- [x] Main app & extraction workers enforce `script-src 'self'` (no `unsafe-eval`); `'wasm-unsafe-eval'` isolated strictly to `model.worker`
- [x] Chromium Playwright suite passes **70/70** covering Phases 0–6 (including Phase 3 scoring, Phase 4 mocked/local research, Phase 5 editor & Local AI fallback, Phase 6 PDF & DOCX downloads)
- [x] Clean local Git checkpoints on `integration/antigravity-review` (zero remote push)

## Required Before Merging / Public Release

- [ ] Merge `integration/antigravity-review` into `main` after independent Codex review
- [ ] Re-run Firefox and WebKit Playwright suites (`npm run test:e2e -- --browser=all`) on a standard unrestricted host
- [ ] Choose and commit an open-source `LICENSE` file
- [ ] Add a verified private security contact in `SECURITY.md`
- [ ] Configure real Cloudflare Worker bindings (`APP_ORIGIN`, `TURNSTILE_SECRET`, `RATE_LIMIT`) before deploying Phase 4 publicly
- [ ] Explicitly decide whether to ship optional offline AI weights (`npm run model:prepare -- --approve-214MB`)

## GitHub Publication Checklist

- [ ] Verify `git status -sb` is clean and no `.env`, `.dev.vars`, `*.pem`, `*.key`, personal resumes, or `designs/screenshots/` are tracked
- [ ] Run `git check-ignore -v .env .dev.vars resume.pdf designs/screenshots/test.png` to confirm ignore rules
- [ ] Confirm `LICENSE` exists at repo root and `README.md` / `SECURITY.md` links resolve cleanly
- [ ] Merge `integration/antigravity-review` to `main` locally and run final `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, and `npm audit` before pushing
