# Phase 3 plan | Evidence-based local comparison

Phase 2.5 verification supports starting Phase 3 once approved. The current implementation already includes a deterministic keyword matcher. Confirm the next scope with the owner before editing. Continue from [the handoff](../PROJECT_HANDOFF.md).

## Proposed order

1. Verify the checkpoint, read AGENTS.md, SECURITY.md, docs/ROADMAP.md, docs/ATS_SCORING.md and docs/KNOWN_ISSUES.md. Run the baseline in the primary repository. Use synthetic inputs only.
2. Start with tests/unit/match.test.ts and tests/unit/sections.test.ts. Add labeled cases for optional and mandatory clauses in one line, split headings, multi-column reading order, repeated aliases, ambiguous verbs, punctuation and international text. Record false positives and false negatives separately.
3. Review the vocabulary with the owner. Keep deterministic terms, aliases and uncertainty rules separate from display. Tie each entry to normalized offsets. Retain visible uncertainty when context is unclear. Explain which description line and resume section support each result. A missing term cannot establish lack of experience.
4. Verify the missing-description state, empty vocabulary, contact exclusions, truncated sections, overlapping terms and repeated evidence. Confirm that changing a field invalidates previous comparisons and personal data cannot reach the sample results.
5. Test the production preview under the existing CSP. Run lint, format check, unit tests, build and browser tests in project order. Include reset, replacement, cancellation, traffic, storage, diagnostics and the three reference widths. Update docs/PROGRESS.md with measured results, fixture limitations and decisions.
6. Stop at evidence review. Numeric scoring needs a separately approved and versioned rubric, denominator rules, evidence requirements and uncertainty policy. Later services follow docs/ROADMAP.md and explicit consent rules.

## Exit criteria

Every supported comparison row is traceable to text. Empty and ambiguous inputs have honest states. Results are deterministic across supported browsers. Synthetic privacy markers stay local. Guarded sample screens remain separate. No resume processing depends on credentials or remote services.
