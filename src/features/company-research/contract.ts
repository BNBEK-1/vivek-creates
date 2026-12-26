import { z } from 'zod'
import { directory } from './directory'
z.config({ jitless: true })
// Restrict public searches to short role labels. Never fall back to free-form text.
const roleWords = new Set(
  'ai artificial intelligence ml machine learning data analyst analytics business intelligence bi engineer engineering engineering intern internship software developer programming programmer frontend backend front end back full stack web design designer ui ux security cloud infrastructure devops site reliability sre systems system development sde swe mobile ios android platform application applied research scientist science product marketing operations manager management associate support consultant test testing quality assurance qa automation network sales customer success technical content writer finance financial recruiter recruiting specialist project program architect python javascript java react node node.js sql c++ c# .net senior sr junior jr entry level new grad graduate student early career lead principal staff i ii iii iv for it and of to fullstack cyber cybersecurity embedded solutions database ai/ml design visual growth strategy dev co op trainee'.split(
    ' ',
  ),
)
export function validRole(s: string) {
  const words = s
    .toLowerCase()
    .split(/[\s,/()-]+/)
    .filter(Boolean)
  return (
    words.length > 0 &&
    words.length <= 10 &&
    words.every((w) => roleWords.has(w)) &&
    !/\w[.]\w/.test(s.replace(/node\.js/gi, ''))
  )
}
const label = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .regex(/^[\p{L} .+#,&/()-]+$/u)
    .refine((s) => s === s.trim() && /\p{L}/u.test(s) && !s.includes('//'))
export const requestSchema = z.strictObject({
  company: label(100).refine(
    (v) =>
      (!v.includes('/') && !v.includes('.')) ||
      directory.some((c) => c.aliases.includes(v)),
  ),
  role: label(150).refine(validRole),
})
export const jobSchema = z.object({
  title: z.string().min(1).max(240),
  location: z.string().max(300),
  description: z.string().min(1).max(15000),
  url: z.url(),
  source: z.url(),
  why: z.string().max(300),
  sections: z
    .array(z.object({ label: z.string().max(60), text: z.string().max(1500) }))
    .max(8),
})
export type Job = z.infer<typeof jobSchema>
export const responseSchema = z.object({
  company: z.string(),
  provider: z.literal('Greenhouse'),
  checked: z.iso.datetime(),
  status: z.enum(['available', 'empty', 'no_match', 'incomplete']),
  jobs: z.array(jobSchema).max(5),
})
export type Research = z.infer<typeof responseSchema>
export type Attribution = Pick<Job, 'title' | 'url' | 'source'> &
  Pick<Research, 'provider' | 'checked'> & { edited: boolean }
export function validLinks(board: string, id: number, url: string) {
  try {
    const u = new URL(url)
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      (board === 'duolingo' && u.hostname === 'careers.duolingo.com'
        ? u.pathname === '/jobs/' + id
        : ['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(
            u.hostname,
          ) && u.pathname === '/' + board + '/jobs/' + id)
    )
  } catch {
    return false
  }
}
