import type { AnalysisInput } from '@/features/optimization/workspaceSchema'
export type ResumeInput = AnalysisInput
export type JobTarget = Omit<ResumeInput, 'resume'>
export interface ResumeSection {
  title: string
  entries: string[]
}
export interface ResumeDocument {
  sections: ResumeSection[]
}
export interface CompanyResearch {
  sources: { title: string; url?: string }[]
  date: string | null
}
export type AnalysisProgress = {
  state: 'pending' | 'in progress' | 'completed' | 'failed' | 'cancelled'
  done: number
}
export interface ATSScore {
  original: number
  proposed: number
  breakdown: Record<string, string>
}
export interface KeywordMatch {
  term: string
  matched: boolean
}
export interface ResumeSuggestion {
  section: string
  before: string
  after: string
}
export interface ExportSettings {
  template: 'Classic' | 'Modern' | 'Minimal'
  size: number
  margin: number
  filename: string
  format: 'PDF' | 'DOCX'
}
export interface ExportService {
  generate(
    document: ResumeDocument,
    settings: ExportSettings,
    signal: AbortSignal,
  ): Promise<Blob>
}
export type ApplicationError =
  | 'invalid'
  | 'large'
  | 'protected'
  | 'scanned'
  | 'empty'
  | 'browser'
  | 'acceleration'
  | 'research'
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'results'
  | 'export'
  | 'expired'
