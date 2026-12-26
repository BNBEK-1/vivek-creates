# Phase 2.5 known issues

## Stabilization findings

| Finding                                                                                                     | Severity              | Recovery and evidence                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two divergent uncommitted trees                                                                             | High                  | Compared Git base, file inventory, hashes and relevant diffs. Kept both. Use the primary path recorded in PROJECT_HANDOFF.md.                                                           |
| Windows Playwright preview teardown previously hung                                                         | High                  | Replaced npm child process management with a scoped Vite preview and awaited close in global teardown. Repeated runs bind the same port with strictPort.                                |
| Firefox previously exited before page creation                                                              | High verification gap | The sandbox resolves a different browser cache. Playwright Firefox launched in the standard user session with normal browser protections. Check launch independently of app navigation. |
| A read and a parse could consume separate 10 second timers and be reported as an invalid file               | Medium                | One deadline spans read and parse. Timeout has its own retry message. Stalled worker and cancel/retry tests exercise both cleanup paths.                                                |
| Worker failure, abort and form changes could leave pending references                                       | Medium                | Detach handlers, dispose workers, guard stale submissions and clear the preview on invalidation. Browser tests exercise clear, edit, retry, page hide, replacement and reset.           |
| A synthetic PDF Buffer was rejected during an intermediate copy optimization                                | Medium                | Give PDF.js an ordinary Uint8Array for pooled or subclassed buffers. Personal worker owns transferred bytes. Rechecked selectable, empty and malformed cases.                           |
| Heading inference swallowed standalone uppercase technologies and some contact entries counted as skills    | Medium                | Reuse the alias dictionary, recognize contact headings and Work History, ignore address tokens and retain evidence.                                                                     |
| Negations, optional skills, skill names used as verbs and Machine Learning context could distort comparison | Medium                | Narrow sentence boundaries and mark ambiguous context for review. Unit tests exercise aliases, uppercase terms, negative clauses, URLs and contact headings.                            |

WebKit also exposed an intermittent FAQ keyboard problem. A hash change can precede React Router committing the destination. Deferred focus could interrupt a subsequent Enter. The shell now focuses the section in the layout effect. Summary elements participate in normal keyboard order. The regression checks section focus, Tab, Enter and open count. Four focused repeats passed after the fix.

## Open limitations

- **High or critical** — No confirmed outstanding defect of these severities in the exercised paths. Treat newly discovered leakage, stale personal output, parser hangs or sample bleed as blockers.
- **Medium** — Scanned PDFs need a text layer. Password protection, unconventional packages and unsupported encodings can prevent extraction. DOCX extraction reads the main XML. Tables, multiple columns, page headers, unusual fonts and inline headings can affect completeness and order. There is no independent peak-heap measurement or guarantee of immediate memory reclamation. Preview limits bound input, duration and output.
- **Medium** — English vocabulary and context rules can flag verbs, miss unsupported synonyms and confuse multi-line negation. Evidence offsets use normalized text. Entry limits may truncate long sections. Review warnings against the synthetic source before trusting a match.
- **Low** — Playwright WebKit is an engine check. Physical Safari, mobile keyboards, assistive technology and exact Figma color verification remain separate checks. The older directory contains independent work and should remain available for comparison.

- **Low** — One Firefox development smoke timed out waiting for a form after initial navigation. The same PDF and DOCX smoke passed on a fresh network-idle page. The cause of the cold development delay remains uncertain. Recheck after a fresh dependency cache on the target host.
- **Medium (integration branch)** — In this Windows session, launching Playwright Firefox/WebKit triggered OS/firewall launch blocks (`2ms` launch failure). Chromium passed `70/70` after integration; re-run `--browser=firefox` and `--browser=webkit` on an unrestricted host before merging `integration/antigravity-review` to `main`.
- **Medium (release gate)** — `LICENSE` file and real private security contact in `SECURITY.md` remain pending before public deployment. Optional WebLLM weights (`~214 MB`) require explicit `--approve-214MB` provisioning and compatible `shader-f16` WebGPU hardware.

## Reproduce and recover

Use the scripts in [handoff](../PROJECT_HANDOFF.md). If Playwright cannot find an engine, inspect its executable path in the active user account and install that matching engine locally. For launch failures use a blank page first. Capture only error class and runtime version. Keep registry policy, sandbox protections and CSP intact. On port conflicts choose another free PREVIEW_PORT. A clean run releases the port when it returns. The development server is independent.

A file must be checked and submitted before extraction. For a stalled operation, cancel and retry. For a scanned or locked file use an unlocked, selectable synthetic export. If the user changes a target field, submit again before re-extracting. Reset clears the whole workspace. Clear extracted text preserves the validated selection.
