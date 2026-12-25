import miraPdf from './Mira-Shah.pdf?inline'
import { formats } from './fileSelection'

// Bundled with the page so sample and picker inputs take the same path offline.
export function sampleFile() {
  const data = atob(miraPdf.slice(miraPdf.indexOf(',') + 1))
  return new File(
    [Uint8Array.from(data, (char) => char.charCodeAt(0))],
    'Mira-Shah.pdf',
    { type: formats.pdf },
  )
}
