import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { renderCatalog } from './preview'
import { catalog, imported, previews, slots } from './index'
import { inspect } from '@dar/persistence/files'
import { originalMaterials, sourceMeshes } from './models'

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
    throw Error('Use a static triangle mesh with embedded buffers and PNG or JPEG images')
  }
  if (
    json.asset?.version !== '2.0' ||
    !json.nodes?.length ||
    json.nodes.length > 500 ||
    !json.meshes?.length ||
    !json.buffers?.length ||
    json.images?.length > 16 ||
    json.materials?.length > 128 ||
    [...(json.extensionsUsed ?? []), ...(json.extensionsRequired ?? [])].some(
      (ext: string) =>
        !['EXT_meshopt_compression', 'KHR_mesh_quantization', 'KHR_texture_transform'].includes(ext),
    ) ||
    json.animations?.length ||
    json.skins?.length ||
    json.textures?.length > 32 ||
    json.cameras?.length
  )
    unsupported()
  for (const b of json.buffers) {
    const fallback =
      !b.uri &&
      b.extensions?.EXT_meshopt_compression?.fallback === true &&
      json.extensionsRequired?.includes('EXT_meshopt_compression')
    if (
      !fallback &&
      (!binary || b.uri != null) &&
      !(
        typeof b.uri === 'string' &&
        /^data:application\/(octet-stream|gltf-buffer);base64,[a-z0-9+/=]+$/i.test(b.uri)
      )
    )
      unsupported()
    if (!Number.isSafeInteger(b.byteLength) || b.byteLength < 1 || b.byteLength > 32_000_000)
      unsupported()
  }
  let decoded = 0
  for (const view of json.bufferViews ?? []) {
    if (!Number.isSafeInteger(view.byteLength) || view.byteLength < 1) unsupported()
    const ext = view.extensions?.EXT_meshopt_compression
    if (
      ext &&
      (!json.extensionsUsed?.includes('EXT_meshopt_compression') ||
        !json.buffers[ext.buffer] ||
        !Number.isSafeInteger(ext.byteLength) ||
        ext.byteLength <= 0 ||
        !Number.isSafeInteger(ext.byteOffset ?? 0) ||
        (ext.byteOffset ?? 0) < 0 ||
        (ext.byteOffset ?? 0) + ext.byteLength > json.buffers[ext.buffer].byteLength)
    )
      unsupported()
    if (
      ext &&
      (!Number.isSafeInteger(ext.count) ||
        ext.count < 1 ||
        ext.count > 300000 ||
        !Number.isSafeInteger(ext.byteStride) ||
        ext.byteStride < 1 ||
        ext.byteStride > 256 ||
        ext.count * ext.byteStride !== view.byteLength)
    )
      unsupported()
    decoded += view.byteLength
    if (decoded > 32_000_000) unsupported()
  }
  // Inspect the actual image bytes before passing any texture to Three's decoder.
  const buffers = new Map<number, Uint8Array>()
  const fromData = (s: string) =>
    Uint8Array.from(atob(s.slice(s.indexOf(',') + 1)), (c) => c.charCodeAt(0))
  let pixels = 0
  for (const img of json.images ?? []) {
    let raw: Uint8Array
    if (typeof img.uri === 'string') {
      if (!/^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/i.test(img.uri)) unsupported()
      raw = fromData(img.uri)
    } else {
      const v = json.bufferViews?.[img.bufferView]
      if (!v || v.extensions || img.uri != null) unsupported()
      const b = json.buffers[v.buffer],
        start = v.byteOffset ?? 0
      if (!b || !Number.isSafeInteger(start) || start < 0 || start + v.byteLength > b.byteLength)
        unsupported()
      if (!buffers.has(v.buffer)) {
        if (b.uri) buffers.set(v.buffer, fromData(b.uri))
        else {
          const pos = 20 + view.getUint32(12, true)
          if (
            !binary ||
            v.buffer !== 0 ||
            view.getUint32(pos + 4, true) !== 0x004e4942 ||
            view.getUint32(pos, true) < b.byteLength
          )
            unsupported()
          buffers.set(0, bytes.subarray(pos + 8, pos + 8 + b.byteLength))
        }
      }
      raw = buffers.get(v.buffer)!.subarray(start, start + v.byteLength)
    }
    const mime = inspect(raw, (n) => {
      pixels += n
    })
    if ((img.mimeType && img.mimeType !== mime) || pixels > 16000000)
      throw Error('Invalid image type or embedded textures exceed 16 MP')
  }
  for (const a of json.accessors ?? [])
    if (a.sparse || !Number.isInteger(a.count) || a.count > 300000 || a.count < 1) unsupported()
  for (const texture of json.textures ?? [])
    if (texture.extensions || !json.images?.[texture.source]) unsupported()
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
  return !!json.extensionsUsed?.includes('EXT_meshopt_compression')
}
export async function modelId(bytes: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  return 'local-' + Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}
export async function registerModel(bytes: Uint8Array, expected?: string) {
  const id = await modelId(bytes)
  if (expected && id !== expected) throw Error('Model integrity check failed')
  if (sourceMeshes.has(id)) return id
  const compressed = preflight(bytes)
  const manager = new T.LoadingManager()
  manager.setURLModifier((url) => {
    if (!/^(data:(application\/|image\/(png|jpeg);base64,)|blob:)/i.test(url))
      throw Error('External model resources are disabled')
    return url
  })
  const loader = new GLTFLoader(manager)
  if (compressed)
    loader.setMeshoptDecoder(
      (await import('three/examples/jsm/libs/meshopt_decoder.module.js')).MeshoptDecoder,
    )
  const model = await loader.parseAsync(new Uint8Array(bytes).buffer, '')
  model.scene.updateMatrixWorld(true)
  const parts: T.BufferGeometry[] = []
  const materials: T.MeshStandardMaterial[] = [],
    indices: number[] = []
  model.scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const src = obj.geometry as T.BufferGeometry
    const geom = src.index ? src.toNonIndexed() : src.clone()
    const pos = geom.getAttribute('position')
    if (!pos || pos.count % 3 || pos.itemSize !== 3) throw Error('Invalid mesh positions')
    const vertices = new Float32Array(pos.count * 3)
    const colors = new Float32Array(pos.count * 3)
    const material = obj.material as T.MeshStandardMaterial
    if (!material.isMeshStandardMaterial) throw Error('Unsupported material')
    if (!materials.includes(material)) materials.push(material)
    if (materials.length > 128) throw Error('Too many material slots')
    indices.push(materials.indexOf(material))
    const uv = geom.getAttribute('uv')
    if (material.map && !uv) throw Error('Texture coordinates missing')
    const coords = new Float32Array(pos.count * 2)
    const color = geom.getAttribute('color')
    const v = new T.Vector3()
    for (let n = 0; n < pos.count; n++) {
      v.fromBufferAttribute(pos, n).applyMatrix4(obj.matrixWorld)
      if (!Number.isFinite(v.lengthSq())) throw Error('Non-finite vertex')
      v.toArray(vertices, n * 3)
      if (uv) {
        coords[n * 2] = uv.getX(n)
        coords[n * 2 + 1] = uv.getY(n)
      }
      const col = new T.Color(0xffffff)
      if (color) col.multiply(new T.Color().fromBufferAttribute(color, n))
      col.toArray(colors, n * 3)
    }
    const result = new T.BufferGeometry()
    result.setAttribute('position', new T.BufferAttribute(vertices, 3))
    result.setAttribute('color', new T.BufferAttribute(colors, 3))
    result.setAttribute('uv', new T.BufferAttribute(coords, 2))
    if (geom.getAttribute('normal')) {
      const normals = new Float32Array(pos.count * 3),
        matrix = new T.Matrix3().getNormalMatrix(obj.matrixWorld)
      for (let n = 0; n < pos.count; n++)
        v.fromBufferAttribute(geom.getAttribute('normal'), n)
          .applyNormalMatrix(matrix)
          .toArray(normals, n * 3)
      result.setAttribute('normal', new T.BufferAttribute(normals, 3))
    } else result.computeVertexNormals()
    parts.push(result)
  })
  if (!parts.length) throw Error('Empty model')
  const mesh = mergeGeometries(parts, true)
  mesh.groups.forEach((g, i) => (g.materialIndex = indices[i]))
  mesh.computeBoundingBox()
  const size = mesh.boundingBox!.getSize(new T.Vector3())
  if (Math.min(...size.toArray()) < 0.000001) throw Error('The model must have a nonzero volume')
  mesh
    .center()
    .scale(1 / size.x, 1 / size.y, 1 / size.z)
    .translate(0, 0.5, 0)
  originalMaterials.set(id, materials)
  slots.set(
    id,
    materials.map((m) => ({
      name: m.name.slice(0, 90),
      color: '#' + m.color.getHexString(),
      roughness: m.roughness,
      metalness: m.metalness,
    })),
  )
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
