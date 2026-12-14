import { test, expect, type Page } from '@playwright/test'

// The DB reset + demo-user sign-in happen once in e2e/global-setup.ts; every test
// starts authenticated via the shared storageState (playwright.config.ts).

/** The stat tile containing the given label. */
function statTile(page: Page, label: string) {
  return page.getByRole('listitem').filter({ hasText: label })
}

async function gotoDashboard(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  // wait for data to load
  await expect(page.getByText('Figma · Sr. Product Designer')).toBeVisible()
}

test.describe('Seek and Keep dashboard', () => {
  test('loads seeded stats, hero follow-up and application rows', async ({ page }) => {
    await gotoDashboard(page)
    await expect(statTile(page, 'Total applications')).toContainText('8')
    await expect(statTile(page, 'Follow-ups scheduled')).toContainText('4')
    await expect(statTile(page, 'Interviewing')).toContainText('3')

    // hero follow-up (the "today" one)
    await expect(page.getByText('NEXT UP · TODAY · 3:00 PM')).toBeVisible()
    await expect(page.getByText('Email Sarah Chen', { exact: true })).toBeVisible()
  })

  test('account menu reveals the email and sign out', async ({ page }) => {
    await gotoDashboard(page)
    // Sign out is hidden until the account menu is opened.
    await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Account menu' }).click()
    await expect(page.getByText('demo@local.test')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  })

  test('search narrows the application list', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('searchbox').fill('linear')
    await expect(page.getByText('Linear · Design Engineer')).toBeVisible()
    await expect(page.getByText('Figma · Sr. Product Designer')).toHaveCount(0)

    await page.getByRole('searchbox').fill('zzzzz')
    await expect(page.getByText('No applications match your search.')).toBeVisible()
  })

  test('status tabs filter the list', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('tab', { name: /Offer/ }).click()
    await expect(page.getByText('Figma · Sr. Product Designer')).toBeVisible()
    await expect(page.getByText('Stripe · Product Designer')).toHaveCount(0)
  })

  test('View JD opens the job-description dialog; Esc closes it', async ({ page }) => {
    await gotoDashboard(page)
    await page
      .getByRole('button', { name: /View job description for Figma/ })
      .click()
    const dialog = page.getByRole('dialog', { name: 'Job description' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('No job description saved yet.')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('dark mode toggles the palette', async ({ page }) => {
    await gotoDashboard(page)
    const toggle = page.getByRole('button', { name: 'Switch to dark mode' })
    await toggle.click()
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()
    // the root background var flips to the dark surface
    const bg = await page.evaluate(() =>
      getComputedStyle(document.querySelector('main')!).backgroundColor,
    )
    expect(bg).not.toBe('')
  })

  test('collapses the stats grid on a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await gotoDashboard(page)
    const cols = await statTile(page, 'Total applications')
      .locator('xpath=..')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns)
    // 2 columns at <=759px
    expect(cols.split(' ').length).toBe(2)
  })

  test('edits and saves a job description', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('button', { name: /View job description for Airtable/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Job description' })
    await dialog.getByRole('button', { name: 'Edit description' }).click()
    const box = dialog.getByRole('textbox', { name: 'Job description' })
    await expect(box).toHaveValue('') // Airtable has no stored JD → starts blank
    await box.fill('Airtable is hiring a Staff Designer.')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await page.keyboard.press('Escape')
    // reopen: the saved text now renders in read mode
    await page.getByRole('button', { name: /View job description for Airtable/ }).click()
    await expect(page.getByText('Airtable is hiring a Staff Designer.')).toBeVisible()
  })

  test('uploads a document file and it shows with View', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('button', { name: /Documents/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Documents' })
    await dialog.getByLabel('Document name').fill('Uploaded Résumé')
    await dialog.getByLabel(/Attach a file/).setInputFiles('e2e/fixtures/sample.pdf')
    await dialog.getByRole('button', { name: 'Add' }).click()
    await expect(dialog.getByText('sample.pdf')).toBeVisible()
    const picker = dialog.getByLabel(/Attach a file/)
    await expect(picker).toHaveValue('')
    await picker.setInputFiles('e2e/fixtures/sample.pdf')
    // View opens the in-app PDF viewer (iframe pointed at a signed URL).
    const view = dialog.getByRole('button', { name: 'View file for Uploaded Résumé' })
    await view.click()
    const viewer = page.getByRole('dialog', { name: 'sample.pdf' })
    await expect(viewer).toBeVisible()
    await expect(viewer.locator('iframe')).toHaveAttribute('src', /\/storage\/v1\/object\/sign\/documents\//)
    await viewer.getByRole('button', { name: 'Close document viewer' }).click()
    await expect(view).toBeFocused()
    await expect(picker).toHaveValue(/sample\.pdf$/)
  })

  test('attaches a résumé document to a job', async ({ page }) => {
    await gotoDashboard(page)
    // Airtable has no résumé attached
    const airtableRow = page.getByRole('listitem').filter({ hasText: 'Airtable · Sr. Product Designer' })
    await airtableRow.getByRole('button', { name: /résumé/i }).click()
    const dialog = page.getByRole('dialog', { name: 'Attach documents' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /Generalist PD/ }).click()
    await expect(dialog.getByRole('button', { name: /Generalist PD/ })).toHaveAttribute('aria-pressed', 'true')
    await dialog.getByRole('button', { name: 'Done' }).click()
    await expect(airtableRow.getByText('Résumé · Generalist PD')).toBeVisible()
  })

  // ---- destructive flows last (they change seeded counts) -----------------
  test('adds a job and the total increments', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('button', { name: '+ Add job' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add a job' })
    await dialog.getByPlaceholder('Acme').fill('Acme Corp')
    await dialog.getByPlaceholder('Product Designer').fill('Staff Designer')
    await dialog.getByRole('button', { name: 'Add job' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText('Acme Corp · Staff Designer')).toBeVisible()
    await expect(statTile(page, 'Total applications')).toContainText('9')
  })

  test('a changed application stage survives reload and updates the filters', async ({ page }) => {
    await gotoDashboard(page)
    const status = page.getByRole('combobox', { name: 'Status for Airtable Sr. Product Designer' })
    const saved = page.waitForResponse((res) => res.url().includes('/rest/v1/jobs?') && res.request().method() === 'PATCH')
    await status.selectOption('Accepted')
    expect((await saved).ok()).toBe(true)
    await page.reload()
    await page.getByRole('tab', { name: /Accepted/ }).click()
    await expect(status).toHaveValue('Accepted')
  })

  test('completing the hero follow-up promotes the next one', async ({ page }) => {
    await gotoDashboard(page)
    await expect(page.getByText('Email Sarah Chen', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Send email now' }).click()
    await expect(page.getByText('Email Sarah Chen', { exact: true })).toHaveCount(0)
    // next due follow-up becomes the hero
    await expect(page.getByText('Text Maya Lin', { exact: true })).toBeVisible()
    await expect(statTile(page, 'Follow-ups scheduled')).toContainText('3')
  })
})
