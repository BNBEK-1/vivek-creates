# Phase 1D verification

## Reproduction

Use the checked-in project scripts from the workspace. Run these in order after installing the matching Playwright engines.

```sh
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e -- --browser=all --workers=4
npm audit
```

The build runs strict tsc --noEmit first. Production preview uses Vite on 127.0.0.1:4174 with the response policy in vite.config.ts. Integration coverage runs through Playwright against the built app. There is no separate integration script.

## Final results

- ESLint and strict TypeScript passed. Production bundle generated. Two Markdown tables needed formatting during report drafting. Prettier was rerun after the fixes.
- Vitest passed 50 of 50 cases in six files.
- Playwright passed 156 of 156 executions in 2.1 minutes, with 52 scenarios each in Chromium, Firefox and WebKit. No test was skipped. These are 52 unique browser scenarios, not 156 different features.
- npm audit returned zero known vulnerabilities for the project lockfile. No forced update was used.

## Coverage

- 320, 360, 375, 390, 430, 768, 834, 1024, 1280, 1440 and 1920 px. Home tests check both themes, art bounds, image sizes and overflow. Selected panel tests retain exact reference checks. Workflow tests check document width on all major views, errors and public pages.
- PDF and DOCX tests cover valid synthetic documents, drag and drop, invalid structures, swapped extensions, size, count, reset, replacement and reselection. A file named Mira-Shah.pdf is still a personal upload unless explicitly selected as an example.
- The workflow exercises validation, cancellation, retry, results, Back and Forward, review decisions, undo and redo, plain text rendering, overflow, zoom, entry and section changes, preview switching, templates, font size, margins, filename, disabled generation and Start over.
- Audit regressions cover clearing only target fields, cancel while reading, public links, skip focus, CSP, unsupported worker and failure to load the workflow chunk. Privacy assertions continue to reject unapproved requests. Browser tests use synthetic fixtures only.
- Axe-core 4.14.1 ran in Chromium against a production preview. 48 scans across 12 states, 390 and 1440 px, light and dark. Zero violations under WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice tags. A 390 × 380 viewport exercised a focused job description. This is a viewport approximation, not a physical keyboard test.
- Evidence lives under designs/screenshots/phase-1d. Open index.html for 48 PNGs. The raw accessibility result is axe-verified.json. All evidence is ignored by Git.

## Failures and corrections

The starting Chromium suite passed 39 browser cases. The first expanded browser runs exposed Firefox CSP diagnostics, WebKit SVG rounding, keyboard focus order and local blob reads. The first combined run of the expanded suite passed 155 of 156 executions. Clearing target fields could also clear a replacement in WebKit. The action now waits for file validation and edits five fields individually. The existing picker, geometry and privacy assertions were retained.

## Limitations

Playwright engines on Windows are not physical Safari, iOS or Android devices. Automated accessibility cannot certify screen reader behavior, touch comfort or every focus transition. The GitHub destination was checked as a link without publishing or sending data. Real extraction, ATS estimates, research, generation and AI were excluded.
