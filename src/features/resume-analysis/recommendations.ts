import type { Assessment } from './rubric'
export function recommend(parts: Assessment[]) {
  return Array.from(
    new Set(
      parts.flatMap((part) => (part.earned === null ? [] : part.suggestions)),
    ),
  )
}
