# Roadmap

[Phase 3](ATS_SCORING.md) adds local, evidence-based scoring. Phase 4 adds opt-in [public jobs](COMPANY_RESEARCH.md) locally. Production controls and Phase 5 need separate approval.

| Phase | Deliverable                     | Exit check                                                                                                                                                        |
| ----- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Local foundation                | Type, lint, format, build, unit, browser and dependency checks pass. Reference measurements and outstanding design questions are recorded                         |
| 1A    | Approved Home UI                | Confirm responsive transitions, dark variables and artwork. Verify both themes, keyboard access and layout at the three measured widths. Use synthetic state only |
| 1B    | Local file and form checks      | Verify bounded validation, sample, reset, keyboard controls and privacy in Chromium                                                                               |
| 1C    | Frontend workflow               | Verify guarded routes, fictional demo, undo, responsive editor and preview only                                                                                   |
| 1D    | Frontend audit                  | Check navigation, privacy, performance, accessibility and processing readiness                                                                                    |
| 2     | Local document extraction       | Handle PDF and DOCX validation, parsing, removal and failure states with synthetic files. Prove document data stays in memory                                     |
| 2.5   | Recovery and stabilization      | Compare the two local trees, stabilize worker and test teardown, and verify the checkpoint                                                                        |
| 3     | Local analysis                  | Reconcile the six categories with excerpts, preserve fixed weights and provide health checks when alignment is unavailable                                        |
| 4     | Optional public research        | Verify the Worker allowlist, consent, Turnstile, rate limits, secret boundaries, zero-spend fallback and minimal logs                                             |
| 5     | Local optimization and editor   | Verify optional on-device suggestions preserve factual details and require review                                                                                 |
| 6     | Local export and release review | Round-trip PDF and DOCX text. Verify privacy, accessibility, browser compatibility, license and security headers before any separate launch decision              |

Intake uses decimal MB. Version rubric changes and rerun evidence fixtures. Choose an open-source license before publishing.
