import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'

function errText(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}

/**
 * Session state for the app. `ready` flips true once the initial session lookup
 * resolves (so the UI can avoid flashing the login page for an already-signed-in
 * user). `session`/`user` update live via onAuthStateChange (covers OAuth
 * redirect completion, token refresh, and sign-out).
 */
export class AuthStore {
  session = $state<Session | null>(null)
  ready = $state(false)
  error = $state<string | null>(null)

  user = $derived(this.session?.user ?? null)

  async init() {
    const { data } = await supabase.auth.getSession()
    this.session = data.session
    this.ready = true
    // Surface an OAuth redirect error (e.g. the user cancelled Google sign-in).
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1))
    const desc = params.get('error_description')
    if (desc && !this.session) this.error = desc
    supabase.auth.onAuthStateChange((_event, session) => {
      this.session = session
    })
  }

  async signInWithGoogle() {
    this.error = null
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      // Match the allow-listed root exactly. The PKCE verifier cannot follow a
      // fallback from a preview deployment to the production origin.
      options: { redirectTo: `${window.location.origin}/` },
    })
    if (error) this.error = errText(error)
  }

  async signInWithPassword(email: string, password: string) {
    this.error = null
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) this.error = errText(error)
  }

  async signUpWithPassword(email: string, password: string) {
    this.error = null
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) this.error = errText(error)
  }

  async signOut() {
    await supabase.auth.signOut()
  }
}

export const auth = new AuthStore()
