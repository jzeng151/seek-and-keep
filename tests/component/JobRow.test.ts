import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import JobRow from '../../src/lib/components/JobRow.svelte'
import { decorateJob } from '../../src/lib/logic/jobs'
import { computeTheme } from '../../src/lib/logic/theme'
import { figma, airtable, documents } from '../fixtures'

const deps = { documents, theme: computeTheme('#1F53DE', false), config: { density: 'comfortable' as const, showSalary: true } }

function renderRow(job = figma, overrides = {}) {
  const handlers = { onViewJD: vi.fn(), onTailor: vi.fn(), onAttach: vi.fn(), onToggleEmail: vi.fn(), onToggleText: vi.fn(), onStatus: vi.fn() }
  render(JobRow, { props: { job: decorateJob(job, deps), ...handlers, ...overrides } })
  return handlers
}

describe('JobRow', () => {
  it('changes an application stage directly from its row', async () => {
    const handlers = renderRow()
    const status = screen.getByRole('combobox', { name: /Status for Figma/ })
    expect(status).toHaveValue('Offer')
    await fireEvent.change(status, { target: { value: 'Accepted' } })
    expect(handlers.onStatus).toHaveBeenCalledWith('Accepted')
  })

  it('renders company · role, meta, status and the attached résumé', () => {
    renderRow()
    expect(screen.getByText('Figma · Sr. Product Designer')).toBeInTheDocument()
    expect(screen.getByText('Offer')).toBeInTheDocument()
    expect(screen.getByText('Résumé · Design Systems Focus')).toBeInTheDocument()
    expect(screen.getByText(/\$170–200k/)).toBeInTheDocument()
  })

  it('shows contact avatars and mail link for a job with contacts', () => {
    renderRow()
    expect(screen.getByText('SC')).toBeInTheDocument() // Sarah Chen avatar
    expect(screen.getByLabelText('Email Sarah Chen')).toHaveAttribute('href', 'mailto:sarah@figma.com')
  })

  it('shows the empty state for a job with no contacts', () => {
    renderRow(airtable)
    expect(screen.getByRole('button', { name: /Attach résumé for Airtable/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Attach cover for Airtable/ })).toBeInTheDocument()
    expect(screen.getByText('No contacts yet')).toBeInTheDocument()
    expect(screen.getByText('Attach résumé')).toBeInTheDocument()
    expect(screen.getByText('No follow-up scheduled')).toBeInTheDocument()
  })

  it('fires callbacks for View JD and the reminder toggles', async () => {
    const h = renderRow()
    await fireEvent.click(screen.getByRole('button', { name: /View job description for Figma/ }))
    expect(h.onViewJD).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByLabelText(/email reminders for Figma/))
    expect(h.onToggleEmail).toHaveBeenCalledOnce()
    await fireEvent.click(screen.getByLabelText(/text reminders for Figma/))
    expect(h.onToggleText).toHaveBeenCalledOnce()
  })

  it('reflects reminder pressed state via aria-pressed', () => {
    renderRow() // figma: email on, text off
    expect(screen.getByLabelText(/email reminders for Figma/)).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText(/text reminders for Figma/)).toHaveAttribute('aria-pressed', 'false')
  })
})
