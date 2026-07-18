import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill from the Supabase dashboard (or `npx supabase status` for local).',
  )
}

// In test mode (Vitest, and the Playwright dev server started with `--mode test`) refuse to run
// against anything but the local stack. Without this, a missing `.env.test` would silently fall
// back to the cloud creds in `.env` and integration/e2e would mutate the cloud database.
if (import.meta.env.MODE === 'test') {
  const host = new URL(url).hostname
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error(
      `Refusing to run tests against non-local Supabase (${host}). Create a .env.test with the local URL + publishable key (see .env.example).`,
    )
  }
}

export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true, // completes the OAuth redirect on return
    flowType: 'pkce',
    storageKey: 'sb-seek-and-keep-auth',
  },
})
