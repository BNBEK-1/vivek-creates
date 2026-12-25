# Phase 2 Plan — Local Document Extraction

Status at Phase 2.5. The rollout below is historical. Local extraction and worker verification are recorded in [progress](PROGRESS.md#phase-25). Use [the handoff](../PROJECT_HANDOFF.md) before resuming.

## Scope (per `docs/ROADMAP.md` & `docs/PHASE_2_READINESS.md`)

- Extract plain text locally from a validated **personal** PDF or DOCX inside a dedicated disposable browser Worker.
- Convert extracted text into `StructuredResume` with character-offset `Evidence` ranges.
- Handle failure states cleanly (`invalid`, `large`, `protected`, `scanned`, `empty`, `browser`, `cancelled`) with fixed user-facing messages free of document text.
- Prove document bytes, filenames, and extracted text stay in volatile browser memory only (no storage, logs, URL payloads, or network requests).
- Out of scope for Phase 2: ATS scoring (Phase 3), company research Worker (Phase 4), AI rewriting (Phase 5), PDF/DOCX export generation (Phase 6).

## Proposed Resource Budgets (lock before wiring PDF/DOCX parser libs)

| Limit                       | Value                          | Reason                                            |
| --------------------------- | ------------------------------ | ------------------------------------------------- |
| Max input file size         | 5,000,000 bytes (decimal 5 MB) | Matches existing Phase 1B intake limit            |
| Max PDF pages               | 10 pages                       | Covers standard resumes; bounds CPU and memory    |
| Max DOCX uncompressed total | 20,000,000 bytes (20 MB)       | Matches existing `docx.ts` limit                  |
| Max extracted characters    | 100,000 chars                  | Prevents runaway memory/DOM rendering             |
| Max sections                | 40 sections                    | Bounds structured output                          |
| Max entries per section     | 200 lines                      | Bounds editor/preview lists                       |
| Extraction worker timeout   | 10,000 ms (10 s)               | Allows local PDF/DOCX parsing without freezing UI |

## Guardrails

1. **Reject sample fixtures on personal path:** `assertPersonalResume(input)` refuses `input.sample === true`.
2. **Worker isolation + transferable bytes:** Pass `ArrayBuffer` + format only (no filename) to a dedicated lazy-loaded extraction Worker. Terminate worker on timeout, abort, replace, reset, or `pagehide`.
3. **Zero HTML execution:** Extract plain text only. Never inject extracted HTML (`dangerouslySetInnerHTML` forbidden).
4. **Preserve factual details:** Keep exact dates, numbers, amounts, employers, and qualifications. Flag uncertain headings and ambiguous reading order as warnings.
5. **Fixed error messages:** Never include parser exception messages or document snippets in errors.

## Planned Dependency Decisions (next step, require license + audit check)

| Format | Option                                                                    | Notes                                                                                                                                                               |
| ------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF    | `pdfjs-dist` (Apache-2.0)                                                 | Lazy-load worker chunk separately; verify CSP `worker-src 'self'` with no `unsafe-eval`.                                                                            |
| DOCX   | Reuse existing `@zip.js/zip.js` + `saxes` **OR** `mammoth` (BSD-2-Clause) | Reusing `@zip.js/zip.js` + `saxes` adds **0 new dependencies** and already enforces ZIP/XML security limits! Evaluate against `mammoth` before installing anything. |

## Verification Matrix (with synthetic fixtures only)

- Text-based PDF (1–2 pages) and DOCX
- Scanned / image-only PDF (returns `scanned` warning/error)
- Encrypted / password-protected PDF & DOCX (returns `protected`)
- Empty / whitespace-only document (returns `empty`)
- Malformed / truncated / renamed files (returns `invalid`)
- Oversized page count or > 100,000 chars (returns `large`)
- HTML/script-like text in resume (`<script>`, `<img onerror=...>`) rendered strictly as literal text
- Cancel mid-extraction, replace file, reset workspace, and `pagehide` drop references with zero stale callbacks
- Preview CSP & network privacy test: zero outbound requests carrying unique synthetic text markers

## Step-by-Step Rollout

1. **Done (this turn):** Baseline commit of Phase 1D, Phase 2 plan, typed contracts (`extraction.ts`), pure section detector (`sections.ts`), and unit tests (`sections.test.ts`).
2. **Next:** Implement zero-dependency DOCX XML text extractor reusing `docx.ts` (`@zip.js/zip.js` + `saxes`) inside the worker, plus unit tests.
3. **Then:** Review & install `pdfjs-dist` (exact version, license check, `npm audit`) and build lazy-loaded PDF text extraction worker.
4. **Then:** Wire personal-file extraction state/recovery UI and run full `lint` → `format:check` → `test` → `build` → `test:e2e`.
