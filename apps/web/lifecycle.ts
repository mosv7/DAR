import { desktop } from '@dar/persistence/native'
import { get, flushSaves, report } from '@dar/editor-core'
import { tr } from '@dar/i18n'
export async function installCloseGuard() {
  if (!desktop) {
    const guard = (event: BeforeUnloadEvent) => {
      if (['Saving…', 'Save failed'].includes(get().status)) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  let closing = false
  return getCurrentWindow().onCloseRequested(async (event) => {
    if (closing) {
      event.preventDefault()
      return
    }
    closing = true
    try {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      await flushSaves()
      if (
        get().status === 'Save failed' &&
        !window.confirm(tr('Saving failed. Close and discard unsaved changes?'))
      ) {
        event.preventDefault()
        closing = false
      }
    } catch (error) {
      event.preventDefault()
      closing = false
      report(error)
    }
  })
}
