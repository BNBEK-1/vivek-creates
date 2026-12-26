import { z } from 'zod'
import { resolve } from '../src/features/company-research/directory'
import {
  jobSchema,
  validLinks,
} from '../src/features/company-research/contract'
import { plain, excerpts } from './description'
import { rank } from './rank'
import { external, Failure } from './bounds'
import type { Provider, Listing } from './provider'

const listing = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(240),
  location: z.object({ name: z.string().max(300) }).nullish(),
  absolute_url: z.string().max(1024),
})
const detail = listing.extend({ content: z.string().max(180000) })
const list = z.object({
  jobs: z.array(listing).max(2500),
  meta: z.object({ total: z.number().int() }).optional(),
})
const api = 'https://boards-api.greenhouse.io/v1/boards/'
export const greenhouse: Provider = {
  resolve,
  normalize: plain,
  source: (company, id) => api + company.board + '/jobs/' + id,
  async search(company, role, signal) {
    const index = list.safeParse(
      await external(api + company.board + '/jobs', signal, 4_000_000),
    )
    if (
      !index.success ||
      (index.data.meta && index.data.meta.total !== index.data.jobs.length)
    )
      throw new Failure('invalid_provider')
    const seen = new Set<number>()
    const ranked = index.data.jobs
      .flatMap((row) => {
        const match = rank(row.title, role)
        if (!match || seen.has(row.id)) return []
        seen.add(row.id)
        return [{ ...match, id: row.id, title: row.title }]
      })
      .sort((a, b) => b.score - a.score || a.id - b.id)
      .slice(0, 5)
    // At most two simultaneous detail reads per search.
    const jobs: Listing[] = []
    let incomplete = false
    async function load(hit: (typeof ranked)[number]) {
      const source = greenhouse.source(company, hit.id)
      const parsed = detail.safeParse(await external(source, signal, 300000))
      if (!parsed.success) throw new Failure('invalid_provider')
      const d = parsed.data
      if (
        d.id !== hit.id ||
        d.title !== hit.title ||
        !validLinks(company.board, d.id, d.absolute_url)
      )
        throw new Failure('invalid_provider')
      const description = plain(d.content)
      if (!description || description.length > 15000) {
        incomplete = true
        return
      }
      const job = jobSchema.safeParse({
        title: d.title,
        location: d.location?.name ?? '',
        description,
        url: d.absolute_url,
        source,
        sections: excerpts(description),
        why: hit.why,
      })
      if (!job.success) throw new Failure('invalid_provider')
      return job.data
    }
    for (let i = 0; i < ranked.length; i += 2) {
      const batch = await Promise.all(ranked.slice(i, i + 2).map(load))
      for (const item of batch) if (item) jobs.push(item)
    }
    return {
      company: company.name,
      provider: 'Greenhouse',
      checked: new Date().toISOString(),
      jobs,
      status: incomplete
        ? 'incomplete'
        : jobs.length
          ? 'available'
          : index.data.jobs.length
            ? 'no_match'
            : 'empty',
    }
  },
}
