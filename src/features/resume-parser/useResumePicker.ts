import { useEffect, useRef, useState } from 'react'
import { CheckedResume } from './validate'
import { sampleFile } from './sample'

interface PickerActions {
  onClear: () => void
  onReady: (value: CheckedResume) => void
}

export function useResumePicker({ onClear, onReady }: PickerActions) {
  const current = useRef<AbortController | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => () => current.current?.abort(), [])

  function discard() {
    current.current?.abort()
    current.current = null
    setError(null)
    setChecking(false)
    onClear()
  }

  async function choose(files: FileList | null, sample = false) {
    const candidate = sample ? sampleFile() : files?.[0]
    if (!candidate) return
    discard()
    if (files && files.length !== 1) {
      setError('Choose one resume at a time.')
      return
    }

    if (
      typeof Worker === 'undefined' ||
      typeof AbortController === 'undefined'
    ) {
      setError(
        'Local file checks are unavailable. Please use an updated browser.',
      )
      return
    }
    const request = new AbortController()
    current.current = request
    setChecking(true)
    try {
      const result = await CheckedResume.check(
        candidate,
        request.signal,
        sample,
      )
      if (request.signal.aborted) return
      if (typeof result === 'string') setError(result)
      else onReady(result)
    } catch {
      if (!request.signal.aborted)
        setError('Unable to check this file. Please try again.')
    } finally {
      if (current.current === request) {
        current.current = null
        setChecking(false)
      }
    }
  }

  return { choose, discard, checking, error }
}
