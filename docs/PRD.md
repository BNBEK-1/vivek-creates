# Product requirements

vivek.creates helps applicants tailor an existing resume to a specific company and role while preserving verifiable facts. The applicant makes the final editing decision. The product runs without an account, a database or permanent resume retention.

## Planned workflow and acceptance criteria

1. Select an existing PDF or DOCX locally. Home shows a 5 MB limit. Check the actual file structure before parsing. Invalid, protected, scanned and empty inputs need explicit recovery states. The applicant can remove the file.
2. Collect the target company and role. A job description is optional. Without one, clearly identify what evidence is available for comparison.
3. Analyze the local document and match relevant terms. Explain what matched and where. Mark missing evidence for review. Give the applicant an actionable explanation if analysis fails.
4. Offer optional public company research after consent. Only company and role leave the device as lookup inputs. Continue the local path when the service is unavailable.
5. Offer optional local rewriting. Show original and proposed wording together. Keep user edits reviewable. Preserve employers, dates, skills, qualifications and metrics. Never invent facts.
6. Let the applicant edit and download a text-readable PDF or DOCX. Validate the saved text against the accepted version. Discard clears session data.

## Foundation acceptance

A fresh install can render the approved wordmark, pass static checks, build locally and load a production preview at all three reference widths. No user data or service credentials are required. Product screens, processing and network services are future milestones.

The detailed design reference is in [DESIGN.md](../DESIGN.md). The [ATS document](ATS_SCORING.md) defines limits on scoring claims.
