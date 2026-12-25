import { z } from 'zod'
import { CheckedResume } from '@/features/resume-parser/validate'

// Avoid the runtime code-generation probe under the strict preview CSP.
z.config({ jitless: true })
export const levels = [
  'Student',
  'Fresher',
  'Entry Level',
  'Mid Level',
  'Senior',
  'Lead / Manager',
] as const
export const descriptionLimit = 15_000

function requiredText(label: string, limit: number) {
  return z
    .string()
    .trim()
    .refine((value) => /[^\s\p{Cf}]/u.test(value), `Enter a ${label}.`)
    .max(limit, `Use up to ${limit} characters.`)
}

export const workspaceSchema = z.object({
  resume: z.custom<CheckedResume | null>().transform((value, ctx) => {
    if (value instanceof CheckedResume) return value
    ctx.addIssue({
      code: 'custom',
      message: 'Select a resume or try the sample.',
    })
    return z.NEVER
  }),
  company: requiredText('company name', 100),
  jobTitle: requiredText('job title', 150),
  experience: z.union([z.literal(''), z.enum(levels)]),
  location: z.string().trim().max(120, 'Use up to 120 characters.'),
  description: z.string().max(descriptionLimit, 'Use up to 15,000 characters.'),
})
export type WorkspaceFields = z.input<typeof workspaceSchema>
export type AnalysisInput = z.output<typeof workspaceSchema>

export const emptyFields: WorkspaceFields = {
  resume: null,
  company: '',
  jobTitle: '',
  experience: '',
  location: '',
  description: '',
}

export const fictionalRole = {
  company: 'Northstar',
  jobTitle: 'Data Analyst',
  experience: 'Entry Level',
  location: 'Pune, India',
  description:
    'Build weekly sales dashboards using Python and SQL. Check data quality and explain trends to the Northstar team.',
} as const
