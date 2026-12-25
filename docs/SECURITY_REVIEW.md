# Frontend privacy and security review

## Scope and evidence

Reviewed React state, form handoff, validation worker, router, browser event handling, preview headers, source and built assets. No accounts, server processing, model integration or persistent resume store. The Git repository had zero commits at review time. A local pattern scan of application, tests, docs and built JS found no common private-key headers or recognized credential patterns. There is no history to certify and a pattern scan cannot rule out every secret. The environment example has no populated values. Git ignores local credentials, private documents and QA artifacts, with an exception for the fictional Mira Shah PDF.

## Boundaries checked

- Intake accepts one PDF or DOCX up to 5,000,000 bytes. Check extension and declared MIME before reading. The cancellable reader passes the buffer and format to a module worker. The worker rechecks size, PDF envelope or bounded ZIP and XML structure. Validation times out after six seconds. No document text is rendered or extracted. No application object URLs are created.
- DOCX inspection caps entry count, depth, declared and streamed size, and compression ratio. No external references are resolved. A structural pass does not detect malware, prove full document validity or guarantee extractable text. Some unusual files can be rejected.
- Input markers in synthetic filenames, bytes and text fields were used to inspect requests, WebSockets, logs, URL and browser storage. Only application assets are expected over HTTP. WebKit exposed a local blob read in the earlier worker handoff. The final handoff uses transferable bytes instead. No test allowlist was relaxed.
- Only the display preference uses localStorage. Session history carries generic flags. Review decisions and drafts are volatile. Start over, pagehide, cancellation and replacement release references. Garbage collection and browser-managed caches are outside direct application control.
- Sample access requires an explicit action and successful validation. A matching filename grants no access. Retained target fields are clearly marked after replacement. Plain text containing HTML-like tags stays literal. The approval controls cannot silently replace edited text when its source has changed.
- Preview CSP denies connections, framing, form submission and base URLs. Scripts, images, styles, fonts and workers use the same origin. No unsafe-eval exception was introduced. Referrer policy, nosniff and permissions policy are configured. Vite development HMR has different requirements. The external repository link is deliberate navigation with no referrer.

## Remaining security work

The final npm audit found zero known vulnerabilities in the application dependency tree. No forced update or runtime dependency was added. No known critical or high finding in the tested scope. Medium future risk is handling untrusted file content during extraction. Require separate resource budgets, worker isolation, cancellation and synthetic malformed fixtures before enabling it. Keep imported content out of HTML, logs and remote services. Before any deployment, validate headers on actual HTML, asset and fallback responses, use HTTPS, review access logs and disable sensitive caching. Before external lookups, require consent, a runtime allowlist, server validation, Worker-only secrets, Turnstile and rate limits. No such endpoints were added.

See [security plan](SECURITY_PLAN.md) for limits and [test report](TEST_REPORT.md) for verification.
