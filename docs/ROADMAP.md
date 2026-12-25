# Roadmap

Phase 2.5 closes the local recovery and regression review. Phase 2 extraction and an initial evidence-based comparison are present. [Phase 3](PHASE_3_PLAN.md) is the next decision.

| Phase | Deliverable                     | Exit check                                                                                                                                                        |
| ----- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Local foundation                | Type, lint, format, build, unit, browser and dependency checks pass. Reference measurements and outstanding design questions are recorded                         |
| 1A    | Approved Home UI                | Confirm responsive transitions, dark variables and artwork. Verify both themes, keyboard access and layout at the three measured widths. Use synthetic state only |
| 1B    | Local file and form checks      | Verify bounded validation, sample, reset, keyboard controls and privacy in Chromium                                                                               |
| 1C    | Frontend workflow               | Verify guarded routes, fictional demo, undo, responsive editor and preview only                                                                                   |
| 1D    | Frontend audit                  | Check navigation, privacy, performance, accessibility and processing readiness                                                                                    |
| 2     | Local document extraction       | Handle PDF and DOCX validation, parsing, removal and failure states with synthetic files. Prove document data stays in memory                                     |
| 2.5   | Recovery and stabilization      | Compare the two local trees, stabilize worker and test teardown, and verify the checkpoint                                                                        |
| 3     | Local analysis                  | Validate target fields, show evidence for keyword matches and handle missing job descriptions                                                                     |
| 4     | Optional public research        | Verify the Worker allowlist, consent, Turnstile, rate limits, secret boundaries, zero-spend fallback and minimal logs                                             |
| 5     | Local optimization and editor   | Verify optional on-device suggestions preserve factual details and require review                                                                                 |
| 6     | Local export and release review | Round-trip PDF and DOCX text. Verify privacy, accessibility, browser compatibility, license and security headers before any separate launch decision              |

Intake uses decimal MB. Confirm the document parsing resource limits and any scoring weights before building those capabilities. Choose an open-source license before publishing.
