import { inspectFile } from './inspect'
import { formats, type ResumeFormat } from './fileSelection'
// Only bytes and format cross the worker boundary. Recheck limits before inspecting.
self.onmessage = async ({
  data: { bytes, format },
}: MessageEvent<{ bytes: ArrayBuffer; format: ResumeFormat }>) => {
  self.postMessage(
    await inspectFile({
      name: 'document.' + format,
      size: bytes.byteLength,
      type: formats[format],
      arrayBuffer: async () => bytes,
    }),
  )
}
