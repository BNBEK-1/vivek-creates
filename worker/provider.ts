import type { Company } from '../src/features/company-research/directory'
import type { Job, Research } from '../src/features/company-research/contract'
export interface Provider {
  resolve(company: string): Company | 'unsupported' | 'ambiguous'
  search(company: Company, role: string, signal: AbortSignal): Promise<Research>
  normalize(content: string): string
  source(company: Company, id: number): string
}
export type Listing = Job
