import { expect, test } from 'vitest'
import { registerModel } from '@dar/furniture/import'
import { buildModel } from '@dar/furniture/models'
import { make } from '@dar/furniture'
import { glb, gltf } from './sample'
test('GLB pivot and dimensions, integrity and external references', async () => {
  const bytes = glb()
  const id = await registerModel(bytes)
  const model = make(id, 0, 0)
  expect(model).toMatchObject({ w: 1000, h: 800, d: 600 })
  const mesh = buildModel(id, model.finish)
  mesh.computeBoundingBox()
  expect(mesh.boundingBox!.min.y).toBeCloseTo(0)
  expect(mesh.boundingBox!.max.x).toBeCloseTo(0.5)
  await expect(registerModel(bytes, id + 'x')).rejects.toThrow(/integrity/)
  await expect(registerModel(gltf('relative.bin'))).rejects.toThrow(/embedded/)
})
