# Local AI Engine (Optional WebLLM)

Status: Optional, opt-in browser inference using `@mlc-ai/web-llm@0.2.89` isolated inside `src/features/optimization/model.worker.ts`. Standard rule-based suggestions (`suggestions.ts`) always work without downloading or loading any AI model.

## Architecture & Trust Boundary

- **Worker isolation & strict CSP (`vite.config.ts`):** The main application and file extraction workers enforce `script-src 'self'` with zero `'wasm-unsafe-eval'`. Only `model.worker` (when requested with `Sec-Fetch-Dest: worker`) receives `script-src 'self' 'wasm-unsafe-eval'`, `connect-src 'self'`, `worker-src 'none'`.
- **Hardware detection (`localAi.ts`):** Checks `navigator.gpu`, `requestAdapter()`, `shader-f16` feature support, and `maxStorageBufferBindingSize >= 128 MB`. Unsupported browsers or adapters immediately fall back to standard mode.
- **Model selection & license (`modelContract.ts`):** Only **`SmolLM2-360M-Instruct-q4f16_1-MLC`** (`Apache-2.0`, ~`214 MB`, min ~`1 GB` GPU memory) is enabled. Other catalog profiles remain disabled until separately approved and pinned.
- **Explicit provisioning (`scripts/prepare-local-model.mjs`):** Never runs during install, dev, test, or build. Requires explicit `--approve-214MB` CLI flag, downloads from pinned Hugging Face / MLC revisions, and verifies SHA-1 / SHA-256 checksums for every weight shard and the WebGPU runtime WASM before writing `ready.json`.
- **Explicit UI consent (`LocalReview.tsx`):** Model loading requires explicit checkbox consent, displays a progress bar, supports cancellation (`worker.terminate()`), clears browser cache on request, and resets on `pagehide`.

## Structured Output & Factual Safety

- The worker constrains generation via JSON Schema (`{ "choice": 0..choices }`) with `temperature: 0`, `max_tokens: 32`, and resets chat context after every call (`engine.resetChat()`).
- The model can only select an index from already-validated `rule-based` candidates (`validateFactualPreservation` + source entry match). It cannot invent skills, employers, dates, percentages, or unverified text, and every recommendation still requires explicit user approval (`Accept reviewed change`).
