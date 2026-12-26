# Public job research

The optional path looks for public English job titles on a [verified board](SUPPORTED_COMPANIES.md). An applicant can paste their own description or choose resume health at every step. [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) documents the public GET endpoints. The adapter has no submission functionality. It uses one index and at most five detail calls. No automated browsing of application sites, polling or search providers.

## Local setup

Use the project Node version, the checked-in lock and npm ci for a fresh install. The Worker needs a local workerd binary matching the host. Use two PowerShell terminals in the primary repository.

1. Set $env:WRANGLER_SEND_METRICS='false' and run **npm run dev:worker**. Wrangler local runtime ko loopback par chalata hai. Check http://127.0.0.1:8787/api/health for the ok response.
2. Run **npm run dev**. Vite app ko http://127.0.0.1:5173/ par serve karta hai. Vite forwards just the two API paths. Use the numeric loopback URL for consent checks. For production asset checks, run npm run build then npm run preview -- --port 4174 instead of the dev client.
3. Select a synthetic personal PDF or DOCX. Use fictional inputs. Enter a company and short role. Open Find matching jobs, check the exact company and role and agree before pressing Search Greenhouse. Closing the lookup or editing the target clears consent. Cancel stops waiting and aborts outstanding reads where possible. Retry asks for the same lookup. An already received provider request can still finish.
4. Review the five highest-ranked titles. Location is substring matching on the provider label. Experience uses explicit title words only. Both filters run in the browser on the returned subset. Check the location and actual tenure requirements in the full description. Change filters before concluding a role is absent.
5. Select a job, read or edit the plain-text copy and confirm it. The original manual input remains separate. Change or remove the listing to switch back. Resume health bypasses both drafts. Revalidate and extract locally. On the dashboard follow the source link and check the edit label. An unsupported vocabulary gives only health feedback. [Scoring](ATS_SCORING.md) uses the confirmed text exactly as supplied to the extractor preview.
6. Changing company, role or manual description clears the selection. Changing scoring inputs invalidates the prepared handoff and report. Reset, file replacement and page exit discard lookup references. The component reuses public results for the current target for two minutes on repeat lookup. Refresh explicitly requests fresh consent. No query history is written to disk.

## Ranking and coverage

The provider resolves aliases, builds source attribution, normalizes descriptions and surfaces typed errors. An index of public titles is ranked locally in the Worker. Role text stays out of provider URLs. The vocabulary handles English abbreviations including SWE/SDE, ML, AI and frontend/backend variants. Job and query must agree on internship. Explicitly senior roles are excluded for junior and intern searches. A general request can surface a lower-ranked senior title. A missing seniority label stays unspecified. AI and ML can be related. No similarity implies hiring eligibility.

Normalized equality earns 100 ranking units, shared core words 70 and related terminology 40. A senior title on an unspecified search loses 20. Explicit entry alignment adds 10. Break ties by public ID. These internal sorting values are independent of resume match points. ID duplicates collapse. Filtering occurs after the first five candidates are chosen. Listings with missing or overlong text are omitted with an incomplete status. No pagination or alternate provider is enabled.

Descriptions use a streaming HTML tokenizer after decoding the Greenhouse wrapper. Keep list and heading breaks and omit executable containers. Excerpts are short source passages around recognized headings, education and experience phrases, plus explicit vocabulary hits. They may include adjacent text. They cannot substitute for the full posting. General employer prose may mention technologies or benefits. Review the exact lines before confirming. Only the chosen text feeds Phase 3. Check the official posting for closing dates, currency, location and factual completeness.

## Verification and dependencies

Automated tests use synthetic boards and intercepted same-origin responses. Run **npm test -- tests/unit/research.test.ts** for Worker contracts and **npm run test:e2e -- tests/e2e/research.spec.ts** on a fresh build for form, consent, privacy and scoring. CAPTURE=1 enables synthetic Chromium screenshots under designs/screenshots/phase-4. Live verification is a separate manual check using a directory company and public title. Availability changes over time.

Hono handles routing. htmlparser2 and entities handle inert markup and HTML references. These three packages are MIT licensed. Wrangler is development-only under MIT OR Apache-2.0. The lockfile includes platform-specific workerd and image tooling with additional terms including LGPL. Review binary licenses before redistribution. Zod is shared. The frontend imports contracts and records only, with no Worker secrets or parser libraries in the client lookup module.

## Public release gate

See [API contract](API_REFERENCE.md) and [security plan](SECURITY_PLAN.md). This milestone targets local use. Hosting, a browser challenge integration and data handling review need separate approval. Use the local manual workflow if the service fails.
