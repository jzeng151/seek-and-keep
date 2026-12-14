import { mount } from 'svelte'
import './app.css'

// The public tour works even in a static preview without an account backend.
const configured = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const target = document.getElementById('app')!
if (configured) {
  import('./App.svelte').then(({ default: App }) => mount(App, { target }))
} else {
  import('./lib/components/LandingPage.svelte').then(({ default: LandingPage }) => mount(LandingPage, { target }))
}
