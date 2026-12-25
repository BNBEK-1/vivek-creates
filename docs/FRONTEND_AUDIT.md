# Phase 1D frontend audit

The audit covered the local React frontend. The baseline was a working tree without commits. No publish, push, external research or processing services were added. All screenshots and tests use synthetic inputs.

## Previous milestones

| Area         | Evidence                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Foundation   | Installed lockfile, strict TypeScript, lint, formatting, Vitest, Vite preview and Playwright run locally. The existing shared components use native controls and Tailwind.     |
| Home         | Original flight asset, selected panels, mobile navigation, anchors, disclosures and themes exercised. Exact geometry assertions at 390, 834 and 1440 remain enabled.           |
| Local intake | Actual file picker and drops, replacement, reset, invalid PDF, bounded DOCX, MIME, size and input lengths. No text extraction.                                                 |
| Workflow     | An explicitly selected example gates the walkthrough. Checked session loss, history, review decisions, editing, overflow, template preferences, reset and disabled generation. |

## Defects and fixes

Count by root cause, not by failing viewport or browser. Fourteen user-facing defects were corrected. The last two entries are hardening work and excluded from the defect count.

| ID  | Severity | Observation and cause                                                                                 | Change and verification                                                                                                                                                                                      |
| --- | -------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Medium   | Firefox reported a blocked dynamic-code probe during Zod schema creation.                             | Enabled jitless before object creation. Shell checks inspect errors. Audit test listens for CSP violations.                                                                                                  |
| 2   | Medium   | WebKit skipped links when tabbing from the beginning of the page.                                     | Explicit normal tab stops, including the skip link. Verified keyboard order, menu and Escape.                                                                                                                |
| 3   | Low      | WebKit truncated the fractional SVG width to 21 while Chromium rounded to 22.                         | A browser copy has a 22 px intrinsic width. CSS retains the fractional design size. The original stays intact. Checked image geometry.                                                                       |
| 4   | Medium   | The full-area picker overlay could intercept Cancel check.                                            | Only extend the hit area while idle. Hold worker script loading and click Cancel in a regression test.                                                                                                       |
| 5   | Medium   | Replacing the example left target data with no indication of its origin.                              | Identify retained example fields. A regression during the fix exposed a WebKit race. Wait for validation and clear just the five fields without touching the file. Exercise the same filename as the sample. |
| 6   | Medium   | Home copy promised working optimization and downloads.                                                | Describe the local check and preview flow. Verify disabled generation and actual personal-file messaging.                                                                                                    |
| 7   | Low      | Skip navigation on public and workflow pages appeared outside landmarks after navigation controls.    | Put it first in the header. Check focus and axe results.                                                                                                                                                     |
| 8   | Medium   | Template buttons used an accessible name different from their visible text and secondary description. | Keep the template as the name and reference secondary text as its description. Check axe and keyboard-accessible role selectors.                                                                             |
| 9   | Low      | Reset removed the focused button without returning to the picker.                                     | Restore focus to Upload after reset. Assert the destination in Playwright.                                                                                                                                   |
| 10  | Medium   | Oversized hero and favicon delayed the largest visible element.                                       | Deliver WebP and a separate small icon. Compare Lighthouse and image geometry.                                                                                                                               |
| 11  | Low      | Missing description and robots resource caused SEO diagnostics.                                       | Add an honest description and a static robots file. Check HTTP response. Lighthouse still flags its blocked internal fetch.                                                                                  |
| 12  | Medium   | A failed workflow chunk could leave the app without recovery.                                         | Add a React error boundary with a safe restart link. Test an aborted module request.                                                                                                                         |
| 13  | Low      | Narrow zoom controls and small mobile form text impaired touch use.                                   | Increase zoom button widths to 44 px, use 16 px mobile inputs and exercise narrow screens and zoom.                                                                                                          |
| 14  | Medium   | Dropping a file outside Home could navigate away from a draft.                                        | Guard file drag and drop at window level. Keep the picker handling local.                                                                                                                                    |
| H1  | Low      | WebKit represents reading a cloned File in a worker as a local blob request.                          | Transfer a bounded ArrayBuffer and format instead. Preserve strict request checks. No evidence of a network leak.                                                                                            |
| H2  | Low      | Demo-only JS loaded on every visit.                                                                   | Split Workflow at validated sample submission. The editor stays mounted to retain history between routes.                                                                                                    |

## Visual review

Figma MCP reported the Starter plan tool call limit for both context and screenshot. Signed-in browser review covered the 390 dark Home and 1440 selected file frame during this audit. Existing same-project visual references cover Foundations, Analysis, Results, Editor, Export, Privacy, About and FAQ. See [comparison notes](FIGMA_COMPARISON.md). The 404 has no supplied reference.

The original wordmark, artwork composition, Inter, Manrope and 8 px spacing system remain. Dark cards and drop surfaces follow the reviewed palette. The score and five stages remain illustrative. Real document facts take precedence over placeholder text in the design. Additional controls, disclosure text and responsive wrapping affect page height. Pixel identity for every theme and breakpoint is unverified.

## Remaining work

No known critical or high findings. Medium residual work is physical-device keyboard, touch and assistive technology testing. Low items include exact dark palette verification, optimizing remaining initial JS and rechecking robots diagnostics on the eventual host. Final hosting, licensing and a private vulnerability reporting channel must be resolved before publication.
