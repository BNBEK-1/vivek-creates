# vivek.creates — One Resume. Every Opportunity.

A privacy-first, local-first resume optimization platform built with React, TypeScript, and browser workers. Upload a PDF or DOCX resume, analyze alignment against a target role or optional job description, review truthful wording suggestions, edit sections with undo/redo, and export clean single-column A4 PDF and DOCX documents—without accounts, databases, or permanent resume storage.

- **Live Demo (Static Mode):** https://bnbek-1.github.io/vivek-creates/
- **Repository:** https://github.com/BNBEK-1/vivek-creates
- **License:** [MIT License](LICENSE)

![vivek.creates Frontend Preview](docs/preview.png)

---

## 1. Project Overview

**vivek.creates** helps applicants tailor an existing resume to a specific company and job role while keeping personal files, extracted text, drafts, and edits in volatile browser memory only.

- No authentication, signup, subscriptions, or permanent resume database.
- Only the `light` / `dark` display preference persists in `localStorage`.
- Supports both a guarded fictional walkthrough (`Mira-Shah.pdf` / Northstar) and full personal PDF/DOCX processing (`<= 5 MB` decimal / `5,000,000` bytes).
- Optional public company job lookup runs through a separate Cloudflare Worker (Hono) allowlisting only `company` and `role` after explicit user consent.

---

## 2. Key Features

- **Bounded Local File Validation:** Validates one PDF or DOCX up to `5,000,000` bytes inside a disposable browser worker (`validation.worker.ts`) checking PDF envelopes and bounded OOXML/ZIP structures (entry count, uncompressed size, compression ratio, XML depth, and macro/DOCTYPE blocking).
- **Local Text Extraction:** Extracts plain text on-device (`extraction.worker.ts`) via `pdfjs-dist` and `@zip.js/zip.js` + `saxes` within a `10s` deadline (`10` PDF pages, `100,000` chars, `40` sections, `200` entries/section) and flags scanned/encrypted files cleanly.
- **Evidence-Based Local Scoring (`local-en-1.0.0`):** Deterministic 6-category rubric (`100` points total) with character/entry evidence, technical punctuation preservation (`C++`, `C#`, `.NET`), and a `30`-point health check when no job description is provided.
- **Personal Resume Editor:** Add, edit, remove, and reorder sections/entries; 50-snapshot Undo/Redo (`historyReducer`); reset confirmation; Live Preview; Original vs. Edited comparison; and live score recalculation.
- **Truthful Suggestions & Optional WebLLM:** Rule-based action-verb, grammar, clarity, and keyword-review suggestions with strict factual preservation checks—plus opt-in browser WebGPU inference (`@mlc-ai/web-llm`, `SmolLM2-360M-Instruct-q4f16_1-MLC`, `~214 MB`) isolated inside `model.worker.ts`.
- **Single-Column A4 PDF & DOCX Export:** Generates selectable-text PDFs (`pdf-lib`) and Word documents (`docx`) across **Classic**, **Modern**, and **Minimal** templates with sanitized filenames, configurable margins/font size, and blank personal metadata.
- **Optional Company Research API (`worker/`):** Same-origin Hono Worker querying verified public Greenhouse job boards with explicit consent, response bounds, `Cache-Control: no-store`, and rate limiting.
- **Accessible & Responsive UI:** Light and dark themes tested from `320px` to `1920px`, keyboard navigation, and strict Content Security Policy headers.

---

## 3. Tech Stack & Dependencies

All exact versions below are taken directly from [`package.json`](package.json):

### Runtime & Core UI

