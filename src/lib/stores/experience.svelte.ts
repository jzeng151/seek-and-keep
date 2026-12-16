import * as api from '../data/experience'
import type { Experience, LibraryEntry } from '../logic/experience'

/** One instance per open workspace, shared with its nested library manager.
 * Closing the workspace retires the instance, including all pending reads. */
export class ExperienceStore {
  constructor(private readonly owner: string) {}

  library = $state<LibraryEntry[]>([])
  libraryLoaded = $state(false)
  libraryBusy = $state(false)
  libraryError = $state('')
  versions = $state<api.SelectionVersion[]>([])
  draft = $state<Experience[]>([])
  historyLoaded = $state(false)
  saving = $state(false)
  selectionError = $state('')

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

  async loadHistory(jobId: string) {
    this.selectionError = ''
    try {
      this.versions = await api.listSelections(this.owner, jobId)
      this.draft = $state.snapshot(this.versions[0]?.sections ?? [])
      this.historyLoaded = true
    } catch { this.selectionError = 'Could not load this selection. Please try again.' }
  }

  async saveSelection(jobId: string, submitted: boolean) {
    if (this.saving || !this.historyLoaded) return false
    this.saving = true
    this.selectionError = ''
    try {
      const revision = (this.versions[0]?.revision ?? 0) + 1
      const version = await api.saveSelection(this.owner, jobId, revision, $state.snapshot(this.draft), submitted)
      this.versions.unshift(version)
      return true
    } catch (e) {
      this.selectionError = e instanceof Error ? e.message : 'Could not save. Your selection is still here. Try again.'
      return false
    } finally { this.saving = false }
  }
}
