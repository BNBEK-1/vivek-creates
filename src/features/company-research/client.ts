import { responseSchema, validLinks, type Research } from './contract'
import type { Company } from './directory'
export async function findJobs(
  company: Company,
  role: string,
  signal: AbortSignal,
): Promise<Research> {
  const response = await fetch('/api/research', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ company: company.name, role }),
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  if (!response.ok)
    throw Error(
      response.status === 429
        ? 'Too many lookups. Wait a minute before retrying.'
        : response.status === 504
          ? 'The job board timed out.'
          : 'The research service is unavailable.',
    )
  const result = responseSchema.safeParse(await response.json())
  if (
    !result.success ||
    result.data.company !== company.name ||
    !result.data.jobs.every((job) => {
      const id = Number(job.source.split('/').at(-1))
      return (
        Number.isSafeInteger(id) &&
        id > 0 &&
        job.source ===
          'https://boards-api.greenhouse.io/v1/boards/' +
            company.board +
            '/jobs/' +
            id &&
        validLinks(company.board, id, job.url)
      )
    })
  )
    throw Error('The provider returned an invalid response.')
  return result.data
}
export function experience(title: string) {
  if (/\bintern(ship)?\b/i.test(title)) return 'Internship'
  if (/\b(sr|senior|director|principal|staff|manager|lead|head)\b/i.test(title))
    return 'Senior'
  if (/\b(entry|graduate|new grad|junior|jr|early career)\b/i.test(title))
    return 'Entry level'
  return 'Unspecified'
}
