import { createClient } from '@supabase/supabase-js'
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

// Local stack (matches .env.test). Kept literal here because Playwright's global
// setup runs outside Vite, so it can't read src/lib/supabase.ts (import.meta.env).
const URL = 'http://127.0.0.1:55321'
const KEY = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
const STORAGE_KEY = 'sb-seek-and-keep-auth'
const ORIGIN = 'http://localhost:5180'
export const STATE_PATH = 'e2e/.auth/state.json'

/**
 * Reset+seed the local DB, sign in as the seeded demo user, and write a
 * Playwright storageState so every e2e test starts already authenticated.
 * We capture the EXACT value supabase-js persists (via a custom storage) so the
 * app restores the session on boot with no format guessing.
 */
export default async function globalSetup() {
  // `db reset` can transiently fail if the stack is mid-restart from a prior run;
  // retry a few times and surface stderr on the final failure.
  let resetErr = ''
  let reset = false
  for (let i = 0; i < 3; i++) {
    try {
      execSync('npx supabase db reset', { stdio: 'pipe' })
      reset = true
      break
    } catch (e: any) {
      resetErr = (e?.stderr?.toString() || e?.stdout?.toString() || e?.message || '').trim()
      execSync('sleep 4')
    }
  }
  if (!reset) throw new Error(`e2e global-setup db reset failed: ${resetErr}`)
  // `db reset` restarts the auth/rest/storage containers, but Kong (the API
  // gateway) keeps stale routing to them and returns 502 until it's bounced.
  try {
    execSync('docker restart supabase_kong_seek-and-keep', { stdio: 'ignore' })
  } catch {
    // Non-fatal: the sign-in retry loop below still gives it time to recover.
  }

  const captured: Record<string, string> = {}
  const supabase = createClient(URL, KEY, {
    auth: {
      storageKey: STORAGE_KEY,
      persistSession: true,
      storage: {
        getItem: (k) => captured[k] ?? null,
        setItem: (k, v) => { captured[k] = v },
        removeItem: (k) => { delete captured[k] },
      },
    },
  })
  // `db reset` restarts the auth container; retry until GoTrue is serving.
  let lastErr = 'unknown'
  let ok = false
  for (let i = 0; i < 20; i++) {
    const { error } = await supabase.auth.signInWithPassword({
      email: 'demo@local.test',
      password: 'password123',
    })
    if (!error) { ok = true; break }
    lastErr = error.message || `status ${error.status}`
    await new Promise((r) => setTimeout(r, 1000))
  }
  if (!ok) throw new Error(`e2e global-setup sign-in failed after retries: ${lastErr}`)

  // After reset, GoTrue can issue a session before PostgREST accepts it.
  // Wait for the authenticated data path rather than racing the first page load.
  for (let attempt = 0; ; attempt++) {
    const { error } = await supabase.from('jobs').select('id').limit(1)
    if (!error) break
    if (attempt >= 9) throw new Error(`Dashboard not ready: ${error.message}`)
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  mkdirSync('e2e/.auth', { recursive: true })
  writeFileSync(
    STATE_PATH,
    JSON.stringify({
      cookies: [],
      origins: [{ origin: ORIGIN, localStorage: [{ name: STORAGE_KEY, value: captured[STORAGE_KEY] }] }],
    }),
  )
}
