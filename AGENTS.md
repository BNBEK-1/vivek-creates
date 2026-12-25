# Project instructions

- Work within the requested milestone. Confirm the scope in docs/ROADMAP.md and record each completed milestone and its checks in docs/PROGRESS.md. Explain important commands and decisions to the learner in simple Hinglish.
- Preserve user files and approved Figma layouts. Inspect the relevant frame and states before adding a screen. Keep token sources and unresolved measurements in DESIGN.md. Use local assets and accessible HTML. Verify keyboard navigation and the three reference viewports.
- Use strict TypeScript. Put feature-specific code in src/features and shared UI in src/components/ui. Keep browser and Worker dependencies separate. Keep business rules independent of React where possible.
- Keep resumes, extracted text, job descriptions and suggestions in volatile browser memory only. Forbid console dumps, tracking, persistent stores, URL payloads, session replay, real documents in tests and client secrets. Treat all file and model text as untrusted. Read SECURITY.md first.
- Require explicit consent for external research. Only validated company and role may cross the research boundary as business data. Keep credentials in Worker bindings. Preserve every factual claim and require review of suggestions.
- Project constraints exclude accounts, databases, paid services, deployment and publishing. Get explicit scope approval before changes to these boundaries.
- Add packages only for immediate use. Review licenses, dependency changes and lockfile together. Use synthetic fixtures. Run npm run lint, npm run format:check, npm test, npm run build and npm run test:e2e in that order. Run npm audit after dependency changes.
- Report failures and outstanding decisions. Keep local artifacts and secrets out of Git. Never commit a key, resume or test recording.
