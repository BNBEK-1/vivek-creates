import type { ResumeDocument } from '@/types/workflow'
export interface Draft {
  doc: ResumeDocument
  review: Record<number, 'Accepted' | 'Rejected'>
}
export interface History {
  past: Draft[]
  present: Draft
  future: Draft[]
}
export function initial(doc: ResumeDocument): History {
  return { past: [], present: { doc, review: {} }, future: [] }
}
export function historyReducer(
  h: History,
  action: 'undo' | 'redo' | Draft,
): History {
  const { past, present, future } = h
  if (action === 'undo') {
    const last = past.at(-1)
    return last
      ? { past: past.slice(0, -1), present: last, future: [present, ...future] }
      : h
  }
  if (action === 'redo') {
    const first = future[0]
    return first
      ? { past: [...past, present], present: first, future: future.slice(1) }
      : h
  }
  return { past: [...past.slice(-49), present], present: action, future: [] }
}
