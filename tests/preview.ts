import { preview } from 'vite'
import type { FullConfig } from '@playwright/test'

// Own the server in Playwright's process so teardown never has to kill an npm shell.
export default async function startPreview(config: FullConfig) {
  const origin = new URL(config.projects[0]!.use.baseURL!)
  const server = await preview({
    preview: {
      host: origin.hostname,
      port: Number(origin.port),
      strictPort: true,
    },
  })
  return async () => {
    await server.close()
  }
}
