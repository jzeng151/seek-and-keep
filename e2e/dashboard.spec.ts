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

  test('keyboard navigation keeps the selected status tab and its count in view', async ({ page }) => {
    await gotoDashboard(page)
    await page.evaluate(() => document.fonts.ready)
    const filters = page.getByRole('tablist', { name: 'Filter applications by status' })
    const all = filters.getByRole('tab', { name: /^All/ })
    const ghosted = filters.getByRole('tab', { name: /Ghosted/ })

    for (const width of [1060, 1010, 320]) {
      await page.setViewportSize({ width, height: 860 })
      await all.focus()
      for (const [key, tab] of [['End', ghosted], ['Home', all], ['ArrowLeft', ghosted], ['ArrowRight', all]] as const) {
        await page.keyboard.press(key)
        await expect(tab).toBeFocused()
        await expect(tab).toHaveAttribute('aria-selected', 'true')
        const frame = (await filters.boundingBox())!
        const box = (await tab.boundingBox())!
        // Scroll offsets round to whole pixels, but text widths can be fractional.
        expect(box.x).toBeGreaterThanOrEqual(frame.x - 1)
        expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 1)
      }
    }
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

  test('the workspace and dialogs share the sunrise and night palettes', async ({ page }) => {
    await page.setViewportSize({ width: 2543, height: 1270 })
    const illustrations: string[] = []
    page.on('request', request => {
      const path = new URL(request.url()).pathname
      if (path.startsWith('/art/tour/')) illustrations.push(path)
    })
    await gotoDashboard(page)
    const heading = page.getByRole('heading', { name: 'Dashboard', level: 1 })
    await expect(heading).toHaveCSS('font-size', '40px')
    await expect(heading).toHaveCSS('color', 'rgb(36, 48, 70)')
    await expect(page.getByRole('banner')).toHaveCSS('background-color', 'rgb(20, 35, 56)')
    await expect(page.getByRole('button', { name: '+ Add job' })).toHaveCSS('background-color', 'rgb(243, 181, 135)')
    const toggle = page.getByRole('button', { name: 'Switch to dark mode' })
    await toggle.click()
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()
    await expect(heading).toHaveCSS('color', 'rgb(237, 230, 217)')
    await page.getByRole('button', { name: '+ Add job' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveCSS('background-color', 'rgb(28, 44, 66)')
    await expect(dialog.getByRole('heading').first()).toHaveCSS('color', 'rgb(237, 230, 217)')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Switch to light mode' }).click()
    await expect(heading).toHaveCSS('color', 'rgb(36, 48, 70)')
    expect(illustrations).toEqual([])
  })

  test('desktop dashboard keeps the toolbar and application summary aligned and inset', async ({ page }) => {
    await gotoDashboard(page)
    await page.evaluate(() => document.fonts.ready)
    const summary = page.getByRole('list', { name: 'Application summary' })
    const account = page.getByRole('button', { name: 'Account menu' })
    for (const width of [1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const frame = (await summary.boundingBox())!
      const available = await page.evaluate(() => document.documentElement.clientWidth)
      expect(frame.x).toBeGreaterThanOrEqual(available * .07)
      expect(frame.width).toBeLessThanOrEqual(1152)
      expect(frame.x * 2 + frame.width).toBeCloseTo(available, 0)
      const avatar = (await account.boundingBox())!
      expect(avatar.x + avatar.width).toBeCloseTo(frame.x + frame.width, 0)
    }
  })

  test('small screens keep account, search and job actions usable with wider text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await gotoDashboard(page)
    await page.addStyleTag({ content: `* { letter-spacing: .12em !important; word-spacing: .16em !important; line-height: 1.5 !important }` })
    const search = page.getByRole('searchbox')
    const account = page.getByRole('button', { name: 'Account menu' })
    expect((await search.boundingBox())!.width).toBeGreaterThan(120)
    await expect(account).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: '+ Add job' })).toBeInViewport({ ratio: 1 })
    await search.fill('Linear')
    await expect(page.getByText('Linear · Design Engineer')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

    await page.setViewportSize({ width: 720, height: 640 })
    await account.click()
    const menu = page.getByText('Signed in as')
    const signOut = page.getByRole('button', { name: 'Sign out' })
    await expect(menu).toBeInViewport({ ratio: 1 })
    await expect(signOut).toBeInViewport({ ratio: 1 })
    await signOut.focus()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(account).toBeFocused()
  })

  test('collapses the stats grid on a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await gotoDashboard(page)
    const cols = await statTile(page, 'Total applications')
      .locator('xpath=..')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns)
    const search = page.getByRole('searchbox')
    expect((await search.boundingBox())!.width).toBeGreaterThan(90)
    await expect(page.getByText('Figma · Sr. Product Designer')).toBeInViewport()
    await page.getByRole('button', { name: /Show follow-ups/ }).click()
    await expect(page.getByRole('button', { name: 'Add follow-up' })).toBeVisible()
    await search.fill('Linear')
    await expect(page.getByText('Linear · Design Engineer')).toBeVisible()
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

  test('a failed stage change keeps an open conversation note draft', async ({ page }) => {
    await gotoDashboard(page)
    const stage = page.getByRole('combobox', { name: 'Status for Airtable Sr. Product Designer' })
    const original = await stage.inputValue()
    let rejectChange!: () => void
    const pending = new Promise<void>((resolve) => { rejectChange = resolve })
    await page.route('**/rest/v1/jobs?*', async (route) => {
      if (route.request().method() !== 'PATCH') return route.continue()
      await pending
      await route.abort('failed')
    })

    await stage.selectOption(original === 'Interview' ? 'Offer' : 'Interview')
    await page.getByRole('button', { name: /^(Edit|Add) note$/ }).click()
    const draft = page.getByRole('textbox', { name: 'Conversation note' })
    await draft.fill('Ask about work hours')
    rejectChange()
    // The dashboard is inert behind the dialog until the draft is dismissed.
    await expect(page.locator('main > [role="alert"]')).toBeAttached()
    await expect(draft).toHaveValue('Ask about work hours')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(stage).toHaveValue(original)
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
    await page.getByRole('button', { name: 'Mark done' }).click()
    await expect(page.getByText('Email Sarah Chen', { exact: true })).toHaveCount(0)
    // next due follow-up becomes the hero
    await expect(page.getByText('Text Maya Lin', { exact: true })).toBeVisible()
    await expect(statTile(page, 'Follow-ups scheduled')).toContainText('3')
  })

  test('scheduling and snoozing a follow-up keeps it on the dashboard after reload', async ({ page }) => {
    await gotoDashboard(page)
    await page.getByRole('button', { name: 'Add follow-up' }).click()
    const form = page.getByRole('dialog', { name: 'Add follow-up' })
    await form.getByLabel('Application').selectOption({ label: 'Linear · Design Engineer' })
    await form.getByLabel('Action').fill('Check next steps')
    await form.getByLabel('Contact (optional)').fill('Recruiting team')
    await form.getByLabel('Conversation note (optional)').fill('Discussed availability.\nConfirm dates.')
    await form.getByLabel('Due date and time').fill('2026-07-08T13:00')
    await form.getByRole('button', { name: 'Schedule' }).click()
    await expect(page.getByText('NEXT UP · TODAY · 1:00 PM')).toBeVisible()
    await expect(page.getByText('Discussed availability. Confirm dates.')).toBeVisible()
    const snoozed = page.waitForResponse((r) => r.url().includes('/rest/v1/follow_ups?') && r.request().method() === 'PATCH')
    await page.getByRole('button', { name: 'Snooze 1 day' }).click()
    expect((await snoozed).ok()).toBe(true)
    await page.reload()
    const task = page.getByRole('button', { name: /Check next steps · Recruiting team Linear Tomorrow/ })
    await expect(task).toHaveAccessibleDescription('Tomorrow · 1:00 PM')
    await task.click()
    const later = page.getByRole('group', { name: 'Check next steps · Recruiting team' })
    await later.getByRole('button', { name: 'Edit note' }).click()
    const note = page.getByRole('textbox', { name: 'Conversation note' })
    await expect(note).toHaveValue('Discussed availability.\nConfirm dates.')
    await note.fill('Dates confirmed.')
    await page.getByRole('button', { name: 'Save note' }).click()
    await expect(later.getByText('Dates confirmed.')).toBeVisible()
    await page.reload()
    await task.click()
    await expect(later.getByText('Dates confirmed.')).toBeVisible()
  })
})
