import { invoke } from '@tauri-apps/api/core'
import { desktop } from '@dar/persistence/native'
import { library } from '@dar/persistence'
import { get, save, edit } from '@dar/editor-core'
import { sceneAPI } from '@dar/renderer-3d/bridge'
// The native host isolates storage and WebView data before enabling this path.
export async function nativeCheck() {
  if (!desktop || !(await invoke<boolean>('self_check'))) return
  const finish = (code: number) => invoke('finish_check', { code })
  try {
    await save()
    if (get().status !== 'Saved') return finish(11)
    const before = get().p
    edit((p) => {
      p.name = 'دار QA'
      p.items[0].w = 2430
    })
    await save()
    const p = await library.load(before.id)
    if (p.name !== 'دار QA' || p.items[0].w !== 2430) return finish(12)
    if ((await library.previous(p.id))?.name !== before.name) return finish(13)
    for (let j = 0; j < 100 && !document.querySelector('.measure'); j++)
      await new Promise((r) => setTimeout(r, 200))
    if (!document.querySelector('.measure') || !document.querySelector('canvas')?.getContext('webgl2'))
      return finish(14)
    const scene = await sceneAPI.export?.()
    return finish(scene && scene.size > 1024 ? 0 : 15)
  } catch {
    return finish(21)
  }
}
