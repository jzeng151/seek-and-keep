import * as api from '../data/experience'
import type { LibraryEntry } from '../logic/experience'

/** One instance per open workspace, shared with its nested library manager.
 * Closing the workspace retires the instance, including all pending reads. */
export class ExperienceStore {
  constructor(private readonly owner: string) {}

  library = $state<LibraryEntry[]>([])
  libraryLoaded = $state(false)
  libraryBusy = $state(false)
  libraryError = $state('')

  private async changeLibrary(action: () => Promise<void>) {
    if (this.libraryBusy) return false
    this.libraryBusy = true
    this.libraryError = ''
    try {
      await action()
      return true
    } catch (e) {
      this.libraryError = e instanceof Error ? e.message : 'Could not reach your library. Please try again.'
      return false
    } finally { this.libraryBusy = false }
  }

  loadLibrary() {
    if (this.libraryLoaded) return
    return this.changeLibrary(async () => {
      this.library = await api.listExperiences(this.owner)
      this.libraryLoaded = true
    })
  }

  saveExperiences(entries: LibraryEntry[], attemptedIds?: readonly string[]) {
    return this.changeLibrary(async () => {
      const saved = await api.saveExperiences(this.owner, entries, attemptedIds)
      this.library = entries[0].revision
        ? this.library.map(entry => entry.id === saved[0].id ? saved[0] : entry)
        : [...saved, ...this.library]
    })
  }

  remove(entry: LibraryEntry) {
    return this.changeLibrary(async () => {
      await api.deleteExperience(this.owner, entry)
      this.library = this.library.filter(item => item.id !== entry.id)
    })
  }
}
