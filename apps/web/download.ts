import { desktop, encode } from '@dar/persistence/native'
import { invoke } from '@tauri-apps/api/core'
import { report } from '@dar/editor-core'
export function download(data: Blob, name: string) {
  if (desktop) {
    void data
      .arrayBuffer()
      .then((bytes) => invoke('export_file', { name, data: encode(new Uint8Array(bytes)) }))
      .catch(report)
    return
  }
  const url = URL.createObjectURL(data),
    link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
