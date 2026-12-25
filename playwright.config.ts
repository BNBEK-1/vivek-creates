import { defineConfig } from '@playwright/test'

const port = Number(process.env.PREVIEW_PORT ?? 4174)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/preview.ts',
  workers: 3,
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
})
