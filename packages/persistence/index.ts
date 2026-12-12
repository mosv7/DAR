import { hydrate } from './assets'
import Dexie, { type Table } from 'dexie'
import { strFromU8, strToU8, zipSync } from 'fflate'
import { schema, type Project } from '@dar/domain'
import { floorOptions } from '@dar/materials/finishes'
import { catalog } from '@dar/furniture'
import { validate } from '@dar/geometry'
const localId = /^local-[a-f0-9]{64}$/
export function assetIds(p: Project) {
  const ids = [...new Set(p.items.map((i) => i.model).filter((id) => localId.test(id)))]
  if (ids.length > 12) throw Error('At most 12 distinct local models per project')
  return ids
}
export function restore(input: unknown) {
  const v = input as { version?: number }
  const parsed = schema.safeParse(v?.version === 0 ? { ...v, version: 1 } : v)
  if (!parsed.success) throw Error('Unsupported or damaged project. Original data kept.')
  const p = validate(parsed.data)
  assetIds(p)
  for (const i of p.items)
    if (!localId.test(i.model) && !catalog.some((d) => d.id === i.model))
      throw Error('Unknown furniture asset')
  if (p.rooms.some((r) => !floorOptions.includes(r.floor))) throw Error('Unknown floor finish')
  return p
}
export interface StoragePort {
  save: (p: Project) => Promise<void>
  load: (id: string) => Promise<Project>
  recent: () => Promise<{ id: string; name: string }[]>
}
class Library extends Dexie implements StoragePort {
  snapshots!: Table<{ id: string; owner: string; name: string; project: Project }, string>
  models!: Table<Uint8Array, string>
  images!: Table<Uint8Array, string>
  designs!: Table<{ id: string; name: string; time: number; project: Project }, string>
  constructor() {
    super('DARStudio')
    this.version(1).stores({ designs: 'id,time' })
    this.version(2).stores({ images: '' })
    this.version(3).stores({ models: '' })
    this.version(4).stores({ snapshots: 'id,owner' })
  }
  async save(p: Project) {
    await this.designs.put({ id: p.id, name: p.name, time: Date.now(), project: p })
  }
  async load(id: string) {
    return hydrate(restore((await this.designs.get(id))?.project))
  }
  async recent() {
    return (await this.designs.orderBy('time').reverse().toArray()).map(({ id, name }) => ({ id, name }))
  }
}
export const library = new Library()
export function pack(p: Project, image?: Uint8Array, models = new Map<string, Uint8Array>()) {
  if (!!p.reference !== !!image) throw Error('Missing reference image')
  const extra: Record<string, Uint8Array> = {}
  if (image) extra['reference.bin'] = image
  for (const id of assetIds(p)) {
    const bytes = models.get(id)
    if (!bytes) throw Error('Missing local asset')
    extra[id + '.bin'] = bytes
  }
  const manifest = [...new Set(p.items.map((i) => i.model))]
  return zipSync(
    {
      'project.json': strToU8(JSON.stringify(p)),
      'assets.json': strToU8(JSON.stringify(manifest)),
      ...extra,
    },
    { level: 0 },
  )
}
// Only allow stored entries with known names. Never inflate untrusted input.
export function unpack(
  bytes: Uint8Array,
  receive?: (ref: Uint8Array) => void,
  models?: Map<string, Uint8Array>,
) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const bad = () => {
    throw Error('Invalid or unsupported DAR archive')
  }
  if (bytes.length > 16_000_000 || bytes.length < 100) bad()
  const values: unknown[] = []
  let pos = 0
  let image: Uint8Array | undefined
  const files = ['project.json', 'assets.json']
  for (const file of files) {
    if (
      view.getUint32(pos, true) !== 0x04034b50 ||
      view.getUint16(pos + 8, true) !== 0 ||
      view.getUint16(pos + 6, true) !== 0
    )
      bad()
    const len = view.getUint32(pos + 18, true),
      n = view.getUint16(pos + 26, true)
    if (
      len !== view.getUint32(pos + 22, true) ||
      view.getUint16(pos + 28, true) ||
      strFromU8(bytes.subarray(pos + 30, pos + 30 + n)) !== file
    )
      bad()
    pos += 30 + n
    if (pos + len > bytes.length) bad()
    if (len > 8_000_000) bad()
    if (file === 'reference.bin') image = bytes.slice(pos, pos + len)
    else if (file.startsWith('local-')) {
      if (!models) throw Error('Model storage required')
      models.set(file.slice(0, -4), bytes.slice(pos, pos + len))
    } else {
      values.push(JSON.parse(strFromU8(bytes.subarray(pos, pos + len))))
      if (file === 'project.json') {
        const p = restore(values[0])
        if (p.reference) files.push('reference.bin')
        files.push(...assetIds(p).map((id) => id + '.bin'))
      }
    }
    pos += len
  }
  const p = restore(values[0])
  const canonical = pack(values[0] as Project, image, models)
  // Compare content, CRCs and directory, ignoring ZIP timestamps only.
  if (canonical.length !== bytes.length) bad()
  let local = 0,
    central = pos
  for (let i = 0; i < files.length; i++) {
    canonical.set(bytes.subarray(local + 10, local + 14), local + 10)
    canonical.set(bytes.subarray(central + 12, central + 16), central + 12)
    local += 30 + view.getUint16(local + 26, true) + view.getUint32(local + 18, true)
    central += 46 + view.getUint16(central + 28, true)
  }
  if (!canonical.every((v, i) => v === bytes[i])) bad()
  if (image) {
    if (!receive) throw Error('Image storage required')
    receive(image)
  }
  return p
}
