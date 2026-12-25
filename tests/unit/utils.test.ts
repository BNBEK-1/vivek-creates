import { expect, it } from 'vitest'
import { cn } from '@/lib/utils'

it('keeps the last conflicting utility and drops inactive classes', () => {
  expect(cn('px-2 font-bold', { hidden: false, 'px-4': true })).toBe(
    'font-bold px-4',
  )
})
