import { test, expect } from '@playwright/test'

// Start logged OUT (override the shared authenticated storageState) to drive the
// real login form end-to-end against local GoTrue.
test.use({ storageState: { cookies: [], origins: [] } })

test.describe('login', () => {
  test('signs in with email and password, then reaches the dashboard', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Continue with Google/ })).toBeVisible()
    await page.getByLabel('Email').fill('demo@local.test')
    await page.getByLabel('Password').fill('password123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
    await expect(page.getByText('Figma · Sr. Product Designer')).toBeVisible()
  })

  test('shows an error for bad credentials', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Email').fill('demo@local.test')
    await page.getByLabel('Password').fill('wrong-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toHaveCount(0)
  })
})
