import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/svelte'

// jsdom exposes <dialog> but doesn't implement the browser's top layer.
HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
HTMLDialogElement.prototype.close ??= function () { this.open = false }

// Unmount Svelte components rendered by testing-library after each test.
afterEach(() => cleanup())
