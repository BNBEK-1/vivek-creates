# Research API contract

GET /api/health returns HTTP 200 and a JSON object with status ok. It checks process availability only. POST /api/research accepts application/json with an optional UTF-8 charset and exactly two keys. Reject query parameters and compressed inputs. There is no CORS cross-origin client support or cookie requirement. Responses use Cache-Control no-store, same-origin resource policy and nosniff.

```json
{ "company": "Figma", "role": "Software Engineer Intern" }
```

Company is a trimmed 1–100 character label. Role is 1–150 characters with up to ten supported title tokens. See contract.ts for the exact grammar. URLs, email addresses, numbers, newlines and additional fields are outside the contract. The UI maps aliases to a reviewed canonical name before consent. The endpoint never accepts a file or description. Only board tokens from the directory and positive numeric listing IDs enter the provider path.

## Success

The response has company, provider, checked (UTC ISO time), status and jobs. Available carries one to five listings. Empty means no openings, no_match means no title matched, incomplete flags omitted descriptions. Each row carries title, location (empty when absent), description, url (official listing), source (public API detail), why (title explanation) and sections (label and plain text). Check the browser response schema and validate the external paths before navigation. Official links open only on deliberate clicks. No outbound redirect following.

## Failures

The error object contains one string code. No exceptions, echoes or provider payloads are returned.

| HTTP      | Meaning                                                              |
| --------- | -------------------------------------------------------------------- |
| 400       | invalid_request or cancelled                                         |
| 403       | origin or challenge rejected                                         |
| 404 / 409 | unsupported company, missing route or ambiguous alias                |
| 405 / 415 | invalid method or media type                                         |
| 413       | too_large, even without a Content-Length                             |
| 429       | local or upstream rate limit                                         |
| 502       | provider failure, invalid data, redirect or size failure             |
| 503       | service unavailable, concurrency full or missing production bindings |
| 504       | deadline exceeded                                                    |

## Resource limits

Request 1,024 bytes. Board index 4,000,000 bytes and 2,500 rows. Detail 300,000 bytes, normalized description 15,000 characters. Response 400,000 UTF-8 bytes. At most four active requests per isolate, two concurrent detail fetches per search, one 18-second deadline and 21-second browser cancellation. Loopback development shares a 20-per-minute bucket per isolate. Production needs a same-origin HTTPS mapping, exact APP_ORIGIN, secret TURNSTILE_SECRET and RATE_LIMIT binding. The challenge travels separately in X-Turnstile-Token. See [security controls](SECURITY_PLAN.md).
