# Production preview performance

Lighthouse 13.9.1 measured Home on the local Vite production preview at 127.0.0.1:4199. The harness used a fresh Playwright Chromium instance for each run, the mobile form factor and default simulated throttling. These are local lab measurements, not production traffic or authenticated workflow scores.

| Run                  | Performance | Accessibility | Best practices | SEO |   FCP |   LCP | Blocking time | CLS |
| -------------------- | ----------: | ------------: | -------------: | --: | ----: | ----: | ------------: | --: |
| Baseline             |          57 |           100 |             96 |  83 | 0.8 s | 7.5 s |        780 ms |   0 |
| Final 1              |          98 |           100 |            100 |  92 | 0.8 s | 1.5 s |        150 ms |   0 |
| Final 2              |         100 |           100 |            100 |  92 | 0.8 s | 1.4 s |         70 ms |   0 |
| Final 3              |          99 |           100 |            100 |  92 | 0.8 s | 1.4 s |        140 ms |   0 |
| Median of final runs |          99 |           100 |            100 |  92 | 0.8 s | 1.4 s |        140 ms |   0 |

All four median scores reached the requested targets. A prior intermediate run under concurrent tests measured 93, 100, 100 and 92. Compare raw before.json, after.json and final1.json through final3.json in designs/screenshots/phase-1d. Testing tools were isolated from the application manifest and bundle.

## Changes and tradeoffs

- The approved 1280 × 960 PNG was 1,095,997 bytes. The same artwork encoded as WebP is 47,496 bytes, about 96% smaller. Keep the original PNG. The HTML preloads the WebP and uses a small icon. Preserved image dimensions avoid layout shift. A future build can avoid copying the unused source PNG to dist.
- Entry JS moved from 453,133 to 443,161 bytes, 140,240 bytes with local gzip. Workflow is a separate 14,702 byte chunk, 5,477 gzipped. Validation worker is 132,384 bytes, 45,982 gzipped. CSS is 31,346 bytes, 8,126 gzipped. These are file sizes and calculated gzip sizes, not a claim about transport compression. The two local variable fonts total 72,900 bytes. The initial page retains form validation to avoid delaying input.
- Zod uses its CSP-compatible path. Form fields use scoped watches and editor history is bounded to 50 snapshots. Route state stays alive on purpose. Review large document history costs before adding processing.
- Added a page description and robots resource. Lighthouse reported a CSP violation while fetching robots.txt internally. An independent request returned HTTP 200 with the expected directives. Kept connect-src blocked. Check the public response on a future host.
- Remaining diagnostics include unused JavaScript, render-blocking CSS, network dependencies and image size relative to the mobile display. Consider responsive source sizes after checking visual quality. The audit did not change throttling or disable security controls to raise scores.
