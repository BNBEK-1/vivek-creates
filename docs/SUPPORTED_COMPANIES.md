# Verified Greenhouse directory

The runtime allowlist is src/features/company-research/directory.ts. Research uses exact canonical labels, IDs and explicit aliases after case, punctuation and whitespace normalization. No fuzzy company selection. The careers pages below linked to board postings or board API endpoints, or redirected to the corresponding board. The public index and a detail response were checked separately. Each local Worker query below returned HTTP 200 and five complete listings during verification. These observations are time-specific.

| Official careers page                                             | Company ID   | Additional alias | Greenhouse board API                                                       | Live role checked |
| ----------------------------------------------------------------- | ------------ | ---------------- | -------------------------------------------------------------------------- | ----------------- |
| [Cloudflare](https://www.cloudflare.com/careers/jobs/)            | cloudflare   | Cloudflare Inc   | [cloudflare](https://boards-api.greenhouse.io/v1/boards/cloudflare/jobs)   | Software Engineer |
| [Duolingo](https://careers.duolingo.com/)                         | duolingo     | Duolingo Inc     | [duolingo](https://boards-api.greenhouse.io/v1/boards/duolingo/jobs)       | Software Engineer |
| [Figma](https://www.figma.com/careers/)                           | figma        | Figma Inc        | [figma](https://boards-api.greenhouse.io/v1/boards/figma/jobs)             | Software Engineer |
| [Grafana Labs](https://grafana.com/about/careers/open-positions/) | grafana-labs | Grafana          | [grafanalabs](https://boards-api.greenhouse.io/v1/boards/grafanalabs/jobs) | Software Engineer |
| [Reddit](https://redditinc.com/careers)                           | reddit       | Reddit Inc       | [reddit](https://boards-api.greenhouse.io/v1/boards/reddit/jobs)           | Data Scientist    |

Verified 2026-12-26. One earlier Software Engineer lookup on the last board timed out. A later Data Scientist request worked. The public intern query on the third board returned two postings during a separate browser smoke. Listings can expire between lookup and opening the source.

To add a company, start with an official careers URL. Record the exact linked board token, verify its API list and an official listing, check response limits, inspect the posting host, review supplier terms, get owner review, and update both this table and the dated record. Keep test responses in tests only. Remove coverage if the association changes. Unsupported and ambiguous names continue to work with manual review.
