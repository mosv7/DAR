import { desktop, NativeLibrary } from './native'
import { hydrate } from './assets'
import Dexie, { type Table } from 'dexie'
import { strFromU8, strToU8, zipSync } from 'fflate'
import { schema, type Project } from '@dar/domain'
import { floorOptions } from '@dar/materials/finishes'
import { catalog } from '@dar/furniture'
import { preview } from './preview'
import { validate } from '@dar/geometry'
const localId = /^local-[a-f0-9]{64}$/
export function assetIds(p: Project) {
  const ids = [
    ...new Set(
      p.items.flatMap((i) => [
        ...(localId.test(i.model) ? [i.model] : []),
        ...(i.texture ? [i.texture] : []),
        ...(i.mapping?.normal ? [i.mapping.normal] : []),
      ]),
    ),
  ]
  if (ids.length > 12) throw Error('At most 12 distinct local assets per project')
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
export class Library extends Dexie implements StoragePort {
  private revisions = new Map<string, number>()
  backups!: Table<{ id: string; project: Project }, string>
  snapshots!: Table<{ id: string; owner: string; name: string; project: Project }, string>
  models!: Table<Uint8Array, string>
  images!: Table<Uint8Array, string>
  designs!: Table<
    { id: string; name: string; time: number; revision?: number; project: Project },
    string
  >
  constructor(name = 'DARStudio') {
    super(name)
    this.version(1).stores({ designs: 'id,time' })
    this.version(2).stores({ images: '' })
    this.version(3).stores({ models: '' })
    this.version(4).stores({ snapshots: 'id,owner' })
    this.version(5).stores({ backups: 'id' })
  }
  async save(p: Project) {
    const rev = await this.transaction('rw', this.designs, this.backups, async () => {
      const old = await this.designs.get(p.id)
      if (old && (old.revision ?? 0) !== this.revisions.get(p.id))
        throw Error('Changed in another tab. Save as a copy.')
      if (old && JSON.stringify(old.project) === JSON.stringify(p)) {
        await this.designs.update(p.id, { time: Date.now() })
        return old.revision ?? 0
      }
      if (old) await this.backups.put({ id: p.id, project: old.project })
      const revision = (old?.revision ?? 0) + 1
      await this.designs.put({ id: p.id, name: p.name, time: Date.now(), project: p, revision })
      return revision
    })
    this.revisions.set(p.id, rev)
  }
  async load(id: string) {
    const row = await this.designs.get(id)
    const p = await hydrate(restore(row?.project))
    this.revisions.set(id, row?.revision ?? 0)
    return p
  }
  async inspect(id: string) {
    return (await this.designs.get(id))?.project
  }
  async previous(id: string) {
    const row = await this.backups.get(id)
    return row ? hydrate(restore(row.project)) : undefined
  }
  async listSnapshots(owner: string) {
    return (await this.snapshots.where('owner').equals(owner).toArray()).map(({ id, name }) => ({
      id,
      name,
    }))
  }
  async recent() {
    return (await this.designs.orderBy('time').reverse().toArray()).map(({ id, name }) => ({ id, name }))
  }
}
export const library = desktop ? new NativeLibrary() : new Library()
export function pack(
  p: Project,
  image?: Uint8Array,
  models = new Map<string, Uint8Array>(),
  includePreview = true,
) {
  if (!!p.reference !== !!image) throw Error('Missing reference image')
  const extra: Record<string, Uint8Array> = {}
  if (image) extra['reference.bin'] = image
  for (const id of assetIds(p)) {
    const bytes = models.get(id)
    if (!bytes) throw Error('Missing local asset')
    extra[id + '.bin'] = bytes
  }
  const manifest = [
    ...new Set(
      p.items.flatMap((i) => [
        i.model,
        ...(i.texture ? [i.texture] : []),
        ...(i.mapping?.normal ? [i.mapping.normal] : []),
      ]),
    ),
  ]
  return zipSync(
    {
      'project.json': strToU8(JSON.stringify(p)),
      'assets.json': strToU8(JSON.stringify(manifest)),
      ...(includePreview ? { 'preview.svg': strToU8(preview(p)) } : {}),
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
    if (file === 'preview.svg') {
      /* Rebuilt from validated data and compared below. */
    } else if (file === 'reference.bin') image = bytes.slice(pos, pos + len)
    else if (file.startsWith('local-') || file.startsWith('texture-')) {
      if (!models) throw Error('Model storage required')
      models.set(file.slice(0, -4), bytes.slice(pos, pos + len))
    } else {
      values.push(JSON.parse(strFromU8(bytes.subarray(pos, pos + len))))
      if (file === 'assets.json') {
        if (
          pos + len + 41 <= bytes.length &&
          strFromU8(bytes.subarray(pos + len + 30, pos + len + 41)) === 'preview.svg'
        )
          files.push('preview.svg')
        const p = restore(values[0])
        if (p.reference) files.push('reference.bin')
        files.push(...assetIds(p).map((id) => id + '.bin'))
      }
    }
    pos += len
  }
  const p = restore(values[0])
  const canonical = pack(values[0] as Project, image, models, files.includes('preview.svg'))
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
