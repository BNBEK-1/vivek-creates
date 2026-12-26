import { z } from 'zod'
import {
  validateFactualPreservation,
  type OptimizationSuggestion,
} from './suggestions'

z.config({ jitless: true })

export interface LocalAiModel {
  id: string
  label: string
  family: string
  license: string
  downloadSizeMb: number
  minVramMb: number
  note: string
}

/**
 * Reference catalog. Only the pinned SmolLM2 record is configured against `@mlc-ai/web-llm`
 * documentation. Users must give explicit consent before any model download.
 * Never downloaded automatically.
 */
export const LOCAL_AI_MODELS: ReadonlyArray<LocalAiModel> = [
  {
    id: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
    label: 'SmolLM2 360M (Compact)',
    family: 'SmolLM2',
    license: 'Apache-2.0',
    downloadSizeMb: 214,
    minVramMb: 1024,
    note: 'Smallest footprint for basic clarity phrasing on low-memory devices.',
  },
  {
    id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    label: 'Qwen 2.5 0.5B (Lightweight)',
    family: 'Qwen2.5',
    license: 'Apache-2.0',
    downloadSizeMb: 400,
    minVramMb: 1024,
    note: 'Apache-2.0 licensed lightweight model for short bullet rewrites.',
  },
  {
    id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',
    label: 'Llama 3.2 1B (Balanced)',
    family: 'Llama 3.2',
    license: 'Llama 3.2 Community License',
    downloadSizeMb: 695,
    minVramMb: 1200,
    note: 'Balanced local quality; check Llama Community License before commercial redistribution.',
  },
  {
    id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC',
    label: 'Qwen 2.5 3B (Higher quality)',
    family: 'Qwen2.5',
    license: 'Research license · disabled',
    downloadSizeMb: 1800,
    minVramMb: 3072,
    note: 'Better nuance for summaries and bullet points; requires stronger WebGPU memory.',
  },
]

export interface WebGpuCapability {
  supported: boolean
  adapterAvailable: boolean
  deviceMemoryGb: number | null
  shaderF16?: boolean
  reason: string
}

export type LocalAiStatus =
  | { state: 'standard-mode'; reason: string }
  | { state: 'ready-for-consent'; model: LocalAiModel }
  | { state: 'loading'; model: LocalAiModel; progress: number; label: string }
  | { state: 'loaded'; model: LocalAiModel }
  | { state: 'cancelled'; reason: string }
  | { state: 'error'; reason: string }

interface NavigatorWithGpu {
  gpu?: {
    requestAdapter?: () => Promise<{
      name?: string
      features?: { has: (name: string) => boolean }
      limits?: { maxStorageBufferBindingSize: number }
    } | null>
  }
  deviceMemory?: number
}

/**
 * Detects browser WebGPU availability safely without requesting external
 * resources or downloading models.
 */
export async function detectWebGpuCapability(): Promise<WebGpuCapability> {
  if (typeof navigator === 'undefined') {
    return {
      supported: false,
      adapterAvailable: false,
      deviceMemoryGb: null,
      reason: 'Browser environment unavailable. Using standard mode.',
    }
  }

  const nav = navigator as NavigatorWithGpu
  const deviceMemoryGb =
    typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null

  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
    return {
      supported: false,
      adapterAvailable: false,
      deviceMemoryGb,
      reason: 'WebGPU is not supported in this browser. Using standard mode.',
    }
  }

  try {
    const adapter = await nav.gpu.requestAdapter()
    if (!adapter) {
      return {
        supported: true,
        adapterAvailable: false,
        deviceMemoryGb,
        reason: 'No compatible WebGPU adapter found. Using standard mode.',
      }
    }
    const compatible =
      !!adapter.features?.has('shader-f16') &&
      (adapter.limits?.maxStorageBufferBindingSize ?? 0) >= 134217728
    if (!compatible)
      return {
        supported: true,
        adapterAvailable: false,
        deviceMemoryGb,
        reason:
          'This adapter lacks shader-f16 or sufficient buffer space. Standard mode is available.',
      }
    return {
      supported: true,
      shaderF16: true,
      adapterAvailable: true,
      deviceMemoryGb,
      reason: 'WebGPU detected. Optional local AI can be enabled with consent.',
    }
  } catch {
    return {
      supported: true,
      adapterAvailable: false,
      deviceMemoryGb,
      reason: 'WebGPU check failed. Using standard mode.',
    }
  }
}

export function selectRecommendedModel(
  capability: WebGpuCapability,
): LocalAiModel | null {
  if (!capability.supported || !capability.adapterAvailable) return null
  if (capability.shaderF16) return LOCAL_AI_MODELS[0] ?? null
  if (capability.deviceMemoryGb !== null && capability.deviceMemoryGb >= 8) {
    return LOCAL_AI_MODELS[3] ?? LOCAL_AI_MODELS[0] ?? null
  }
  if (capability.deviceMemoryGb !== null && capability.deviceMemoryGb >= 4) {
    return LOCAL_AI_MODELS[2] ?? LOCAL_AI_MODELS[0] ?? null
  }
  return LOCAL_AI_MODELS[0] ?? null
}

export const aiSuggestionItemSchema = z.object({
  sectionIndex: z.number().int().nonnegative(),
  entryIndex: z.number().int().nonnegative(),
  category: z.enum(['action-verb', 'clarity', 'grammar', 'keyword-review']),
  before: z.string().min(1).max(2000),
  after: z.string().min(1).max(2000),
  reason: z.string().min(1).max(400),
})

export const aiSuggestionPayloadSchema = z.object({
  suggestions: z.array(aiSuggestionItemSchema).max(20),
})

export type ValidatedAiPayload = z.output<typeof aiSuggestionPayloadSchema>

/**
 * Validates raw JSON output from an optional local AI model and rejects any
 * suggestion that does not match the source or an approved edit. Output is review-only.
 */
export function filterSafeAiSuggestions(
  rawJson: string,
  sections: import('@/types/workflow').ResumeDocument['sections'],
): {
  accepted: OptimizationSuggestion[]
  blockedCount: number
} {
  let parsed: unknown
  try {
    if (rawJson.length > 100000) return { accepted: [], blockedCount: 0 }
    parsed = JSON.parse(rawJson)
  } catch {
    return { accepted: [], blockedCount: 0 }
  }

  const result = aiSuggestionPayloadSchema.safeParse(parsed)
  if (!result.success) return { accepted: [], blockedCount: 0 }

  const accepted: OptimizationSuggestion[] = []
  let blockedCount = 0

  result.data.suggestions.forEach((item, index) => {
    const factualCheck = validateFactualPreservation(item.before, item.after)
    if (
      !factualCheck.ok ||
      sections[item.sectionIndex]?.entries[item.entryIndex] !== item.before
    ) {
      blockedCount++
      return
    }
    accepted.push({
      id: `ai-${index}-${item.sectionIndex}-${item.entryIndex}`,
      sectionIndex: item.sectionIndex,
      entryIndex: item.entryIndex,
      sectionTitle:
        sections[item.sectionIndex]?.title ??
        `Section ${item.sectionIndex + 1}`,
      category: item.category,
      before: item.before,
      after: item.after,
      reason: item.reason,
      evidence: `Section ${item.sectionIndex + 1}, entry ${item.entryIndex + 1}`,
      applicable: false,
      source: 'local-ai',
    })
  })

  return { accepted, blockedCount }
}
