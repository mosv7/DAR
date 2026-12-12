import * as T from 'three'
const maps = new Map<string, T.Texture>()
export function texture(id: string) {
  return maps.get(id)
}
export async function registerTexture(bytes: Uint8Array, expected?: string) {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  const id =
    'texture-' + Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  if (expected && expected !== id) throw Error('Texture checksum mismatch')
  if (!maps.has(id)) {
    const { decode } = await import('@dar/persistence/files')
    const bitmap = await decode(bytes)
    const canvas = document.createElement('canvas')
    const factor = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * factor))
    canvas.height = Math.max(1, Math.round(bitmap.height * factor))
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const t = new T.CanvasTexture(canvas)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    maps.set(id, t)
  }
  return id
}
