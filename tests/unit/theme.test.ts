import { afterEach, expect, it, vi } from 'vitest'
import { readTheme, saveTheme } from '@/lib/theme'

afterEach(() => vi.unstubAllGlobals())

it('ignores unknown theme values', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'unexpected' })
  expect(readTheme()).toBe('light')
})

it('keeps working when browser storage is blocked', () => {
  function blocked() {
    throw new Error('storage disabled')
  }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  expect(readTheme()).toBe('light')
  expect(() => saveTheme('dark')).not.toThrow()
})
