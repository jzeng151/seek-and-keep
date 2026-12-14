import { test, expect } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('wide screens keep the reading size bounded from night to sunrise', async ({ page }) => {
  await page.setViewportSize({ width: 2543, height: 1270 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveCSS('font-size', '68px')
  await expect(heading).toHaveCSS('color', 'rgb(237, 230, 217)')
  await expect(page.locator('#text')).toHaveCSS('font-size', '20px')
  await page.keyboard.press('End')
  await expect(heading).toHaveCSS('color', 'rgb(36, 48, 70)')
  await expect(heading).toHaveCSS('font-size', '68px')
  await expect(page.locator('#chapters')).toBeInViewport({ ratio: 1 })
})

test('at high zoom a chapter can scroll back to its heading and account controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 200 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#progress')
  const progress = page.getByRole('button', { name: 'View progress', exact: true })
  await expect(progress).toBeVisible()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.locator('#chapters')).toBeInViewport()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(page.locator('#signin')).toBeInViewport({ ratio: 1 })
  await expect(progress).toBeVisible()
  await page.getByRole('button', { name: 'Listings', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Job postings expire.' })).toBeInViewport()
})

test('extra text spacing does not clip the account controls or follow-up date', async ({ page }) => {
  await page.setViewportSize({ width: 386, height: 650 })
  await page.goto('/#follow-up')
  await page.addStyleTag({ content: `
    * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }
    p { margin-bottom: 2em !important }
  ` })
  await expect(page.locator('#signup')).toBeInViewport({ ratio: 1 })
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(page.getByRole('button', { name: 'Add a note' })).toBeVisible()
  await expect.poll(() => page.locator('.caption > span').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
})

test('a long follow-up stays readable below the header on short landscape screens', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 180 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#follow-up')
  await page.getByRole('button', { name: 'Add a note' }).click()
  const dialog = page.getByRole('dialog')
  const action = 'Ｗ'.repeat(80)
  await dialog.getByLabel('Action', { exact: true }).fill(action)
  await dialog.getByRole('button', { name: 'Save follow-up' }).click()
  await expect(dialog.getByLabel('Stage')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  const badge = page.locator('#kept')
  await expect(badge.locator('#name')).toHaveText(action)
  await badge.scrollIntoViewIfNeeded()
  const headerBottom = await page.locator('.tour header').evaluate(el => el.getBoundingClientRect().bottom)
  expect(await badge.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(headerBottom)
  await expect(badge).toBeInViewport({ ratio: 1 })
})

test('a chapter transition resumes after a dialog interrupts it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Tracker features' })).toBeVisible()
  // Trigger both clicks in the same task so a fast machine cannot finish the jump first.
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('[data-step="4"]')!.click()
    document.querySelector<HTMLButtonElement>('#signup')!.click()
  })
  await expect(page.getByRole('dialog', { name: 'Create your account' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Open Application 1 in the demo' })).toBeVisible()
  await expect(page.locator('#picture .scene:visible')).toHaveCount(1)
})

test('scrolling away from a focused plane returns focus to chapter navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#progress')
  const plane = page.getByRole('button', { name: 'Open Application 3 in the demo' })
  await plane.focus()
  await page.evaluate(() => scrollBy(0, -0.1 * (document.documentElement.scrollHeight - innerHeight)))
  await expect(plane).toBeHidden()
  await expect(page.getByRole('button', { name: 'Progress', exact: true })).toBeFocused()
})

test('without canvas, chapters still respond to keys and scrolling', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Pause|Play) motion$/ })).toHaveCount(0)
  await page.keyboard.press('End')
  await expect(page.getByRole('button', { name: 'View progress', exact: true })).toBeVisible()
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 4))
  await expect(page.getByRole('heading', { name: 'Job postings expire.' })).toBeVisible()
})

test('editing a completed demo note preserves its date and completion', async ({ page }) => {
  await page.goto('/#follow-up')
  await page.getByRole('button', { name: 'Add a note' }).click()
  const dialog = page.getByRole('dialog')
  const when = dialog.getByLabel('When')
  const original = await when.inputValue()
  await dialog.getByRole('button', { name: 'Save follow-up' }).click()
  await dialog.getByRole('button', { name: 'Mark done' }).click()
  await page.clock.setFixedTime(new Date(Date.now() + 4 * 86400000))
  await dialog.getByRole('button', { name: 'Edit' }).click()
  await expect(when).toHaveValue(original)
  await dialog.getByLabel('Conversation note (optional)').fill('Check the shift schedule.')
  await dialog.getByRole('button', { name: 'Save follow-up' }).click()
  await expect(dialog.getByText('Check the shift schedule.')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Undo' })).toBeVisible()
})
