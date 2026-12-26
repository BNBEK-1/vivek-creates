# Estimated resume match · local-en-1.0.0

This browser-only estimate measures text evidence against the pasted job description. The company and title identify the report. They cannot create requirements. A missing excerpt means the extractor and rules found insufficient evidence. Applicants should check their original and include only facts they can substantiate. The estimate has no employer-specific pass mark or hiring probability.

## Evidence and weights

Match explicit English terms and aliases longest first, ignoring case and horizontal spacing while preserving original excerpts and entry offsets. Postgres maps to PostgreSQL. SQL excludes NoSQL, Java excludes JavaScript, and C++, C# and .NET retain punctuation. Go needs capitalization or Golang. Skip address tokens and Contact sections. Keep one occurrence per canonical term on each side. The highest recognized priority wins across duplicates. Required weighs 2, standard 1 and preferred 0.5. Recognized headings set the default for subsequent lines until another heading or break. Local labels can override it.

Ambiguous and negative job requirements stay visible for review outside the denominator. A clear requirement with only doubtful resume evidence stays in the denominator at zero. The compact preview also flags optional terms for review. Open the report to see their preferred weight. The strongest affirmative evidence wins over repetition. An applied claim with an output takes priority over a weaker occurrence. Inspect the highlighted description line and section entry, especially when statements conflict.

For each alignment category calculate **available points × sum(priority weight × credit) / sum(priority weight)** over distinct supported terms. Multiple categories can use one entry to answer different questions. Repeating the same mention or alias gives zero extra coverage.

| Category                         | Points | Credit                                                                                                                                                                                                                                      |
| -------------------------------- | -----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyword alignment                |     30 | One clear occurrence earns 1, even in a summary.                                                                                                                                                                                            |
| Relevant skills                  |     20 | Applied action 1, listing under skills, education, certifications or work 0.5. Summary or unstructured mention alone earns 0.                                                                                                               |
| Experience and project relevance |     20 | Action preceding the term in the same bounded claim earns 0.5. A recognized output in that claim adds 0.5. Employment, internships, volunteering and projects use the same rules.                                                           |
| Structure and formatting         |     15 | Three each for contact in header/contact, education indicator, populated skills, populated work or projects, and at least two distinct standard sections without repeats or extraction warnings.                                            |
| Achievement quality              |     10 | Five for a recognized work action with concrete output. Five more for an outcome verb, measure and nearby unit-bearing value such as reduced response time by 25%. Counts once. Dates, phone numbers and software versions alone earn zero. |
| Readability                      |      5 | Fraction of distinct descriptive entries within both 35 words and 240 characters. Skip contact entries, short non-actions under five words and keyword-heavy lists.                                                                         |

Round each category to one decimal, then sum the displayed points. The default rubric totals 100. Changes to weights, aliases or credit rules require a new version and fixture review. The engine validates the weight total and ranges. Each assessment includes points, explanation, supporting examples, gaps, suggestions and limitations. Empty lists are allowed when no finding applies.

## Unavailable checks

- Blank description, unsupported vocabulary or exclusively uncertain requirements means a health review out of 30. The first three categories are unavailable. One or two supported terms trigger a limited coverage notice.
- Truncation or section limits suppress the match. Inspect warnings and check the retained text. Empty or contact-only input withholds the total and category points.
- An unavailable check has null earned points and contributes zero to the sum. Its original maximum stays visible. For example, a skills list alone can leave 5 readability points unavailable. Missing work evidence earns zero for that check.
- The parser cannot reliably assess fonts, margins, columns, reading order or visual alignment. English heading, verb, alias, priority, negation and outcome rules can miss split lines, unusual wording, grouped suffixes or hypothetical claims. A numeric value with a unit can still refer to an unrelated change. No tenure, seniority, credentials or truth of a claim can be inferred.

## Reproducible synthetic example

Use the case in tests/unit/scoring.test.ts with a contact address, Education and BSc Statistics 2025, Skills and Python and SQL, then Projects and “Built Python and SQL dashboards and reduced response time by 25%.” Paste “Required: Python and SQL” followed on a new line by “Preferred: Docker”.

Python and SQL have applied evidence. Docker has no excerpt. Coverage is (2 + 2) / (2 + 2 + 0.5). Category points are 26.7 + 17.8 + 17.8 + 15 + 10 + 5 = **92.3 / 100**. Removing the description leaves **30 / 30** in general checks and no match estimate. The isolated fictional walkthrough uses its own illustrative values. Neither flow shows a projected improvement score.
