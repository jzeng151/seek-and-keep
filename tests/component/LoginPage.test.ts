import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import LoginPage from '../../src/lib/components/LoginPage.svelte'

function setup(props = {}) {
  const handlers = { onGoogle: vi.fn(), onSignIn: vi.fn(), onSignUp: vi.fn() }
  render(LoginPage, { props: { error: null, ...handlers, ...props } })
  return handlers
}

describe('LoginPage', () => {
  it('renders Google and email/password sign-in', () => {
    setup()
    expect(screen.getByRole('button', { name: /Continue with Google/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('calls onGoogle', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
    expect(h.onGoogle).toHaveBeenCalledOnce()
  })

  it('submits email/password sign-in', async () => {
    const h = setup()
    await fireEvent.input(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } })
    await fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(h.onSignIn).toHaveBeenCalledWith('a@b.com', 'password123')
    expect(h.onSignUp).not.toHaveBeenCalled()
  })

  it('toggles to sign-up mode and calls onSignUp', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Create one' }))
    await fireEvent.input(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } })
    await fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(h.onSignUp).toHaveBeenCalledWith('a@b.com', 'password123')
  })

  it('keeps registration tied to the submitted address while the request is pending', async () => {
    let finish!: () => void
    const onClose = vi.fn()
    setup({ initialMode: 'signup', onSignUp: () => new Promise<void>(resolve => { finish = resolve }), onClose })
    await fireEvent.input(screen.getByLabelText('Email'), { target: { value: 'visitor@example.test' } })
    await fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'local-test-only' } })
    await fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Password')).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
    await fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).not.toHaveBeenCalled()
    finish()
    expect(await screen.findByRole('status')).toHaveTextContent('visitor@example.test')
    await fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not submit with empty fields', async () => {
    const h = setup()
    await fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(h.onSignIn).not.toHaveBeenCalled()
  })

  it('shows an error message', () => {
    setup({ error: 'Invalid login credentials' })
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid login credentials')
  })
})
