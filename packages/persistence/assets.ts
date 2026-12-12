import { type Project } from '@dar/domain'
import { assetIds } from './validation'
import { slots } from '@dar/furniture'
type Assets = Pick<typeof import('./index').library.models, 'get' | 'bulkPut'>
export async function hydrate(p: Project, models: Assets, data?: Map<string, Uint8Array>) {
  const ids = assetIds(p)
  if (!ids.length && !p.items.some((i) => i.parts?.length)) return p
  const { registerModel } = await import('@dar/furniture/import')
  for (const id of ids) {
    const bytes = data ? data.get(id) : await models.get(id)
    if (!bytes) throw Error('Missing model ' + id)
    if (id.startsWith('texture-')) {
      const { registerTexture } = await import('@dar/materials/custom')
      await registerTexture(bytes, id)
    } else await registerModel(bytes, id)
  }

  for (const i of p.items)
    if (i.parts?.length) {
      const n = slots.get(i.model)?.length ?? 0
      if (
        new Set(i.parts.map((a) => a.slot)).size !== i.parts.length ||
        i.parts.some((a) => a.slot >= n)
      )
        throw Error('Invalid material slot')
    }
  if (data) await models.bulkPut([...data.values()], [...data.keys()])
  return p
}
