export const packName = 'SmolLM2-360M-Instruct-q4f16_1-MLC'
export const modelRoot = '/offline-ai/resolve/main/'
export const wasmFile = 'SmolLM2-360M-Instruct-q4f16_1_cs1k-webgpu.wasm'
export type RunInput = { messages: string; choices: number }
export type ModelEvent =
  | { kind: 'progress'; fraction: number }
  | { kind: 'ready' }
  | { kind: 'generated'; answer: string }
  | { kind: 'error' }
  | { kind: 'cleared' }
export type Command =
  { kind: 'load' } | { kind: 'clear' } | { kind: 'suggest'; input: RunInput }
