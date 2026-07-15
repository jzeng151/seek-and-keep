import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/svelte'

// Unmount Svelte components rendered by testing-library after each test.
afterEach(() => cleanup())
