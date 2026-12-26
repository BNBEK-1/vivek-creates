# Architecture

## Running today

The HTML entry loads src/main.tsx, which mounts App in React StrictMode. App controls the theme through src/lib/theme.ts. CSS variables drive Tailwind and the shared components. src/pages/Home.tsx composes the screen. The workspace owns its optional description disclosure. FileDropzone delegates intake to useResumePicker. A disposable browser worker handles document inspection. ResumeWorkspace combines the checked file with validated fields into an in-memory AnalysisInput. Editing invalidates that result. React renders the name as text. The @ alias points to src. Development and preview are bound to 127.0.0.1.

Feature folders group code that changes together. A parser change can be tested independently from the editor. TypeScript strict mode catches missing data before the bundle is built. The lockfile makes installs repeatable. Avoid global state until multiple features need the same in-memory state.

## Directory responsibilities

| Path                          | Responsibility                                           |
| ----------------------------- | -------------------------------------------------------- |
| src/components/ui             | Shared shadcn primitives, added on demand                |
| src/pages                     | Screen composition                                       |
| src/features/resume-parser    | File checks and local extraction                         |
| src/features/resume-analysis  | Evidence, local rubric and results                       |
| src/features/company-research | Optional public lookup boundary                          |
| src/features/optimization     | Grounded suggestions and review                          |
| src/features/export           | Local PDF and DOCX generation                            |
| src/hooks, src/lib, src/types | Shared React hooks, utilities and contracts              |
| src/store, src/styles         | Volatile state boundary and theme                        |
| worker                        | Hono public jobs API for Workers                         |
| designs, public               | Design references and intentionally public static assets |
| tests/unit, tests/e2e         | Vitest logic and Playwright browser checks               |
| docs                          | Scope, architecture and progress                         |

## Planned data flow

File → local parser → in-memory facts → local comparison with role and optional job description → reviewed edits → user-initiated download. Parsing and inference belong off the UI thread. Cancel active work and ignore stale callbacks after removal or replacement.

React Hook Form and Zod in jitless mode handle form state and validation. Motion and Lucide React belong with the first approved interaction or icon requiring them. Use PDF.js and Mammoth for extraction, WebLLM for optional browser inference, @react-pdf/renderer and docx for exports. Load heavy modules on demand. Review model size and origin before any download.

