# Processing readiness

**Decision — READY FOR PHASE 2.** Local validation, cancellation, review UI and the in-memory handoff passed the frontend checks. The combined run passed all 156 browser executions. There is no known blocker for starting local extraction work. See [test report](TEST_REPORT.md) and [open risks](FRONTEND_AUDIT.md#remaining-work).

The handoff is the validated ResumeInput in memory. Keep sample fixtures out of any production adapter. A file is structurally checked, never trusted. An adapter must reject a sample input on the personal processing path. Match completion events to the active session, cancel on replace, reset and page exit, and discard stale events.

## Proposed contracts only

These are design notes for future work. Nothing in this block runs in the app.

```ts
type LocalText = { text: string; warnings: string[] }
type Evidence = { start: number; end: number }
type StructuredResume = {
  document: ResumeDocument
  evidence: { section: number; entry: number; ranges: Evidence[] }[]
}
type Result<T> = { ok: true; value: T } | { ok: false; code: ApplicationError }
type JobLookup = Pick<JobTarget, 'company' | 'jobTitle'>
interface FuturePorts {
  extractPdf(file: File, signal: AbortSignal): Promise<Result<LocalText>>
  extractDocx(file: File, signal: AbortSignal): Promise<Result<LocalText>>
  detectSections(
    input: LocalText,
    signal: AbortSignal,
  ): Promise<Result<StructuredResume>>
  analyze(
    doc: StructuredResume,
    target: JobTarget,
    signal: AbortSignal,
  ): Promise<Result<{ score: ATSScore | null; terms: KeywordMatch[] }>>
  research(
    lookup: JobLookup,
    signal: AbortSignal,
  ): Promise<Result<CompanyResearch>>
  suggest(
    doc: StructuredResume,
    target: JobTarget,
    signal: AbortSignal,
  ): Promise<Result<ResumeSuggestion[]>>
  generate(
    approved: ResumeDocument,
    settings: ExportSettings,
    signal: AbortSignal,
  ): Promise<Result<Blob>>
}
```

Use the existing workflow types. The export port above wraps the eventual ExportService with a typed result. Add explicit failure codes where a future adapter needs them. Never infer a successful result from absence of an error.

## Next-phase gates

1. Begin with local extraction only. Use synthetic text, protected, scanned, malformed and oversized cases. Define page, character, memory and time budgets before enabling a parser. Keep errors free of document text.
2. Track section offsets and keep unknown headings and uncertain text reviewable. Preserve exact dates, amounts, employers and qualifications. Flag unsupported encodings, empty output and ambiguous reading order.
3. Repeat privacy and cancellation tests on the production preview. File bytes, names, extracted text and suggestions must stay in memory. Keep background processing out of the UI thread.
4. Analysis needs independently reviewed evidence and a nullable estimate. Research requires explicit consent, a runtime projection containing only validated company and role, Worker validation and request limits. TypeScript Pick alone does not strip extra properties.
5. Keep suggested edits reversible and require manual review. Generation needs explicit format selection, a safe filename, local output checks, deliberate download and object URL disposal. Each later integration requires its own milestone.

This assessment covers starting development on local processing only. It grants no approval for production release or remote data handling.
