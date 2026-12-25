import { pdfFixture, docxFixture } from '../fixtures/resumes'
import { expect, test } from '@playwright/test'

const reference = new Map([
  [
    390,
    {
      x: 20,
      y: 350,
      width: 350,
      height: 870,
      page: 2515,
      art: [227, 107, 170, 128],
    },
  ],
  [
    834,
    {
      x: 40,
      y: 360,
      width: 754,
      height: 520,
      page: 1958,
      art: [420, 90, 340, 255],
    },
  ],
  [
    1440,
    {
      x: 144,
      y: 408,
      width: 1152,
      height: 448,
      page: 1936,
      art: [778, 43, 495, 371],
    },
  ],
])

for (const width of [
  320, 360, 375, 390, 430, 768, 834, 1024, 1280, 1440, 1920,
]) {
  test(`Home fits ${width}px in both themes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 })
    await page.goto('/')
    const design = reference.get(width)
    for (const dark of [false, true]) {
      if (dark) await page.getByRole('button', { name: 'Dark mode' }).click()
      await expect(page.locator('html')).toHaveAttribute(
        'data-theme',
        dark ? 'dark' : 'light',
      )
      await page.evaluate(() => document.fonts.ready)
      const geometry = await page.evaluate(() => {
        const art = document.querySelector<HTMLImageElement>('.flight')!
        const rect = art.getBoundingClientRect()
        const title = document.querySelector('h1')!
        const copy = document.querySelector('.intro')!.getBoundingClientRect()
        const workspace = document
          .querySelector('.workspace')!
          .getBoundingClientRect()
        const overflow = [
          ...document.querySelectorAll<HTMLElement>(
            'h1,h2,h3,p,button,label,summary,.field,.card,a,footer',
          ),
        ]
          .filter((el) => {
            if (el.getClientRects().length === 0) return false
            const box = el.getBoundingClientRect()
            return (
              box.x < -1 ||
              box.right > innerWidth + 1 ||
              el.scrollWidth > el.clientWidth + 1 ||
              (getComputedStyle(el).overflowY !== 'visible' &&
                el.scrollHeight > el.clientHeight + 1)
            )
          })
          .map((el) => el.tagName + '.' + el.className)
        return {
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
          overflow,
          headings: Math.round(
            title.clientHeight / parseFloat(getComputedStyle(title).lineHeight),
          ),
          titleGap: copy.top - title.getBoundingClientRect().bottom,
          introGap: workspace.top - copy.bottom,
          art: [rect.x, rect.y, rect.width, rect.height].map(Math.round),
          images: [...document.images].map((img) => img.naturalWidth),
          workspace: [
            workspace.x,
            workspace.y,
            workspace.width,
            workspace.height,
          ].map(Math.round),
        }
      })
      expect(geometry.width).toBe(width)
      expect(geometry.overflow).toEqual([])
      expect(geometry.headings).toBe(2)
      expect(geometry.titleGap).toBeGreaterThan(0)
      expect(geometry.introGap).toBeGreaterThan(0)
      expect(geometry.images).toEqual([1280, 22, 8])
      if (design) {
        expect(geometry.art).toEqual(design.art)
        expect(geometry.workspace).toEqual([
          design.x,
          design.y,
          design.width,
          design.height,
        ])
        expect(geometry.height).toBe(design.page)
      }
      await expect(
        page.getByRole('button', { name: 'Menu', exact: true }),
      ).toBeVisible({ visible: width < 768 })
      await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible({
        visible: width >= 768,
      })
    }
  })
}

test('file selection, sample, drop and memory-only workspace', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const requests: string[] = []
  page.on('request', (req) => {
    // Static validation code and local font variants may be requested on first use.
    const url = new URL(req.url())
    if (
      req.method() === 'GET' &&
      url.origin === new URL(page.url()).origin &&
      /^\/assets\/(?:validation\.worker-[\w-]+\.js|(?:inter|manrope)-latin-wght-normal-[\w-]+\.woff2)$/.test(
        url.pathname,
      ) &&
      !url.search &&
      !req.postData()
    )
      return
    requests.push(req.resourceType())
  })
  const picker = page.locator('input[type=file]')
  const file = pdfFixture
  const choose = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Upload PDF or DOCX' }).click()
  await (await choose).setFiles(file)
  await expect(page.locator('.drop-title')).toHaveText(file.name)
  await page.getByRole('button', { name: 'Remove resume' }).click()
  await picker.setInputFiles({ ...file, name: 'fixture.txt' })
  await expect(page.getByRole('alert')).toContainText('PDF or DOCX')
  const multiple = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    data.items.add(new File(['test'], 'first.pdf'))
    data.items.add(new File(['test'], 'second.pdf'))
    return data
  })
  await page
    .locator('.dropzone')
    .dispatchEvent('drop', { dataTransfer: multiple })
  await multiple.dispose()
  await expect(page.getByRole('alert')).toContainText('one resume')
  await page.getByRole('button', { name: 'Try a sample resume' }).click()
  await expect(page.getByText(/Fictional sample/).first()).toBeVisible()
  const transfer = await page.evaluateHandle(
    (bytes) => {
      const data = new DataTransfer()
      data.items.add(new File([Uint8Array.from(bytes)], 'drop.docx'))
      return data
    },
    [...(await docxFixture()).buffer],
  )
  await page
    .locator('.dropzone')
    .dispatchEvent('drop', { dataTransfer: transfer })
  await transfer.dispose()
  await expect(page.locator('.drop-title')).toHaveText('drop.docx')
  await expect(page.locator('.sample-preview')).toHaveCount(0)
  await page.getByLabel('Company').fill('synthetic company')
  await page.getByLabel('Job title').fill('test title')
  await page.getByLabel('Experience level').selectOption('Senior')
  await page.getByLabel('Location').fill('test city')
  const expand = page.getByRole('button', { name: 'Add job description' })
  await page.getByRole('button', { name: 'Hide job description' }).click()
  await expand.focus()
  await page.keyboard.press('Space')
  const description = page.getByRole('textbox', { name: 'Job description' })
  await description.fill('synthetic requirements')
  await page.getByRole('button', { name: 'Hide job description' }).click()
  await expand.click()
  await expect(description).toHaveValue('synthetic requirements')
  const action = page.getByRole('button', { name: /Optimize My Resume/ })
  await expect(action).toBeEnabled()
  await action.click()
  await expect(page.locator('.device-hint')).toContainText('Validation passed')
  await expect(action).toBeDisabled()
  const theme = page.getByRole('button', { name: 'Dark mode' })
  await theme.click()
  expect(
    await page.evaluate(() => [
      Object.values(localStorage),
      sessionStorage.length,
      location.search,
    ]),
  ).toEqual([['dark'], 0, ''])
  expect(requests).toEqual([])
  await page.reload()
  await expect(theme).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Company')).toHaveValue('')
  await expect(page.locator('#job-description')).toHaveValue('')
  await expect(page.locator('.drop-title')).toContainText(
    'Drop your resume here',
  )
  await theme.click()
  await expect(theme).toHaveAttribute('aria-pressed', 'false')
})

test('keyboard menu, section links, dialogs and accordion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto')
  await page.keyboard.press('Tab')
  await expect(page.getByText('Skip to resume workspace')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const menu = page.getByRole('button', { name: 'Menu' })
  await expect(menu).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/BNBEK-1/vivek-creates',
  )
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.keyboard.press('Tab')
  const theme = page.getByRole('button', { name: 'Dark mode' })
  await expect(theme).toBeFocused()
  await page.keyboard.press('Space')
  await expect(theme).toHaveAttribute('aria-pressed', 'true')
  await menu.click()
  await dialog.getByRole('link', { name: 'Common questions' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/#faq$/)
  const items = page.locator('summary')
  // The history URL changes before the router commits focus to the section.
  await expect(page.locator('#faq')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(items.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('details[open]')).toHaveCount(1)
  await items.nth(1).click()
  await expect(page.locator('details[open]')).toHaveCount(1)
  await items.nth(1).click()
  await expect(page.locator('details[open]')).toHaveCount(0)
  await page.getByRole('button', { name: 'About' }).click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Privacy' })
    .click()
  await expect(page).toHaveURL(/#privacy$/)
})
