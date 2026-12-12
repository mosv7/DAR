import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { renderCatalog } from './preview'
import { catalog, imported, previews } from './index'
import { sourceMeshes } from './models'

function preflight(bytes: Uint8Array) {
  if (bytes.length < 24 || bytes.length > 8_000_000)
    throw Error('Choose a self-contained model up to 8 MB')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const binary = view.getUint32(0, true) === 0x46546c67
  if (
    binary &&
    (view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== bytes.length ||
      view.getUint32(16, true) !== 0x4e4f534a)
  )
    throw Error('Invalid GLB header')
  const json = JSON.parse(
    new TextDecoder().decode(binary ? bytes.subarray(20, 20 + view.getUint32(12, true)) : bytes),
  )
  const unsupported = () => {
    throw Error('Use a static, untextured triangle mesh with embedded buffers')
  }
  if (
    json.asset?.version !== '2.0' ||
    !json.nodes?.length ||
    json.nodes.length > 500 ||
    !json.meshes?.length ||
    !json.buffers?.length ||
    json.images?.length ||
    json.extensionsUsed?.length ||
    json.animations?.length ||
    json.skins?.length ||
    json.textures?.length ||
    json.cameras?.length
  )
    unsupported()
  for (const b of json.buffers) {
    if (
      (!binary || b.uri != null) &&
      !(
        typeof b.uri === 'string' &&
        /^data:application\/(octet-stream|gltf-buffer);base64,[a-z0-9+/=]+$/i.test(b.uri)
      )
    )
      unsupported()
    if (b.byteLength > 8_000_000) unsupported()
  }
  for (const a of json.accessors ?? [])
    if (a.sparse || !Number.isInteger(a.count) || a.count > 300000 || a.count < 1) unsupported()
  const used = new Set<number>()
  let vertices = 0
  function visit(index: number, depth: number) {
    if (depth > 48 || used.has(index) || !json.nodes[index]) unsupported()
    used.add(index)
    const n = json.nodes[index]
    if (n.extensions) unsupported()
    if (n.mesh !== undefined) {
      for (const prim of json.meshes[n.mesh].primitives) {
        if (prim.targets || prim.extensions || (prim.mode != null && prim.mode !== 4)) unsupported()
        vertices += json.accessors[prim.indices ?? prim.attributes.POSITION].count
        if (vertices > 300000) throw Error('Model exceeds 100,000 triangles')
      }
    }
    for (const child of n.children ?? []) visit(child, depth + 1)
  }
  for (const scene of json.scenes) for (const id of scene.nodes) visit(id, 0)
  if (vertices < 3 || vertices % 3) unsupported()
}
export async function modelId(bytes: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  return 'local-' + Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}
export async function registerModel(bytes: Uint8Array, expected?: string) {
  const id = await modelId(bytes)
  if (expected && id !== expected) throw Error('Model integrity check failed')
  if (sourceMeshes.has(id)) return id
  preflight(bytes)
  const manager = new T.LoadingManager()
  manager.setURLModifier((url) => {
    if (!url.startsWith('data:application/')) throw Error('External model resources are disabled')
    return url
  })
  const model = await new GLTFLoader(manager).parseAsync(new Uint8Array(bytes).buffer, '')
  model.scene.updateMatrixWorld(true)
  const parts: T.BufferGeometry[] = []
  model.scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const src = obj.geometry as T.BufferGeometry
    const geom = src.index ? src.toNonIndexed() : src.clone()
    const pos = geom.getAttribute('position')
    if (!pos || pos.count % 3 || pos.itemSize !== 3) throw Error('Invalid mesh positions')
    const vertices = new Float32Array(pos.count * 3)
    const colors = new Float32Array(pos.count * 3)
    const tint = obj.material.color as T.Color
    const color = geom.getAttribute('color')
    const v = new T.Vector3()
    for (let n = 0; n < pos.count; n++) {
      v.fromBufferAttribute(pos, n).applyMatrix4(obj.matrixWorld)
      if (!Number.isFinite(v.lengthSq())) throw Error('Non-finite vertex')
      v.toArray(vertices, n * 3)
      const col = tint.clone()
      if (color) col.multiply(new T.Color().fromBufferAttribute(color, n))
      col.toArray(colors, n * 3)
    }
    const result = new T.BufferGeometry()
    result.setAttribute('position', new T.BufferAttribute(vertices, 3))
    result.setAttribute('color', new T.BufferAttribute(colors, 3))
    result.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.count * 2), 2))
    result.computeVertexNormals()
    parts.push(result)
  })
  if (!parts.length) throw Error('Empty model')
  const mesh = mergeGeometries(parts)
  mesh.computeBoundingBox()
  const size = mesh.boundingBox!.getSize(new T.Vector3())
  if (Math.min(...size.toArray()) < 0.000001) throw Error('The model must have a nonzero volume')
  mesh
    .center()
    .scale(1 / size.x, 1 / size.y, 1 / size.z)
    .translate(0, 0.5, 0)
  sourceMeshes.set(id, mesh)
  imported.set(id, size.toArray())
  const dim = (v: number) => Math.max(1, Math.min(100000, Math.round(v * 1000)))
  catalog.push({
    id,
    category: 'Imported',
    name: 'Local model ' + id.slice(6, 12),
    w: dim(size.x),
    d: dim(size.z),
    h: dim(size.y),
    finish: '#ffffff',
  })
  const def = catalog.at(-1)!
  if (typeof document !== 'undefined') previews.set(id, renderCatalog({ model: id, ...def })[id])
  return id
}
