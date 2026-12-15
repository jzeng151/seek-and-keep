import { test, expect } from '@playwright/test'

// Start logged OUT (override the shared authenticated storageState) to drive the
// real login form end-to-end against local GoTrue.
test.use({ storageState: { cookies: [], origins: [] } })

test.describe('login', () => {
  test('Google sign-in returns to the same site without carrying tour or query parameters', async ({ page }) => {
    // Stop at the provider boundary. The PKCE verifier belongs to this origin.
    await page.route('**/auth/v1/authorize?**', route => route.fulfill({ status: 204 }))
    await page.goto('/?from=tour#signin')
    const origin = new URL(page.url()).origin
    const request = page.waitForRequest('**/auth/v1/authorize?**')
    await page.getByRole('button', { name: 'Continue with Google' }).click()
    const params = new URL((await request).url()).searchParams
    expect(params.get('provider')).toBe('google')
    expect(params.get('code_challenge_method')).toBe('s256')
    expect(params.get('redirect_to')).toBe(`${origin}/`)
  })

  test('mobile scrolling blends the scenes in place, including when a visitor stops halfway', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const header = page.getByRole('banner')
    const nav = page.getByRole('navigation', { name: 'Tracker features' })
    await expect(nav).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const top = await header.boundingBox()
    const rail = await nav.boundingBox()
    await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 8))
    const offset = await page.evaluate(() => scrollY)
    expect(offset).toBeGreaterThan(0)
    const layers = page.locator('#picture .scene:visible')
    await expect(layers).toHaveCount(2)
    await page.getByRole('button', { name: 'Pause motion' }).click()
    await expect(layers).toHaveCount(2)
    expect(await page.evaluate(() => scrollY)).toBe(offset)
    expect((await header.boundingBox())!.y).toBeCloseTo(top!.y, 0)
    expect((await nav.boundingBox())!.y).toBeCloseTo(rail!.y, 0)
    await page.keyboard.press('End')
    await expect(page.getByRole('heading', { name: 'Where did I leave off?' })).toBeVisible()
  })

  test('a direct link opens the right feature after session lookup', async ({ page }) => {
    await page.goto('/#documents')
    await expect(page.getByRole('heading', { name: 'Which résumé did I send?' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Files', exact: true })).toHaveAttribute('aria-current', 'step')
  })

  test('both registration buttons open the account form without losing the current scene', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep track of where you apply.')
    const signup = page.getByRole('button', { name: 'Sign up', exact: true })
    for (const step of ['Jobs', 'Progress']) {
      await page.getByRole('button', { name: step, exact: true }).click()
      const button = step === 'Jobs' ? signup.first() : signup.last()
      await expect(signup).toHaveCount(step === 'Jobs' ? 1 : 2)
      await button.click()
      const dialog = page.getByRole('dialog', { name: 'Create your account' })
      await expect(page.locator('#picture')).toBeInViewport()
      await expect(dialog.getByLabel('Email')).toBeVisible()
      await expect(dialog.getByRole('button', { name: 'Create account' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(button).toBeFocused()
    }
    await expect(page.getByRole('button', { name: 'View progress' })).toBeVisible()
  })

  test('the demo remembers notes and stage changes only within the current visit', async ({ page }) => {
    const writes: string[] = []
    page.on('request', r => {
      if (r.method() !== 'GET' && r.url().includes('/rest/v1/')) writes.push(r.method())
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Follow-up', exact: true }).click()
    await page.getByRole('button', { name: 'Add a note' }).click()
    const demo = page.getByRole('dialog')
    await demo.getByLabel('Contact (optional)').fill('Recruiting team')
    await demo.getByLabel('Conversation note (optional)').fill('Check <b>dates</b> & times')
    await demo.getByRole('button', { name: 'Save follow-up' }).click()
    await expect(demo.getByText('Check <b>dates</b> & times')).toBeVisible()
    await demo.getByLabel('Stage').selectOption('Saved')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Progress' }).click()
    const badge = page.getByRole('button', { name: /View by stage/ })
    await expect(badge).toContainText('1 sent · 2 saved')
    await badge.click()
    await demo.getByRole('button', { name: 'Saved 2' }).click()
    await demo.getByRole('searchbox').fill('Application 1')
    await demo.getByRole('button', { name: 'Application 1 Saved' }).click()
    await expect(demo.getByText('Recruiting team')).toBeVisible()
    await expect(demo.getByText('Check <b>dates</b> & times')).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Progress' }).click()
    await expect(badge).toContainText('2 sent · 1 saved')
    expect(writes).toEqual([])
  })

  test('signs in with email and password, then reaches the dashboard', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('button', { name: /Continue with Google/ })).toBeVisible()
    await page.getByLabel('Email').fill('demo@local.test')
    await page.getByLabel('Password').fill('password123')
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
    await expect(page.getByText('Figma · Sr. Product Designer')).toBeVisible()
  })

  test('shows an error for bad credentials', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('button', { name: 'Sign in' }).click()
    await page.getByLabel('Email').fill('demo@local.test')
    await page.getByLabel('Password').fill('wrong-password')
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toHaveCount(0)
  })
})
