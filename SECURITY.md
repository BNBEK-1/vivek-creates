# Security and privacy boundaries

## Current surface

A short-lived browser worker inspects one local PDF or DOCX. The picker clears the native value after selection. Replacement drops the previous file. Reset clears the file, fields and prepared input. No object URLs are created. The fictional bundled PDF follows the same checks. Structural validation cannot certify safety. Never execute a document or render its HTML. Preview CSP limits workers and connections to this origin and blocks form submission.

The theme module is the sole localStorage exception. Its fixed key accepts only light and dark through the UI. Storage failures fall back to in-memory switching. Persistence of filenames, file data, pasted text and role fields is prohibited.

## Mandatory rules

1. Keep file bytes, filenames, parsed text, job descriptions, drafts, scores and exports in browser memory only. Persist only an explicit user download. Clear references on discard and end of session. Release object URLs and stop parsing workers. Browser-managed memory reclamation timing is outside app control.
2. Keep personal content out of application logs, exception payloads, analytics, caches, browser databases, URLs, traces, screenshots, reports, cloud sync and source control. Work with synthetic fixtures only. Git ignore rules reduce accidental staging. Review every new file.
3. Keep credentials in future Worker secrets. A VITE_ value is visible in the browser bundle. Never embed secrets in HTML, source code or samples. See [Vite environment guidance](https://vite.dev/guide/env-and-mode).
4. Only an explicitly requested public research lookup may send company and role to the Worker. Validate both fields, show what will be sent, keep Turnstile tokens separate and drop unexpected input. Resume processing and rewriting stay local.
5. Parse untrusted files with strict resource limits. Render untrusted strings as text. Require approval before applying changes. Block invented claims.
6. Keep local dependencies locked. Run npm audit on dependency changes and before releases. Review advisories, update deliberately and repeat the checks.

## Report a vulnerability

Report security issues privately through GitHub Private Vulnerability Reporting at https://github.com/BNBEK-1/vivek-creates/security/advisories/new rather than opening a public issue. Share the affected version, impact and minimal synthetic reproduction. Exclude real resumes, keys, personal details and raw logs. If a credential leaks, revoke it at the provider and replace it before resuming use.

See the [security plan](docs/SECURITY_PLAN.md) for checks required before each capability ships.
