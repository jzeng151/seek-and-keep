<script lang="ts">
  import X from '@lucide/svelte/icons/x'
  import Modal from './Modal.svelte'

  interface Props {
    initialMode?: 'signin' | 'signup'
    error: string | null
    configured?: boolean
    onClose?: () => void
    onSwitch?: () => void
    onGoogle: () => void
    onSignIn: (email: string, password: string) => void
    onSignUp: (email: string, password: string) => void
  }
  let { initialMode = 'signin', error, configured = true, onClose = () => {}, onSwitch, onGoogle, onSignIn, onSignUp }: Props = $props()
  let alternate = $state(false)
  const signup = $derived((initialMode === 'signup') !== alternate)
  const title = $derived(signup ? 'Create your account' : 'Welcome back')
  let email = $state('')
  let password = $state('')
  let pending = $state(false)
  let registeredEmail = $state('')

  function dismiss() {
    if (!pending) onClose()
  }

  async function google() {
    if (pending) return
    pending = true
    try {
      await onGoogle()
    } finally {
      pending = false
    }
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    const address = email.trim()
    if (!address || !password || pending) return
    pending = true
    try {
      if (signup) {
        await onSignUp(address, password)
        if (!error) registeredEmail = address
      } else await onSignIn(address, password)
    } finally {
      pending = false
    }
  }
</script>

<Modal label={title} width={438} onClose={dismiss}>
  <div class="auth">
    <button class="icon-btn" disabled={pending} onclick={dismiss} aria-label="Close"><X size={21} /></button>
    <img src="/favicon.svg" width="44" height="44" alt="Seek and Keep" />
    <h2>{title}</h2>
    {#if !configured}
      <p role="alert">Accounts are unavailable. This site needs a Supabase connection before you can sign in.</p>
    {:else}
      {#if registeredEmail && !error}
        <p role="status">Check your inbox at {registeredEmail} for a confirmation link.</p>
      {:else}
        <button class="btn" disabled={pending} onclick={google}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
            <path fill="#4285f4" d="M23.5 12.3c0-.8-.07-1.6-.2-2.3H12v4.5h6.45a5.5 5.5 0 0 1-2.38 3.6v3h3.86c2.28-2.11 3.57-5.2 3.57-8.8" />
            <path fill="#34a853" d="M12 24c3.23 0 5.94-1.06 7.93-2.9l-3.86-3a7.3 7.3 0 0 1-10.83-3.8h-4v3.1A12 12 0 0 0 12 24" />
            <path fill="#fbbc05" d="M5.24 14.3a7.3 7.3 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z" />
            <path fill="#ea4335" d="M12 4.75c1.77 0 3.36.61 4.6 1.81l3.43-3.44A11.56 11.56 0 0 0 12 0 12 12 0 0 0 1.24 6.6l4 3.1A7.2 7.2 0 0 1 12 4.75" />
          </svg>
          Continue with Google
        </button>
        <div class="divider">or</div>
        <form onsubmit={submit}>
          <label class="field">Email
            <input bind:value={email} readonly={pending} type="email" autocomplete="email" placeholder="you@example.com" required />
          </label>
          <label class="field">Password
            <input bind:value={password} readonly={pending} type="password" autocomplete={signup ? 'new-password' : 'current-password'} required />
          </label>
          {#if error}<p class="alert" role="alert">{error}</p>{/if}
          <button class="btn primary" disabled={pending} type="submit">
            {pending ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>
      {/if}
      <p class="switch">{signup ? 'Already have an account?' : 'New to Seek and Keep?'}
        <button disabled={pending} onclick={() => { alternate = !alternate; registeredEmail = ''; password = ''; onSwitch?.() }}>
          {signup ? 'Sign in' : 'Create one'}
        </button>
      </p>
    {/if}
  </div>
</Modal>

<style>
  .auth { background: linear-gradient(var(--surface-2), var(--surface) 35%); padding: 34px clamp(22px, 5vw, 38px) 22px; text-align: center; }
  .icon-btn { position: absolute; top: 10px; right: 10px; }
  h2 { font: 500 2rem/1.15 var(--serif); letter-spacing: -.013em; margin: 15px 0 24px; }
  .btn { width: 100%; min-height: 48px; font-size: 15px; }
  .divider { display: flex; gap: 14px; align-items: center; font-size: 13px; color: var(--faint); margin-block: 16px; }
  .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
  form { text-align: left; display: grid; gap: 16px; }
  .switch { color: var(--muted); font-size: 14px; margin-top: 12px; }
  .switch button { min-height: 44px; color: var(--link); font-weight: 700; }
</style>
