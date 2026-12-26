export const directory = [
  {
    name: 'Cloudflare',
    id: 'cloudflare',
    aliases: ['Cloudflare Inc'],
    careers: 'https://www.cloudflare.com/careers/jobs/',
    board: 'cloudflare',
  },
  {
    name: 'Duolingo',
    id: 'duolingo',
    aliases: ['Duolingo Inc'],
    careers: 'https://careers.duolingo.com/',
    board: 'duolingo',
  },
  {
    name: 'Figma',
    id: 'figma',
    aliases: ['Figma Inc'],
    careers: 'https://www.figma.com/careers/',
    board: 'figma',
  },
  {
    name: 'Grafana Labs',
    id: 'grafana-labs',
    aliases: ['Grafana'],
    careers: 'https://grafana.com/about/careers/open-positions/',
    board: 'grafanalabs',
  },
  {
    name: 'Reddit',
    id: 'reddit',
    aliases: ['Reddit Inc'],
    careers: 'https://redditinc.com/careers',
    board: 'reddit',
  },
].map((c) => ({
  ...c,
  provider: 'Greenhouse' as const,
  verified: '2026-12-26',
}))
export type Company = (typeof directory)[number]
export const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.,\s-]+/g, ' ')
export function resolve(name: string, records = directory) {
  const key = normalize(name)
  const hits = records.filter((c) =>
    [c.id, c.name, ...c.aliases].some((a) => normalize(a) === key),
  )
  return hits.length === 1
    ? hits[0]!
    : hits.length
      ? 'ambiguous'
      : 'unsupported'
}
