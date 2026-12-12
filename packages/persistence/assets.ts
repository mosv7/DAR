import { type Project } from '@dar/domain'
import { library, assetIds } from './index'
export async function hydrate(p: Project, data?: Map<string, Uint8Array>) {
  const ids = assetIds(p)
  if (!ids.length) return p
  const { registerModel } = await import('@dar/furniture/import')
  for (const id of ids) {
    const bytes = data ? data.get(id) : await library.models.get(id)
    if (!bytes) throw Error('Missing model ' + id)
    if (id.startsWith('texture-')) {
      const { registerTexture } = await import('@dar/materials/custom')
      await registerTexture(bytes, id)
    } else await registerModel(bytes, id)
  }
  if (data) await library.models.bulkPut([...data.values()], [...data.keys()])
  return p
}
