import { test, expect } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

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
