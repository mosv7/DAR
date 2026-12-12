import { invoke, isTauri } from '@tauri-apps/api/core'
import type { Project } from '@dar/domain'
import { hydrate } from './assets'
import { restore, type StoragePort } from './validation'
export const desktop = typeof window !== 'undefined' && isTauri()
type Snapshot = { owner: string; name: string; id: string; project: Project }
function run<T>(op: string, kind: string, id: string, arg: unknown = null) {
  return invoke<T>('storage', { op, kind, id, arg })
}
export function encode(bytes: Uint8Array) {
  const parts = []
  for (let i = 0; i < bytes.length; i += 24576)
    parts.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))))
  return parts.join('')
}
function binaries(kind: string) {
  async function put(bytes: Uint8Array, id: string) {
    await run('write', kind, id, { data: encode(bytes) })
    return id
  }
  return {
    put,
    add: put,
    async bulkPut(values: Uint8Array[], ids: string[]) {
      for (const [i, id] of ids.entries()) await put(values[i], id)
    },
    async get(id: string) {
      const row = await run<{ data: string } | null>('read', kind, id)
      return row ? Uint8Array.from(atob(row.data), (v) => v.charCodeAt(0)) : undefined
    },
  }
}
export class NativeLibrary implements StoragePort {
  private revisions = new Map<string, number>()
  images = binaries('images')
  models = binaries('models')
  snapshots = {
    async add(value: Snapshot) {
      await run('write', 'snapshots', value.id, { owner: value.owner, name: value.name, data: value })
    },
    async get(id: string) {
      return (await run<{ data: Snapshot } | null>('read', 'snapshots', id))?.data
    },
  }
  listSnapshots(owner: string) {
    return run<{ id: string; name: string }[]>('list', 'snapshots', owner)
  }
  async save(p: Project) {
    const rev = await run<number>('write', 'designs', p.id, {
      revision: this.revisions.get(p.id),
      name: p.name,
      data: p,
    })
    this.revisions.set(p.id, rev)
  }
  async load(id: string) {
    const row = await run<{ data: unknown; revision: number }>('read', 'designs', id)
    const p = await hydrate(restore(row.data), this.models)
    this.revisions.set(id, row.revision)
    return p
  }
  async inspect(id: string) {
    return (await run<{ data: unknown } | null>('read', 'designs', id))?.data
  }
  async previous(id: string) {
    const row = await run<{ data: unknown } | null>('backup', 'designs', id)
    return row ? hydrate(restore(row.data), this.models) : undefined
  }
  recent() {
    return run<{ id: string; name: string }[]>('list', 'designs', '')
  }
}
