import type { ResumeDocument } from '@/types/workflow'

// Explicit aliases only. Do not infer SQL from NoSQL or Java from JavaScript.
const terms = [
  'Python',
  'JavaScript',
  'TypeScript',
  'Java',
  'SQL',
  'NoSQL',
  'C++',
  'C#',
  '.NET',
  'HTML',
  'CSS',
  'React',
  'Node.js',
  'Next.js',
  'Angular',
  'Vue',
  'Git',
  'GitHub',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'Linux',
  'Excel',
  'Tableau',
  'Power BI',
  'PostgreSQL',
  'MongoDB',
  'MySQL',
  'Pandas',
  'NumPy',
  'PyTorch',
  'TensorFlow',
  'scikit-learn',
  'FastAPI',
  'Django',
  'Flask',
  'Machine Learning',
  'Deep Learning',
  'Generative AI',
  'RAG',
  'NLP',
  'LLM',
  'Data Analysis',
  'Data Visualization',
  'Communication',
  'Figma',
  'Spark',
  'ETL',
  'REST API',
  'Go',
  'Rust',
  'Swift',
  'Kotlin',
  'PHP',
  'Ruby',
  'Jira',
  'Salesforce',
]
const aliases = new Map(terms.map((t) => [t.toLowerCase(), t]))
for (const [alias, term] of Object.entries({
  nodejs: 'Node.js',
  'react.js': 'React',
  reactjs: 'React',
  postgres: 'PostgreSQL',
  powerbi: 'Power BI',
  sklearn: 'scikit-learn',
  k8s: 'Kubernetes',
  'amazon web services': 'AWS',
  'google cloud platform': 'GCP',
  ml: 'Machine Learning',
  llms: 'LLM',
  'large language models': 'LLM',
  'retrieval augmented generation': 'RAG',
  'retrieval-augmented generation': 'RAG',
  'natural language processing': 'NLP',
  'rest apis': 'REST API',
  golang: 'Go',
}))
  aliases.set(alias, term)
export function isSkillLabel(line: string) {
  return aliases.has(line.toLowerCase().replace(/\s+/g, ' '))
}

const pattern = new RegExp(
  String.raw`(?<![\p{M}\p{L}\p{N}_+#])(?:` +
    Array.from(aliases.keys())
      .sort((a, b) => b.length - a.length)
      .map((t) => t.replace(/[.+]/g, '\\$&').replaceAll(' ', '[ \\t]+'))
      .join('|') +
    String.raw`)(?![\p{M}\p{L}\p{N}_+#])`,
  'giu',
)
export interface Mention {
  section: string
  line: number
  before: string
  hit: string
  after: string
  uncertain: boolean
}
function mentions(section: string, line: number, text: string) {
  const out = new Map<string, Mention>()
  let tokenEnd = 0
  let address = false
  for (const m of text.matchAll(pattern)) {
    const hit = m[0],
      start = m.index,
      end = start + hit.length
    if (hit.toLowerCase() === 'go' && hit !== 'Go') continue
    const name = aliases.get(hit.toLowerCase().replace(/\s+/g, ' '))
    if (!name) continue
    const before = text.slice(Math.max(0, start - 80), start)
    const after = text.slice(end, end + 80)
    // URLs and addresses are not skill claims.
    if (start >= tokenEnd) {
      let left = start
      while (left > 0 && !/\s/.test(text.charAt(left - 1))) left--
      tokenEnd = end
      while (tokenEnd < text.length && !/\s/.test(text.charAt(tokenEnd)))
        tokenEnd++
      address = /(?:https?:\/\/|www\.|@)/i.test(text.slice(left, tokenEnd))
    }
    if (address) continue
    const context = before.split(/[;!?]|\.(?=\s|$)/).pop() ?? ''
    const uncertain =
      (/^(?:Go|Excel|React|Swift|Spark|Rust)$/.test(name) &&
        /^(?:\s+(?:to|in|at|quickly|above|beyond|live|the)\b|[- ](?:getter|to[- ]market|live|ahead|forward)\b)/i.test(
          after,
        )) ||
      /\b(?:nice[- ]to[- ]have|bonus|a plus)\b/i.test(context) ||
      /\b(no|not|never|without|lack|lacking|learning|unfamiliar|optional|preferred|haven't|don't)\b/i.test(
        context.replace(/\b(?:machine|deep) learning\b|\bnot only\b/gi, ''),
      ) ||
      /^\s*(?:is\s+)?(?:not required|not needed|optional|preferred|a plus|not used|not necessary|would be a plus)\b/i.test(
        after,
      )
    if (!out.has(name) || !uncertain)
      out.set(name, { section, line, before, hit, after, uncertain })
  }
  return out
}
export function compareDescription(doc: ResumeDocument, description: string) {
  const requested = new Map<string, Mention>(),
    found = new Map<string, Mention>()
  function scan(dest: Map<string, Mention>, title: string, entries: string[]) {
    entries.forEach((entry, i) => {
      for (const [name, item] of mentions(title, i + 1, entry)) {
        if (!dest.has(name) || !item.uncertain) dest.set(name, item)
      }
    })
  }
  scan(requested, 'Job description', description.split(/\r?\n/))
  for (const s of doc.sections)
    if (s.title !== 'Contact') scan(found, s.title, s.entries)
  return Array.from(requested, ([name, job]) => {
    const resume = found.get(name)
    const status =
      job.uncertain || resume?.uncertain
        ? 'Review'
        : resume
          ? 'Mentioned'
          : 'Not found'
    return { name, job, resume, status }
  })
}
