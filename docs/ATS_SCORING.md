# ATS matching specification

This document defines the planned evidence boundary. Phase 0 has no score engine. There is no approved numeric formula, weight table or pass threshold.

## Evidence

- Use the applicant's local resume as the source of facts. Keep source locations so each finding can be checked.
- Use an optional job description to identify specific requirements. Distinguish role-level suggestions from explicit employer requirements. Public research can give context. It cannot establish a candidate's qualifications.
- Keep a missing description visible as a limitation. Skip unsupported comparisons when there is insufficient evidence.
- Preserve meaningful punctuation in terms such as C++, C# and .NET. Document normalization and alias rules. Repetitions must not inflate coverage.

## Presentation

Show matched evidence, requirements needing review and parsing limitations separately. Highlight phrases in context so the applicant can assess a match. Require review before adding a missing term. Label any future score as an estimate based on available information. Never predict shortlisting, claim access to an employer's internal ranking or invent skills and metrics.

## Before implementation

Approve the rubric, explain how missing sections affect any denominator and define how to handle ambiguous synonyms. Version any future formula. Use small synthetic fixtures covering empty text, duplicates, negation, absent job description, unrelated roles and unsupported claims. Require the same result for identical inputs and rule versions. Keep all scoring inputs and outputs local.
