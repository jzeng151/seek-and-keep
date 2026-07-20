<script lang="ts">
  import { computeTheme, themeVars } from '../logic/theme'
  import { DEFAULT_CONFIG } from '../types'
  import { PRIMARY_BTN, GHOST_BTN } from '../styles'

  interface Props {
    error: string | null
    onGoogle: () => void
    onSignIn: (email: string, password: string) => void
    onSignUp: (email: string, password: string) => void
  }
  let { error, onGoogle, onSignIn, onSignUp }: Props = $props()

  let mode = $state<'signin' | 'signup'>('signin')
  let email = $state('')
  let password = $state('')

  const theme = computeTheme(DEFAULT_CONFIG.accent, false)
  const input =
    'width:100%;height:42px;padding:0 12px;border:1px solid var(--border-2);border-radius:9px;outline:none;background:var(--surface);color:var(--ink);font-size:14px'
  const label = 'display:block;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:5px'

  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (!email.trim() || !password) return
    if (mode === 'signin') onSignIn(email.trim(), password)
    else onSignUp(email.trim(), password)
  }
</script>

<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);padding:24px;{themeVars(theme)}">
  <div style="width:380px;max-width:100%;background:var(--surface);border:1px solid var(--border);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.18);padding:30px 28px">
    <div style="text-align:center;font-weight:700;font-size:22px;letter-spacing:-.6px;color:var(--ink)">
      Seek and <span style="color:var(--brand)">Keep</span>
    </div>
    <div style="text-align:center;font-size:13.5px;color:var(--faint);margin-top:4px;margin-bottom:22px">
      {mode === 'signin' ? 'Sign in to your dashboard' : 'Create your account'}
    </div>

    <button
      onclick={onGoogle}
      style="width:100%;height:42px;border-radius:9px;font-size:13.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:9px;{GHOST_BTN}"
    >
      <span aria-hidden="true" style="font-weight:700;color:#4285F4">G</span> Continue with Google
    </button>

    <div style="display:flex;align-items:center;gap:10px;margin:18px 0;color:var(--faint);font-size:12px">
      <span style="flex:1;height:1px;background:var(--hairline)"></span>or<span style="flex:1;height:1px;background:var(--hairline)"></span>
    </div>

    <form onsubmit={submit} style="display:flex;flex-direction:column;gap:13px">
      <label><span style={label}>Email</span>
        <input bind:value={email} type="email" autocomplete="email" aria-label="Email" placeholder="you@example.com" style={input} />
      </label>
      <label><span style={label}>Password</span>
        <input bind:value={password} type="password" autocomplete={mode === 'signin' ? 'current-password' : 'new-password'} aria-label="Password" placeholder="••••••••" style={input} />
      </label>
      <button type="submit" style="height:42px;border-radius:9px;font-size:14px;font-weight:700;{PRIMARY_BTN}">
        {mode === 'signin' ? 'Sign in' : 'Create account'}
      </button>
    </form>

    {#if error}
      <div role="alert" style="margin-top:14px;font-size:12.5px;color:var(--danger);text-align:center">{error}</div>
    {/if}

    <div style="text-align:center;margin-top:18px;font-size:12.5px;color:var(--faint)">
      {#if mode === 'signin'}
        No account?
        <button onclick={() => (mode = 'signup')} style="color:var(--link);font-weight:600">Create one</button>
      {:else}
        Already have an account?
        <button onclick={() => (mode = 'signin')} style="color:var(--link);font-weight:600">Sign in</button>
      {/if}
    </div>
  </div>
</div>
