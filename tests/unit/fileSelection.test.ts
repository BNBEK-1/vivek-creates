import { describe, it, expect } from 'vitest'
import { selectionError } from '@/features/resume-parser/fileSelection'

describe('resume picker feedback', () => {
  it.each(['demo.PDF', 'demo.docx', 'two.parts.DocX'])(
    'allows a supported %s at the exact limit',
    (name) => {
      expect(selectionError({ name, size: 5_000_000 })).toBeNull()
    },
  )
  it.each(['demo.txt', 'demo.pdf.exe', 'demo.doc', 'demo', 'demo.docx '])(
    'rejects %s',
    (name) => {
      expect(selectionError({ name, size: 100 })).toContain('PDF or DOCX')
    },
  )
  it('rejects an empty selection', () => {
    expect(selectionError({ name: 'empty.pdf', size: 0 })).toContain('empty')
  })
  it('rejects a file one byte too large', () => {
    expect(selectionError({ name: 'large.pdf', size: 5_000_001 })).toContain(
      '5 MB',
    )
  })
})