See the [local research path](#phase-4-job-research).

## Boundaries

A local Worker serves opted-in public job searches. The React store holds draft history. The preview permits same-origin connections only. Any new network permission needs a test and a documented purpose. See [security plan](SECURITY_PLAN.md).

## Phase 1C

App → BrowserRouter → Shell owns theme, validated sample access and the reset key. Home stays mounted but hidden off-route to preserve the checked file and React Hook Form fields. ResumeWorkspace sends explicit sample and validation changes up via callbacks. No document goes into router history. Navigation stores only generic recovery flags.

| Route                  | Component and entry condition                                      |
| ---------------------- | ------------------------------------------------------------------ |
| /                      | Home → ResumeWorkspace → FileDropzone                              |
| /analysis              | Workflow → Progress after explicit sample selection and submission |
| /results               | Results after the five-stage walkthrough completes                 |
| /editor                | Studio with reviewed or original draft after the walkthrough       |
| /export                | Studio → Settings and Paper after Continue to export               |
| /privacy, /about, /faq | Public information cards                                           |
| Other                  | Custom 404 with a Home link                                        |

Workflow uses React state and a pure history reducer. The last 50 draft snapshots support undo. An edit clears redo. Studio sends changes up with dispatch and receives the current draft via props. Page changes preserve edits and export settings while local view controls can reset. Closing or refreshing may trigger a native unsaved-change warning. Reset and pagehide release the session.

src/types/workflow.ts defines ResumeInput and JobTarget from validated fields. ResumeDocument contains ordered ResumeSection entries. AnalysisProgress tracks stage state. CompanyResearch, ATSScore, KeywordMatch and ResumeSuggestion describe illustrative data. ApplicationError maps to recovery guidance. ExportSettings describes display and output preferences. ExportService is a contract only.

src/features/resume-analysis/example.ts contains only fictional data and a cancellable walkthrough. It takes an AbortSignal and a progress callback, with no access to user files. It never calls a research provider. Only the personal intake has a research action.

## Phase 1D hardening

The initial page contains React Router, Home and local form checks. The Workflow chunk is requested on the first valid example submission. It remains mounted during in-app navigation so the reducer keeps the draft. Real-file validation does not need this chunk. Suspense covers loading and a React boundary provides a restart when rendering or chunk loading fails. Keep future errors domain-specific and avoid sending error details to a logger.

The reader validates metadata and asynchronously reads at most 5 MB. It transfers ownership of the ArrayBuffer with the format to a dedicated worker. The original filename stays out of worker messages. The worker repeats boundary checks before PDF or ZIP inspection. The six-second timeout spans reading and inspection. Disposal aborts pending reads, clears timers and terminates the worker.

A global file drop guard prevents browser navigation away from unsaved drafts. The picker handles local file selection. Apply the same ownership and cleanup rules to [future ports](PHASE_2_READINESS.md).

## Phase 2.5 local processing

Validation and optional extraction use independent disposable module workers. Both transfer bounded file bytes and format. Validation runs at selection. After form submit the personal workspace shows an explicit extraction action. The shared extraction deadline includes file reading. The extraction worker calls one text adapter then detects headings and records ranges in normalized text. React receives only structured output, warnings and evidence on success. The preview compares those entries against the current pasted description in browser memory. Prepared form invalidation unmounts the preview and releases the job. Clearing only extracted text preserves the checked file.

Read [the handoff](../PROJECT_HANDOFF.md) for file-level responsibilities. The older Phase 2 design contracts describe architecture intent. The current contracts live in src/features/resume-parser/extraction.ts and src/types/workflow.ts.

## Phase 3 personal results

After validation the user explicitly starts extraction. ExtractedPreview owns its worker lifecycle and renders normalized text. The inline comparison and the dashboard share the same evidence rules. The results action runs analyze on the bounded structured resume and optional description. The pure TypeScript engine runs synchronously in the browser. Rerendering the dashboard uses the existing report. Parsing stays in its disposable worker.

- In src/features/resume-analysis, normalize.ts associates entries with parser ranges. vocabulary.ts owns tokens and aliases, including the heading exclusion shared with the parser. requirements.ts reads priority and uncertainty. evidence.ts selects one source per term using work.ts for bounded action and output checks. match.ts adapts evidence to the compact preview.
- alignment.ts computes the three role categories. health.ts checks structure, contributions and entry length independently. rubric.ts defines contracts, validates configuration and rounds category points. engine.ts decides whether to show a total. recommendations.ts deduplicates grounded prompts. [Scoring rules and example](ATS_SCORING.md).
- ResumeWorkspace passes a report callback to ExtractedPreview. App owns one ephemeral personal report with company and title for display. The existing /results route accepts that report only outside sample mode. PersonalResults uses the shared screen shell, cards and disclosures. Only the fictional workflow can reach the sample editor and export preview.
- Review links return to the mounted workspace. Editing the request, clearing text, replacing or removing the file, resetting, changing mode or leaving the page releases stale results. A new page load cannot reconstruct them. File bytes, entry text, description, findings and tips stay outside history, query strings, network payloads, console, browser storage and recordings. Render excerpts as untrusted React text. Use only synthetic data for tests and screenshots.

## Phase 4 job research

Personal upload → ResumeWorkspace → JobSearch (target and callbacks only) → explicit lookup → same-origin Hono API → fixed public board → ranked, bounded listings → local filters → review and confirmation → existing ExtractedPreview and score engine.

- src/features/company-research/directory.ts is the reviewed registry shared by both runtimes. contract.ts has the strict request and bounded response models. client.ts explicitly constructs the two-field request, validates attribution and infers filter labels. JobSearch owns temporary provider results, consent, draft and cancellation. The workspace stores a separate confirmed copy and a health-only flag. The manual field is never populated from a provider.
- worker/index.ts owns methods, capacity, request lifecycle and error responses. security.ts chooses the loopback or production trust boundary. bounds.ts owns stream limits. provider.ts defines the adapter contract. greenhouse.ts reads the index and matching details. rank.ts orders titles. description.ts extracts text and passages while reusing the local vocabulary. Wrangler runs separately from the browser extraction worker.
- Company and role edits remount lookup and clear confirmation. Manual edits also clear confirmation. Changing an analysis input, source or health choice revokes the previous handoff. The dashboard receives title, official URLs, provider, edited indicator and check time with the local report. User edits remain browser-only. The request builder takes only company and job title as business fields. Same-origin calls expose ordinary transport metadata to the research service. Read [provider limits](COMPANY_RESEARCH.md), [protocol](API_REFERENCE.md) and [security gates](SECURITY_PLAN.md).
