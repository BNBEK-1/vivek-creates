# vivek.creates | Local engineering handoff

## Integration branch in progress

Continue in this repository on integration/antigravity-review. The clean primary and reference trees diverged after Phase 1D. The reference on Desktop is read-only. Use the [integration report](docs/INTEGRATION_REPORT.md) for the file-level decisions. Phase 3 and opt-in Phase 4 remain authoritative. The editor lives in the current extracted review and uses the confirmed or manual description and the same rubric. Results link to /#personal-editor with no draft in history. Editing invalidates stale results. Clear or replace releases history. Export uses the current draft only. Do not accept Desktop's old release verdict or assume that the local AI engine ran.

Current verification is in [progress](docs/PROGRESS.md#integration-review). No model weights were authorized, installed or tested. Inference must stay separately consented and optional. Any public launch, license choice, paid service or publication requires explicit approval.

## Open this workspace

Primary directory on this machine is C:\Users\HP\Documents\Codex\2026-12-24\new-chat-16\vivek-creates. Verify with git status -sb and git log -2 --oneline. Phase 4 follows the local Phase 3 checkpoint on main.

The older copy at `C:\Users\HP\OneDrive\Desktop\vivek-creates` has the same Phase 1D parent and its own uncommitted changes. Before stabilization both tracked 94 paths. SHA-256 comparison of tracked and nonignored untracked files found 16 older local changes and 25 primary changes. The two manifests and lockfiles matched. All older paths were present in the primary. Twelve files differed in content. The older parser called extractors directly. Its PDF loader, heading detector, preview, contracts, extraction tests and workspace integration are earlier variants. README, scoring notes, progress, roadmap, Playwright and Vite config also diverged. The primary added the extraction worker, matcher, comparison component and matcher tests. The old tree is retained in place. Compare any subsequent edits individually before copying. Generated and ignored files were outside this comparison.

Read AGENTS.md, SECURITY.md and docs/ROADMAP.md first. Use the integration entry in [progress](docs/PROGRESS.md) for current verification. Earlier task plans describe the point in time when they were written.

## Objective and delivery boundary

Help applicants tailor a truthful, single-column resume to a specific job while keeping their file and edits on their device. The intended workflow covers local intake, evidence-based comparison, optional consent-based company context, user-reviewed wording improvements and deliberate local PDF/DOCX export. Keep costs at zero, preserve factual details and give the applicant final control.

| Milestone | Actual state                                                                                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0         | Local tooling, strict TypeScript, tokens, test runner and preview security policy in place                                                                                                                                        |
| 1A        | Responsive Home, local artwork, navigation, FAQ, theme and shared controls                                                                                                                                                        |
| 1B        | Single PDF/DOCX intake, replacement, validation, form checks and reset                                                                                                                                                            |
| 1C        | Guarded fictional walkthrough through review and template preview. Undo, redo and user edits work. File generation is disabled.                                                                                                   |
| 1D        | Frontend and security audit recorded in docs. Browser evidence is historical and local.                                                                                                                                           |
| 2         | Opt-in PDF and DOCX text extraction on personal uploads, normalized sections, evidence ranges and warnings                                                                                                                        |
| 2.5       | Recovery checkpoint. See [issues](docs/KNOWN_ISSUES.md) and [verification](docs/PROGRESS.md#phase-25)                                                                                                                             |
| 3         | Local match and resume health dashboard. [Formula, evidence and examples](docs/ATS_SCORING.md).                                                                                                                                   |
| 4         | Local opt-in Greenhouse research and confirmed scoring. Production approval pending.                                                                                                                                              |
| 5–6       | Integrated PersonalEditor, deterministic suggestions, gated WebLLM worker (`@mlc-ai/web-llm@0.2.89`), PDF (`pdf-lib`) & DOCX (`docx`) export, `166/166` unit tests, `70/70` Chromium E2E. **READY FOR INDEPENDENT CODEX REVIEW.** |

## Setup and commands

Use Node 22.13+ on 22.x or Node 24+, npm 10+, and the pinned package-lock.json. Audit host used Node 24.21.0 and npm 11.19.0. Fresh clone mein `npm ci` lockfile ke exact packages install karta hai. Existing node_modules replace hote hain. `npx playwright install chromium firefox webkit` matching browser binaries download karta hai. Browser cache user-specific hai. Use only synthetic fixtures. Run one preview suite at a time.

| Command                                                                            | What it checks                                                                                                                                   |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                                                                      | Vite local UI on http://127.0.0.1:5173/ by default. HMR supports development.                                                                    |
| `npm run lint`                                                                     | ESLint checks source rules, hooks and logging restrictions.                                                                                      |
| `npm run format:check`                                                             | Prettier checks consistency. Format only files being edited with `npm exec --offline -- prettier --write path`.                                  |
| `npm test`                                                                         | Vitest runs isolated parser, validation, evidence and draft tests.                                                                               |
| `npm run build`                                                                    | Runs `npm run typecheck` then Vite production bundling including worker assets.                                                                  |
| `npm run test:e2e`                                                                 | Playwright runs Chromium on the built preview. Vite preview starts and closes in the runner process. Reserve 127.0.0.1:4174 or set PREVIEW_PORT. |
| `npm run test:e2e -- --browser=firefox` and `npm run test:e2e -- --browser=webkit` | Repeat in the other installed engines. Use `--browser=all` for all three.                                                                        |
| `npm run test:e2e -- tests/e2e/extraction.spec.ts --browser=all`                   | Focused parser regression run after building.                                                                                                    |
| `npm run preview`                                                                  | Manual production verification on the port printed by Vite. Check the response headers.                                                          |
| `npm audit`                                                                        | Review lockfile advisories after dependency changes and before release. Review licenses and additions before installing.                         |

## Code map and data flow

- `src/main.tsx` mounts StrictMode and the error boundary. `App.tsx` owns BrowserRouter, theme, sample authorization and reset. Home stays mounted through internal navigation. Theme alone can persist.
- `src/pages/Home.tsx`, `src/components/` and `src/components/ui/` compose navigation, FileDropzone, controls, dialogs and recovery. `src/lib/` holds theme, questions and utilities. `src/styles/` holds global tokens and screen CSS. `designs/` and `public/` contain local assets.
- `src/features/optimization/ResumeWorkspace.tsx` coordinates React Hook Form, workspaceSchema.ts, the checked file and the prepared in-memory request. Target changes invalidate prepared data. Avoid copying these fields into URL or history.
- `src/features/resume-parser/` owns fileSelection, useResumePicker, validate, validation.worker and inspect. Its extraction.ts defines contracts and budgets. extract.ts reads bytes with an abortable FileReader, transfers ownership to extraction.worker.ts and terminates it on settlement. pdfExtract.ts loads local PDF.js modules on demand. docx.ts checks the ZIP package and gives docxExtract.ts the main XML. sections.ts records offsets into normalized text. ExtractedPreview.tsx owns opt-in progress, retry and clearing.
- `src/features/resume-analysis/match.ts` compares supported terms and aliases with entry excerpts. Comparison.tsx expands source evidence. Statuses are Mentioned, Review and Not found. Evidence indicates text presence. See [matching policy](docs/ATS_SCORING.md).
- `src/pages/Workflow.tsx`, `src/features/resume-analysis/example.ts`, `src/features/optimization/Studio.tsx` and `src/store/draft.ts` handle the illustrative demo, progress, review history, A4 preview and template preferences. The personal path ends at the local results dashboard. See [Phase 3 architecture](docs/ARCHITECTURE.md#phase-3-personal-results). Keep illustrative values isolated.
- Public routes are /, /privacy, /about and /faq with a fallback 404. An in-memory personal report also grants access to /results. Explicit sample selection and validation gate the walkthrough at /analysis, /results, /editor and /export. Refresh loses the session. Review route guards before changing navigation.
- `src/types/workflow.ts` defines shared models. `tests/unit`, `tests/fixtures` and `tests/e2e` hold logic, synthetic files and browser checks. `tests/preview.ts` owns the preview lifecycle. `worker/` holds the local Hono API. `docs/` contains product, design, security and verification records.

## Stack and design

React 19, React Router 7, TypeScript 6 strict, Vite 8, Tailwind 4, React Hook Form 7 with Zod 4 and resolvers. Local fonts use Inter and Manrope. clsx and tailwind-merge compose styles. PDF.js uses pdfjs-dist 6.5.438. DOCX uses @zip.js/zip.js 2.28.1 and saxes 6.0.0. Vitest 5, Playwright, ESLint 10 and Prettier 3 cover quality checks. Exact runtime pins are @fontsource-variable/inter@5.3.2, @fontsource-variable/manrope@5.3.2, @hookform/resolvers@7.0.27, @zip.js/zip.js@2.28.1, clsx@2.1.1, pdfjs-dist@6.5.438, react@19.3.1, react-dom@19.3.1, react-hook-form@7.94.0, react-router@7.18.8, saxes@6.0.0, tailwind-merge@3.7.3, zod@4.6.7. Consult package.json and package-lock.json for exact versions, including optional native packages. Keep browser parsing separate from future Cloudflare Worker packages.

[Approved Figma file](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu) · [Foundations](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=4-266) · [Home desktop](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-82) See [frame notes](DESIGN.md). Keep the approved navigation, local airplane artwork, theme variables, keyboard semantics and 390, 834 and 1440 px references.

## Resource limits and implementation details

File selection uses decimal 5 MB. Validation owns a separate six-second budget. A successful check enables form submission. Personal extraction requires a second deliberate click. A single ten-second deadline covers reading, module loading, parsing and section detection. Limits are 10 PDF pages, 100,000 characters, 40 sections and 200 entries per section. Check warnings before relying on excerpts. DOCX processing additionally enforces bounded archive expansion, XML depth and path restrictions. Treat text as untrusted even after validation.

The React state model keeps one checked document in the workspace. Reset, removal and replacement invalidate the handoff. An epoch check protects against a late submit. On cancellation, timeout or error the controller removes listeners, closes the reader where active and terminates the disposable worker. Retry starts from the checked file. PDF.js loads as a local module inside that worker. Vite emits ES worker chunks. Keep dist/assets intact for production preview. The development server uses a separate module loader with HMR.

Shared navigation and information screens live in src/App.tsx. Keep existing visual references for [analysis](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=3-304), [results](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=3-462), [editor](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=3-728) and [export](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=3-1096). Review the local Greenhouse adapter and isolate credentials. Generation requires separate approval.

## Privacy and manual verification

1. Generate synthetic data using tests/fixtures/resumes.ts. Select a valid file, fill company and job title and paste an optional description. Submit, then explicitly start local extraction. Inspect both excerpts and clear results. Replace or reset and check for stale output.
2. Separately select the bundled fictional sample. Submit and open the demo. Cancel, retry, review and return Home. Replace with a synthetic personal upload of the same name. Verify that demo access is revoked. Use the sample flag as the boundary.
3. Keep files, text, job inputs, excerpts and drafts in volatile browser memory. Use text rendering, fixed error codes, local assets, strict CSP and bounded parsing. Keep sensitive values out of URLs, logs, persistence, telemetry, test recordings, repository and prompts. Logs and captures must use synthetic data only.
4. External research requires explicit consent and validated company and role only. Credentials belong in future Worker bindings. Follow [security policy](SECURITY.md). All further work stays local until separately approved.

## Phase 4 verification

140 unit cases, 204 browser runs and production build passed. See [progress](docs/PROGRESS.md#phase-4) for board checks and pending controls. Enable public job searches locally with npm run dev:worker alongside Vite. Hono, entities and htmlparser2 run in the API. Wrangler is the local toolchain.

## Phase 3 verification

Lint, format, strict production build, 106 unit tests and 189 Playwright runs passed (63 each in Chromium, Firefox and WebKit). See [progress](docs/PROGRESS.md#phase-3). Run the focused checks with npm test -- tests/unit/scoring.test.ts and npm run test:e2e -- tests/e2e/scoring.spec.ts after building.

## Phase 2.5 verification

71 unit cases and 57 browser scenarios on each of Chromium, Firefox and WebKit passed. See [current verification](docs/PROGRESS.md#phase-25) for release checks and the limits of the evidence. Each QA run uses only synthetic documents. In the personal path hidden editable data lives in memory until discard, reset or page exit. Use synthetic data even during troubleshooting.

## Continuing after handoff

Phase 4 ends after local verification. Run npm run dev:worker and npm run dev in separate terminals, then use http://127.0.0.1:5173/ with synthetic input. The first command starts Wrangler locally on 8787. The second runs Vite and proxies the health and research endpoints. [Workflow](docs/COMPANY_RESEARCH.md), [verified directory](docs/SUPPORTED_COMPANIES.md), [API](docs/API_REFERENCE.md), [verification](docs/PROGRESS.md#phase-4). Check manual and health-only paths with the Worker stopped. Role ranking never changes local resume scoring. Keep all providers outside the personal analysis boundary.

## Integration branch status (Phase 7 complete)

Branch `integration/antigravity-review` passed `npm run lint` (`0` warnings), `npm run format:check`, `npm run typecheck`, `npm test` (`15/15` files, `166/166` tests), `npm run build` (`index.js` `485.54 kB`), `npm audit` (`0 vulnerabilities`), and Playwright Chromium (`70/70` in `56.9s`). See [final audit](docs/FINAL_AUDIT.md), [privacy review](docs/PRIVACY_REVIEW.md), [release checklist](docs/RELEASE_CHECKLIST.md), [deployment guide](docs/DEPLOYMENT_GUIDE.md), and [local AI spec](docs/LOCAL_AI.md).

Next decision: review `integration/antigravity-review` independently, re-run `--browser=firefox` and `--browser=webkit` on an unrestricted host, choose an open-source `LICENSE`, and resolve [release gates](docs/RELEASE_CHECKLIST.md) before any merge or public deployment.
