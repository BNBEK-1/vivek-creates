import { describe, expect, it } from 'vitest'
import {
  detectWebGpuCapability,
  filterSafeAiSuggestions,
  LOCAL_AI_MODELS,
  selectRecommendedModel,
} from '@/features/optimization/localAi'

describe('localAi model catalog and selection', () => {
  it('discloses license and download size for every catalog model', () => {
    expect(LOCAL_AI_MODELS.length).toBeGreaterThanOrEqual(3)
    for (const model of LOCAL_AI_MODELS) {
      expect(model.license.length).toBeGreaterThan(0)
      expect(model.downloadSizeMb).toBeGreaterThan(0)
      expect(model.minVramMb).toBeGreaterThan(0)
    }
  })

  it('selects hardware-appropriate model or falls back to null', () => {
    expect(
      selectRecommendedModel({
        supported: false,
        adapterAvailable: false,
        deviceMemoryGb: 16,
        reason: 'Unsupported',
      }),
    ).toBeNull()

    const highMem = selectRecommendedModel({
      supported: true,
      adapterAvailable: true,
      deviceMemoryGb: 16,
      reason: 'OK',
    })
    expect(highMem?.downloadSizeMb).toBeGreaterThanOrEqual(1000)

    const lowMem = selectRecommendedModel({
      supported: true,
      adapterAvailable: true,
      deviceMemoryGb: 2,
      reason: 'OK',
    })
    expect(lowMem?.downloadSizeMb).toBeLessThanOrEqual(500)
  })

  it('falls back safely in environments without WebGPU', async () => {
    const cap = await detectWebGpuCapability()
    expect(typeof cap.reason).toBe('string')
    if (!cap.adapterAvailable) {
      expect(cap.reason).toMatch(/standard mode/i)
    }
  })
})

describe('filterSafeAiSuggestions', () => {
  it('validates structured JSON and blocks hallucinated metrics', () => {
    const raw = JSON.stringify({
      suggestions: [
        {
          sectionIndex: 0,
          entryIndex: 0,
          category: 'action-verb',
          before: 'Worked on SQL queries.',
          after: 'Contributed to SQL queries.',
          reason: 'Clearer phrasing.',
        },
        {
          sectionIndex: 0,
          entryIndex: 1,
          category: 'clarity',
          before: 'Built dashboard.',
          after: 'Built dashboard increasing revenue by 45%.',
          reason: 'Invented metric that must be blocked.',
        },
      ],
    })

    const result = filterSafeAiSuggestions(raw, [
      {
        title: 'Experience',
        entries: ['Worked on SQL queries.', 'Built dashboard.'],
      },
    ])
    expect(result.accepted).toHaveLength(1)
    expect(result.accepted[0]?.after).toBe('Contributed to SQL queries.')
    expect(result.blockedCount).toBe(1)
  })

  it('rejects malformed JSON safely', () => {
    expect(
      filterSafeAiSuggestions('{invalid', [{ title: 'Summary', entries: [] }]),
    ).toEqual({
      accepted: [],
      blockedCount: 0,
    })
  })
})

it('blocks mismatched source entries and invented claims without digits', () => {
  const entry = {
    sectionIndex: 0,
    entryIndex: 0,
    category: 'action-verb',
    before: 'Worked on SQL queries.',
    after: 'Contributed to SQL queries.',
    reason: 'Review this change.',
  }
  const payload = JSON.stringify({ suggestions: [entry] })
  const source = [{ title: 'Experience', entries: [entry.before] }]
  expect(filterSafeAiSuggestions(payload, []).blockedCount).toBe(1)
  expect(
    filterSafeAiSuggestions(payload, [
      { title: 'Experience', entries: ['Other text.'] },
    ]).blockedCount,
  ).toBe(1)
  const invented = {
    ...entry,
    after: 'Led Kubernetes migration for another company.',
  }
  expect(
    filterSafeAiSuggestions(JSON.stringify({ suggestions: [invented] }), source)
      .blockedCount,
  ).toBe(1)
  expect(filterSafeAiSuggestions(payload, source).accepted[0]?.applicable).toBe(
    false,
  )
})
