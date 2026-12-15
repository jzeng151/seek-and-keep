import { afterEach, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/svelte'
import LandingPage from '../../src/lib/components/LandingPage.svelte'

afterEach(() => window.history.replaceState(null, '', '/'))

it('opens the existing registration dialog from a sign-up link and consumes only that fragment', async () => {
  window.history.replaceState(null, '', '/?from=tour#signup')
  render(LandingPage)
  const dialog = await screen.findByRole('dialog', { name: 'Create your account' })
  expect(window.location.search).toBe('?from=tour')
  expect(window.location.hash).toBe('')
  await fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(dialog).not.toBeInTheDocument()
})

it('lets visitors explore the five scenes before they choose to register', async () => {
  render(LandingPage)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Keep track of where you apply.')
  const steps = screen.getByRole('navigation', { name: 'Tracker features' })
  expect(steps.querySelectorAll('button')).toHaveLength(5)
  await fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Job postings expire.')
  await fireEvent.click(screen.getByRole('button', { name: 'Progress' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Where did I leave off?')
  const signup = screen.getAllByRole('button', { name: 'Sign up' })
  expect(signup).toHaveLength(2)
  for (const button of signup) {
    await fireEvent.click(button)
    expect(screen.getByRole('dialog', { name: 'Create your account' })).toBeVisible()
    await fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.getByRole('button', { name: 'Progress' })).toHaveAttribute('aria-current', 'step')
  }
})
