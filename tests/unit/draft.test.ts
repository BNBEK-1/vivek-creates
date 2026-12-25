import { expect, test } from 'vitest'
import { historyReducer, initial } from '@/store/draft'
import { original, demonstrate } from '@/features/resume-analysis/example'
test('undo restores review and redo is cleared by branching', () => {
  const h = initial(original)
  const accepted = historyReducer(h, {
    doc: original,
    review: { 0: 'Accepted' },
  })
  const undone = historyReducer(accepted, 'undo')
  expect(undone.present).toEqual(h.present)
  expect(historyReducer(undone, 'redo').present).toEqual(accepted.present)
  expect(historyReducer(undone, h.present).future).toHaveLength(0)
})
test('bounded draft history', () => {
  let h = initial(original)
  for (let i = 0; i < 80; i++) h = historyReducer(h, h.present)
  expect(h.past).toHaveLength(50)
})
test('cancel stops sample progress', async () => {
  const task = new AbortController()
  let moves = 0
  const work = demonstrate(task.signal, () => moves++)
  task.abort()
  await expect(work).rejects.toMatchObject({ name: 'AbortError' })
  expect(moves).toBe(0)
})