| Package                        | Version  | Purpose                                       |
| ------------------------------ | -------- | --------------------------------------------- |
| `react` / `react-dom`          | `19.3.1` | UI rendering & component tree                 |
| `react-router`                 | `7.18.8` | Client-side routing & guarded workflow routes |
| `react-hook-form`              | `7.94.0` | Form state management                         |
| `zod`                          | `4.6.7`  | Schema validation (`jitless` mode for CSP)    |
| `@hookform/resolvers`          | `7.0.27` | Connects Zod schemas to React Hook Form       |
| `clsx`                         | `2.1.1`  | Conditional class name utility                |
| `tailwind-merge`               | `3.7.3`  | Tailwind class conflict resolution            |
| `@fontsource-variable/inter`   | `5.3.2`  | Self-hosted variable UI font                  |
| `@fontsource-variable/manrope` | `5.3.2`  | Self-hosted variable display/heading font     |

### Document Parsing, Export, AI & Worker

| Package                    | Version            | Purpose                                                           |
| -------------------------- | ------------------ | ----------------------------------------------------------------- |
| `pdfjs-dist`               | `6.5.438`          | Client-side PDF text extraction                                   |
| `@zip.js/zip.js`           | `2.28.1`           | Bounded ZIP archive inspection & reading for DOCX                 |
| `saxes`                    | `6.0.0`            | Streaming XML validation & plain-text extraction for DOCX         |
| `pdf-lib`                  | `1.17.1`           | Pure-JS single-column A4 PDF generation                           |
| `docx`                     | `9.21.0`           | Local A4 DOCX generation                                          |
| `@mlc-ai/web-llm`          | `0.2.89`           | Optional browser WebGPU inference inside `model.worker.ts`        |
| `hono`                     | `5.0.6`            | Cloudflare Worker HTTP router (`/api/health`, `/api/research`)    |
| `htmlparser2` / `entities` | `12.0.0` / `8.0.0` | Server-side public job description text parsing & entity decoding |

### Build, Tooling & Testing (`devDependencies`)

| Package                                                         | Version                                     | Purpose                                                |
| --------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| `typescript`                                                    | `6.0.3`                                     | Strict TypeScript type checking (`tsc --noEmit`)       |
| `vite`                                                          | `8.4.6`                                     | Dev server, preview server, and production bundler     |
| `@vitejs/plugin-react`                                          | `6.4.0`                                     | React Fast Refresh & JSX transform                     |
| `tailwindcss` / `@tailwindcss/vite`                             | `4.3.5`                                     | Utility-first styling & design tokens                  |
| `vitest`                                                        | `5.1.2`                                     | Unit & round-trip document test runner                 |
| `@playwright/test`                                              | `1.66.1`                                    | End-to-end browser & privacy verification              |
| `eslint` / `@eslint/js` / `typescript-eslint`                   | `10.17.0` / `10.0.1` / `8.77.0`             | Static code & privacy guardrails                       |
| `eslint-plugin-react-hooks` / `eslint-plugin-react-refresh`     | `7.1.1` / `0.5.8`                           | React Hooks & HMR lint checks                          |
| `prettier`                                                      | `3.10.3`                                    | Code & Markdown formatting                             |
| `globals` / `@types/node` / `@types/react` / `@types/react-dom` | `17.15.1` / `24.19.5` / `19.3.4` / `19.3.0` | Environment globals & strict type definitions          |
| `wrangler`                                                      | `4.177.0`                                   | Local Cloudflare Worker runtime (`npm run dev:worker`) |

---

## 4. Prerequisites

- **Node.js:** `^22.13.0 || >=24.0.0` (verified on Node `24.x`)
- **npm:** `>=10`
- **Git:** For cloning and version control
- **Playwright Chromium (optional, for E2E tests):** Installed via `npx playwright install chromium --only-shell`

---

## 5. Project Structure

