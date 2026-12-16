import { beforeEach, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, within } from '@testing-library/svelte'
import { ExperienceStore } from '../../src/lib/stores/experience.svelte'
import TailorModal from '../../src/lib/components/experience/TailorModal.svelte'
import * as api from '../../src/lib/data/experience'
import { figma } from '../fixtures'

vi.mock('../../src/lib/data/experience', () => ({
  listExperiences: vi.fn(), listSelections: vi.fn(), saveExperiences: vi.fn(),
}))

const role = {
  id: 'role', title: 'Coordinator', details: 'Old employer', revision: 1,
  bullets: [{ id: '1', text: 'Opened store', tags: '' }, { id: '2', text: 'Trained staff', tags: '' }],
}
const volunteer = {
  id: 'volunteer', title: 'Volunteer', details: '', revision: 1,
  bullets: [{ id: '3', text: 'Packed meals', tags: '' }],
}
const version = { revision: 1, createdAt: '2026-01-01', submitted: true, sections: [volunteer] }

beforeEach(() => {
  vi.mocked(api.listExperiences).mockResolvedValue([role, volunteer])
  vi.mocked(api.listSelections).mockResolvedValue([])
})

function open() {
  render(TailorModal, { props: { store: new ExperienceStore('test'), job: figma, onClose: vi.fn() } })
}

it('keeps a saved selection accessible when the library fails to load', async () => {
  vi.mocked(api.listExperiences).mockRejectedValueOnce(new Error('offline'))
  vi.mocked(api.listSelections).mockResolvedValue([version])
  open()
  expect(await screen.findByRole('alert')).toBeVisible()
  const history = screen.getByRole('combobox', { name: 'Selection history' })
  await fireEvent.change(history, { target: { value: '1' } })
  expect(screen.getByText(/Packed meals/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Copy all' })).toBeEnabled()
})

it('allows copying another experience while one selected bullet is blank', async () => {
  open()
  await fireEvent.click(await screen.findByRole('checkbox', { name: 'Opened store' }))
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Packed meals' }))
  const selected = within(screen.getByRole('region', { name: 'Selected experience' }))
  await fireEvent.input(selected.getAllByRole('textbox')[0], { target: { value: '' } })
  expect(selected.getAllByRole('button', { name: 'Copy experience' })[1]).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Copy all' })).toBeDisabled()
})

it('uses corrected organization details when adding a new bullet without rewriting a previous snapshot', async () => {
  vi.mocked(api.listSelections).mockResolvedValue([{ ...version, sections: [{ ...role, bullets: [role.bullets[0]] }] }])
  vi.mocked(api.saveExperiences).mockResolvedValue([{ ...role, details: 'New employer', revision: 2 }])
  open()
  await fireEvent.click(await screen.findByRole('button', { name: 'Manage library' }))
  const manager = within(screen.getByRole('dialog', { name: 'Experience library' }))
  await fireEvent.click((await manager.findAllByRole('button', { name: 'Edit' }))[0])
  await fireEvent.input(manager.getByLabelText(/Organization and dates/), { target: { value: 'New employer' } })
  await fireEvent.click(manager.getByRole('button', { name: 'Save experience' }))
  await manager.findByText('New employer')
  await fireEvent.click(manager.getByRole('button', { name: 'Close' }))
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Trained staff' }))
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Opened store' }))
  const selected = within(screen.getByRole('region', { name: 'Selected experience' }))
  expect(selected.getByText('New employer')).toBeVisible()
  await fireEvent.change(screen.getByLabelText('Selection history'), { target: { value: '1' } })
  expect(screen.getByText('Old employer')).toBeVisible()
})
