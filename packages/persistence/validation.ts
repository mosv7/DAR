import { schema, type Project } from '@dar/domain'
import { floorOptions } from '@dar/materials/finishes'
import { catalog } from '@dar/furniture'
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