```text
vivek-creates/
├── .github/workflows/
│   ├── ci.yml                     # GitHub Actions CI: lint, format, unit tests, build, audit & Playwright
│   └── deploy-pages.yml           # Builds with VITE_BASE=/vivek-creates/ and deploys to GitHub Pages
├── designs/                       # Local SVG design assets (cloud, arrow)
├── docs/                          # Architecture, scoring rubric, security, privacy, audit & handoff docs
│   └── preview.png                # Empty-state frontend preview image shown in README
├── public/                        # Static public files copied to dist/ (_headers, flight.webp, icon.png, robots.txt)
├── scripts/
│   └── prepare-local-model.mjs    # Opt-in SHA-verified downloader for optional WebLLM weights (--approve-214MB)
├── src/
│   ├── App.tsx                    # BrowserRouter, theme controller, guarded routes & public info pages
│   ├── main.tsx                   # React StrictMode mount, global drag-drop guard & ErrorBoundary
│   ├── components/                # Shared UI primitives (ui/), Navbar, Footer, ThemeToggle & FileDropzone
│   ├── features/
│   │   ├── company-research/      # Opt-in job lookup client, contract, supported directory & JobSearch UI
│   │   ├── export/                # Local A4 PDF (pdf-lib) & DOCX (docx) generators, templates & ExportPanel
│   │   ├── optimization/          # ResumeWorkspace, PersonalEditor, suggestions, localAi, WebLLM worker & Studio
│   │   ├── resume-analysis/       # Six-part deterministic scoring engine, evidence matcher & PersonalResults
│   │   └── resume-parser/         # Bounded PDF/DOCX validation & extraction workers, section parser & ExtractedPreview
│   ├── lib/                       # Theme persistence (sole localStorage use), FAQ copy & class utilities
│   ├── pages/                     # Home landing page & guarded sample Workflow container
│   ├── store/                     # Pure bounded undo/redo draft history reducer (50 snapshots)
│   ├── styles/                    # Design tokens, controls, home, workspace & workflow stylesheets
│   └── types/                     # Shared TypeScript workflow, document, score & export contracts
├── tests/
│   ├── e2e/                       # Playwright browser specs (home, workspace, extraction, scoring, research, editor, export)
│   ├── fixtures/                  # Synthetic PDF & DOCX test generators
│   ├── preview.ts                 # Scoped Vite preview lifecycle helper for Playwright
│   └── unit/                      # Vitest unit & round-trip parser/export tests
├── worker/                        # Cloudflare Worker (Hono) research API, bounds, security & Greenhouse adapter
├── .env.example                   # Informational environment variable reference (no secrets)
├── AGENTS.md                      # Project engineering, privacy & verification rules
├── DESIGN.md                      # Figma layout & typography measurements
├── LICENSE                        # MIT License
├── PROJECT_HANDOFF.md             # Current engineering handoff & status
├── SECURITY.md                    # Security boundaries & vulnerability reporting
├── package.json                   # Exact scripts and pinned dependencies
├── playwright.config.ts           # Playwright browser configuration
├── tsconfig.json                  # Strict TypeScript configuration
└── vite.config.ts                 # Vite build, preview CSP headers & Worker proxy config
```

---

## 6. Installation & Setup

### Step 1: Clone the repository

```powershell
git clone https://github.com/BNBEK-1/vivek-creates.git
cd vivek-creates
```

### Step 2: Install exact dependencies

```powershell
npm ci
```

### Step 3: Install Playwright Chromium (required only for E2E tests)

```powershell
npx playwright install chromium --only-shell
```

### Step 4: Environment variables (optional)

No `.env` file or API keys are required to run the core frontend locally. See [`.env.example`](.env.example) for the documented configuration names:

| Variable / Binding      | Where Used                            | Purpose                                                                                  |
| ----------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------- |
| `VITE_BASE`             | `vite.config.ts` / GitHub Pages CI    | Base URL path (`/` locally, `/vivek-creates/` on GitHub Pages)                           |
| `WRANGLER_SEND_METRICS` | Local Wrangler CLI                    | Set to `false` to disable Wrangler telemetry                                             |
| `LOCAL`                 | `worker/wrangler.jsonc` (`env.local`) | Set to `"1"` only for loopback local development (`127.0.0.1`); never set in production  |
| `APP_ORIGIN`            | Production Cloudflare Worker          | Allowed HTTPS origin for production `/api/research` requests                             |
| `TURNSTILE_SECRET`      | Production Cloudflare Worker secret   | Server-side Cloudflare Turnstile verification secret (never place in client code or Git) |
| `RATE_LIMIT`            | Production Cloudflare Worker binding  | Platform rate-limiting binding for `/api/research`                                       |

