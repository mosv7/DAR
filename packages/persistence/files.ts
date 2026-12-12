import { uid, type Project } from '@dar/domain'
import { hydrate } from './assets'
import { assetIds, library, pack, unpack } from './index'
export function inspect(bytes: Uint8Array, dimension?: (pixels: number) => void) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  function size(w: number, h: number) {
    if (!w || !h || w * h > 24000000 || Math.max(w, h) > 10000)
      throw Error('Image exceeds the 24 megapixel or 10,000 px limit')
    dimension?.(w * h)
  }
  if (bytes.length > 24 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    size(view.getUint32(16), view.getUint32(20))
    return 'image/png'
  }
  if (bytes.length > 12 && view.getUint16(0) === 0xffd8) {
    let pos = 2
    while (pos + 9 < bytes.length && bytes[pos] === 255) {
      const marker = bytes[pos + 1],
        length = view.getUint16(pos + 2)
      if (length < 2) break
      if ([192, 193, 194].includes(marker)) {
        size(view.getUint16(pos + 7), view.getUint16(pos + 5))
        return 'image/jpeg'
      }
      pos += length + 2
    }
  }
  throw Error('Choose a valid PNG or JPEG')
}
export async function decode(bytes: Uint8Array) {
  const type = inspect(bytes)
  return createImageBitmap(new Blob([new Uint8Array(bytes)], { type }))
}
export async function storeImage(bytes: Uint8Array) {
  if (bytes.length > 8_000_000) throw Error('Image exceeds 8 MB')
  const image = await decode(bytes),
    id = uid(),
    ratio = image.height / image.width
  image.close()
  await library.images.add(bytes, id)
  return { id, ratio }
}
export async function portable(p: Project) {
  const models = new Map<string, Uint8Array>()
  for (const id of assetIds(p)) {
    const model = await library.models.get(id)
    if (!model) throw Error('Missing local model')
    models.set(id, model)
  }
  const bytes = pack(p, p.reference ? await library.images.get(p.reference.id) : undefined, models)
  if (bytes.length > 16000000) throw Error('Project exceeds 16 MB')
  return new Blob([new Uint8Array(bytes)])
}
export async function importPortable(bytes: Uint8Array) {
  let image: Uint8Array | undefined
  const models = new Map<string, Uint8Array>()
  const p = unpack(
    bytes,
    (ref) => {
      image = ref
    },
    models,
  )
  await hydrate(p, library.models, models)
  if (p.reference && image) p.reference.id = (await storeImage(image)).id
  p.id = uid()
  return p
}
