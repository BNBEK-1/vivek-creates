import type {
  ResumeDocument,
  ResumeSuggestion,
  KeywordMatch,
  CompanyResearch,
  ATSScore,
} from '@/types/workflow'
const profile =
  'Recent statistics graduate who builds dashboards and checks data quality. Interested in helping Northstar’s sales team understand weekly changes in orders and revenue.'
const project =
  'Weekly sales dashboard · March 2026\nBuilt a Python dashboard to track weekly sales across four product categories. Used pandas to reconcile 12,400 synthetic orders, flag duplicates and compare sales with the previous week.'
export const original: ResumeDocument = {
  sections: [
    {
      title: 'Personal information',
      entries: [
        'Mira Shah',
        'Data Analyst · Pune, India · mira.shah@example.com',
      ],
    },
    { title: 'Professional summary', entries: [profile] },
    {
      title: 'Projects',
      entries: [
        project,
        'Customer retention study · October 2025\nWrote SQL queries to group 3,200 fictional customers by their first purchase month. Presented retention trends in Power BI and documented the limits of the sample.',
      ],
    },
    {
      title: 'Skills',
      entries: [
        'Python, pandas, NumPy, descriptive statistics, cohort analysis',
        'SQL joins, window functions, Excel pivot tables, Power Query',
        'Power BI, Matplotlib, Streamlit, written summaries',
      ],
    },
    {
      title: 'Education',
      entries: [
        'BSc in Statistics · 2023–2026\nWestern Hills College of Science, Pune\nCoursework included probability, database systems and regression. Led the final project presentation on measuring changes in customer retention.',
      ],
    },
    { title: 'Experience', entries: [] },
    { title: 'Certifications', entries: [] },
  ],
}
export const suggestions: ResumeSuggestion[] = [
  {
    section: 'Professional summary',
    before: profile,
    after:
      'Statistics graduate focused on dashboards and data quality. Interested in helping Northstar’s sales team track weekly order and revenue trends.',
  },
  {
    section: 'Projects',
    before: project,
    after:
      'Weekly sales dashboard · March 2026\nTracked weekly sales across four product categories with a Python dashboard. Reconciled 12,400 synthetic orders in pandas, flagged duplicates and compared weekly sales.',
  },
]
export const score: ATSScore = {
  original: 68,
  proposed: 76,
  breakdown: {
    'Experience relevance':
      'The sales dashboard demonstrates reporting skills through a project. No employment history is listed.',
    'Achievement quality':
      'Keep the 12,400 synthetic orders in context. They describe the dataset size.',
    Readability: 'Lead with the dashboard and shorten the summary.',
    Formatting:
      'Use a single column and keep project dates beside their headings.',
  },
}
export const keywords: KeywordMatch[] = [
  'Python',
  'SQL',
  'Power BI',
  'Data quality',
]
  .map((term) => ({ term, matched: true }))
  .concat({ term: 'Tableau', matched: false })
export const research: CompanyResearch = {
  sources: [{ title: 'Fictional Northstar role brief · bundled example' }],
  date: '24 Dec 2026',
}
export const stages = [
  'Reading resume',
  'Checking document structure',
  'Researching job requirements',
  'Matching skills',
  'Preparing improvements',
]
export async function demonstrate(
  signal: AbortSignal,
  advance: (done: number) => void,
) {
  for (let i = 1; i <= stages.length; i++) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 420)
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer)
          reject(signal.reason)
        },
        { once: true },
      )
    })
    signal.throwIfAborted()
    advance(i)
  }
}