---

## 7. Usage

### Run locally (Core Frontend)

```powershell
npm run dev
```

Open `http://127.0.0.1:5173` in your browser:

1. Upload a PDF or DOCX resume (`<= 5 MB`) or click **Try a sample resume**.
2. Enter target **Company** and **Job title** (and optionally paste a job description).
3. Click **Optimize My Resume** → **Extract text locally**.
4. Review evidence-based match results (**View match results** / **View resume health**), open **Personal Resume Editor** to accept/reject suggestions or edit entries with Undo/Redo, and download an A4 **PDF** or **DOCX** from the **Export** tab.

### Run optional local Company Research Worker (separate terminal)

```powershell
npm run dev:worker
```

Starts Wrangler on `http://127.0.0.1:8787` (proxied by Vite at `/api/health` and `/api/research`).

### Optional Local AI Model Weights (Explicit Consent Only)

```powershell
npm run model:prepare -- --approve-214MB
```

Downloads and SHA-verifies `SmolLM2-360M-Instruct-q4f16_1-MLC` (`Apache-2.0`, `~214 MB`) into `public/offline-ai/` (ignored by Git). Standard deterministic suggestions work without downloading any model.

### Verification & Quality Commands

```powershell
npm run lint           # ESLint (--max-warnings=0)
npm run format:check   # Prettier formatting check
npm test               # Vitest unit & round-trip tests
npm run build          # Strict tsc --noEmit + Vite production build
npm run test:e2e       # Playwright Chromium E2E tests against production preview
npm audit              # Dependency vulnerability check
```

### Command guide in Hinglish

| Command                | Kya karta hai aur kyun                                                          | Output ka matlab                                                        |
| ---------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `npm ci`               | `package-lock.json` se exact locked packages install karta hai                  | Clean exit matlab dependencies match ho gayi                            |
| `npm run dev`          | Local Vite dev server (`127.0.0.1:5173`) start karta hai                        | Printed URL browser mein khol kar app test kar sakte ho                 |
| `npm run dev:worker`   | Local Hono/Wrangler research API (`127.0.0.1:8787`) chalata hai                 | Company research endpoint locally test karne ke liye                    |
| `npm run lint`         | ESLint se code rules, Hooks aur privacy guards check karta hai                  | `0` errors/warnings matlab code rules pass                              |
| `npm run format:check` | Prettier formatting check karta hai                                             | `All matched files use Prettier code style!` matlab formatting sahi hai |
| `npm test`             | Vitest se unit, scoring, extraction aur round-trip export tests chalata hai     | Passed count aur `0` failures matlab sab logic pass                     |
| `npm run build`        | Pehle strict TypeScript (`tsc --noEmit`), phir `dist/` bundle banata hai        | `built in ...` matlab production build ready hai                        |
| `npm run test:e2e`     | Production preview (`127.0.0.1:4174`) par Chromium Playwright tests chalata hai | All passed matlab UI, routing, exports aur privacy checks pass          |
| `npm audit`            | Installed packages ko known security advisories se check karta hai              | `found 0 vulnerabilities` matlab koi known advisory nahi mili           |

---

## Documentation Map

- [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md) — Current handoff & milestone status
- [DESIGN.md](DESIGN.md) — Approved Figma references & layout measurements
- [SECURITY.md](SECURITY.md) & [docs/PRIVACY_REVIEW.md](docs/PRIVACY_REVIEW.md) — Security rules, CSP & privacy audit
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Detailed system & worker architecture
- [docs/ATS_SCORING.md](docs/ATS_SCORING.md) — Local scoring formula & evidence rules
- [docs/LOCAL_AI.md](docs/LOCAL_AI.md) — WebLLM worker isolation & factual safety limits
- [docs/FINAL_AUDIT.md](docs/FINAL_AUDIT.md), [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) & [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) — Release readiness & hosting guide
