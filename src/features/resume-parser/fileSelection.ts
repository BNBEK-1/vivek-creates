export const maxFileSize = 5_000_000
export const formats = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

export type ResumeFormat = keyof typeof formats

export function formatOf(name: string): ResumeFormat | undefined {
  if (
    /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name) ||
    !/^[^\\/]+\.(pdf|docx)$/i.test(name)
  )
    return
  return name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx'
}

export function selectionError(
  file: Pick<File, 'name' | 'size'> & { type?: string },
): string | null {
  const format = formatOf(file.name)
  if (!format) return 'Choose a PDF or DOCX file.'
  if (file.size === 0) return 'This file is empty. Choose another resume.'
  if (file.size > maxFileSize) return 'Choose a file up to 5 MB.'
  const mime = file.type?.split(';')[0]?.trim().toLowerCase()
  if (mime && mime !== 'application/octet-stream' && mime !== formats[format]) {
    return 'The file type and extension disagree. Export a fresh PDF or DOCX.'
  }
  return null
}

export function displaySize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`
  if (bytes < 1_000_000) return `${Number((bytes / 1_000).toFixed(1))} KB`
  return `${Number((bytes / 1_000_000).toFixed(2))} MB`
}
