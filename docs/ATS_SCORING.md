# ATS matching specification

The local comparison in src/features/resume-analysis/match.ts reports term mentions only. Each recognized term from the pasted job description appears once, using explicit aliases and case-insensitive boundaries. For example, PostgreSQL includes Postgres but SQL excludes NoSQL. Go requires its capitalized spelling or the Golang alias. C++, C# and .NET retain punctuation. Repeated mentions cannot increase the term count.

Expand a row to inspect the source section, entry number and highlighted excerpt. Review flags cover common negations and optional language. This limited English vocabulary and these heuristics can miss context, multi-line phrases and ambiguous terms. Contact sections are excluded. No job description means no comparison. A term absent from the extracted text does not prove the applicant lacks the skill.

There is no numeric score engine. There is no approved numeric formula, weight table or pass threshold.

## Evidence

- Use the applicant's local resume as the source of facts. Keep source locations so each finding can be checked.
- Use an optional job description to identify specific requirements. Distinguish role-level suggestions from explicit employer requirements. Public research can give context. It cannot establish a candidate's qualifications.
- Keep a missing description visible as a limitation. Skip unsupported comparisons when there is insufficient evidence.
- Preserve meaningful punctuation in terms such as C++, C# and .NET. Document normalization and alias rules. Repetitions must not inflate coverage.

## Presentation

Show matched evidence, requirements needing review and parsing limitations separately. Highlight phrases in context so the applicant can assess a match. Require review before adding a missing term. Label any future score as an estimate based on available information. Never predict shortlisting, claim access to an employer's internal ranking or invent skills and metrics.

## Before implementation

Approve the rubric, explain how missing sections affect any denominator and define how to handle ambiguous synonyms. Version any future formula. Use small synthetic fixtures covering empty text, duplicates, negation, absent job description, unrelated roles and unsupported claims. Require the same result for identical inputs and rule versions. Keep all scoring inputs and outputs local.
