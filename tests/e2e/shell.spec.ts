import { expect, test } from '@playwright/test'

for (const [width, gutter] of [
  [390, 20],
  [834, 40],
  [1440, 144],
] as const) {
  test(`renders the wordmark locally at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    const errors: string[] = []
    const external: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== baseURL)
        external.push(request.resourceType())
    })

    await page.setViewportSize({ width, height: 800 })
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['content-security-policy']).toContain(
      "connect-src 'self';",
    )
    await expect(page).toHaveTitle('vivek.creates')
    const brand = page
      .getByRole('navigation')
      .getByRole('link', { name: 'vivek.creates' })
    await expect(brand).toBeVisible()
    await expect(brand).toHaveCSS('font-size', '25px')
    await expect(brand).toHaveCSS('font-weight', '800')
    await expect(brand.locator('span')).toHaveCSS('color', 'rgb(82, 128, 255)')
    const loaded = await page.evaluate(async () => {
      const fonts = await document.fonts.load('800 25px Manrope')
      return fonts.length
    })
    expect(loaded).toBeGreaterThan(0)
    const bounds = await brand.boundingBox()
    expect(bounds?.x).toBeCloseTo(gutter, 0)
    await expect(brand).toHaveCSS('line-height', '35px')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(
      page.getByRole('button', { name: /Optimize My Resume/ }),
    ).toBeDisabled()
    expect(external).toEqual([])
    expect(errors).toEqual([])
  })
}
