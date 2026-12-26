// Explicit aliases only. Do not infer SQL from NoSQL or Java from JavaScript.
import { normalizeTerm } from './normalize'
const terms = [
  'Data Engineering',
  'Data Science',
  'Data Modeling',
  'Unit Testing',
  'CI/CD',
  'Problem Solving',
  'Teamwork',
  'Leadership',
  'Project Management',
  'Business Analysis',
  'Testing Library',
  'BigQuery',
  'GraphQL',
  'Apache Kafka',
  'SQL Server',
  'Microsoft Office',
  'Time Management',
  'VS Code',
  'Computer Vision',
  'Artificial Intelligence',
  'Customer Service',
  'Financial Analysis',
  'Product Management',
  'Agile',
  'Scrum',
  'Coaching',
  'Collaboration',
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
  'k8s cluster': 'Kubernetes',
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
  'node js': 'Node.js',
  'react js': 'React',
  'power-bi': 'Power BI',
  dotnet: '.NET',
  'dot net': '.NET',
  'asp.net': '.NET',
  'asp.net core': '.NET',
  '.net core': '.NET',
  'c sharp': 'C#',
  'c plus plus': 'C++',
  cpp: 'C++',
  csharp: 'C#',
  'ms excel': 'Excel',
  'microsoft excel': 'Excel',
  'ms sql server': 'SQL Server',
  'machine-learning': 'Machine Learning',
  'ci/cd pipelines': 'CI/CD',
  'ci cd': 'CI/CD',
  kafka: 'Apache Kafka',
  'data modelling': 'Data Modeling',
  'problem-solving': 'Problem Solving',
  'power bi desktop': 'Power BI',
}))
  aliases.set(alias, term)
export function isSkillLabel(line: string) {
  return aliases.has(normalizeTerm(line))
}

const pattern = new RegExp(
  String.raw`(?<![\p{M}\p{L}\p{N}_+#])(?:` +
    Array.from(aliases.keys())
      .sort((a, b) => b.length - a.length)
      .map((t) => t.replace(/[.+]/g, '\\$&').replaceAll(' ', '[ \t\u00a0]+'))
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
  start: number
  uncertain: boolean
  ambiguous: boolean
}
export function* occurrences(section: string, line: number, text: string) {
  let tokenEnd = 0
  let address = false
  for (const m of text.matchAll(pattern)) {
    const hit = m[0],
      start = m.index,
      end = start + hit.length
    if (hit.toLowerCase() === 'go' && hit !== 'Go') continue
    const name = aliases.get(normalizeTerm(hit))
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
    const ambiguous =
      /^(?:Go|Excel|React|Swift|Spark|Rust)$/.test(name) &&
      /^\s*(?:to\b|at\b|quickly\b|above\b|beyond\b|live\b|the\b|[- ](?:getter|to[- ]market|live|ahead|forward)\b)/i.test(
        after,
      )
    const uncertain =
      ambiguous ||
      /^\s*(?:is |was )?(?:not\b|isn't\b|never\b)/i.test(after) ||
      /\b(?:aspiring|studying|planning to|interested in|hope to|want to|would like to|exposure to|neither|no longer|have not)\b/i.test(
        context,
      ) ||
      /\b(?:nice[- ]to[- ]have|bonus|a plus)\b/i.test(context) ||
      /\b(no|not|never|without|lack|lacking|learning|unfamiliar|optional|preferred|haven't|don't)\b/i.test(
        context.replace(/\b(?:machine|deep) learning\b|\bnot only\b/gi, ''),
      ) ||
      /^\s*(?:is\s+)?(?:not required|not needed|optional|preferred|a plus|not used|not necessary|would be a plus)\b/i.test(
        after,
      )
    yield [
      name,
      { section, line, start, before, hit, after, uncertain, ambiguous },
    ] as const
  }
}
