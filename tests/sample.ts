const points = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 0.8, 0],
  [0, 0, 0.6],
]
const positions = new Float32Array([0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3].flatMap((i) => points[i]))
const bytes = Buffer.from(positions.buffer)
const base = {
  asset: { version: '2.0' },
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [
    { bufferView: 0, componentType: 5126, type: 'VEC3', count: 12, min: [0, 0, 0], max: [1, 0.8, 0.6] },
  ],
  bufferViews: [{ buffer: 0, byteLength: bytes.length }],
}
export function gltf(uri = 'data:application/octet-stream;base64,' + bytes.toString('base64')) {
  return Buffer.from(JSON.stringify({ ...base, buffers: [{ byteLength: bytes.length, uri }] }))
}
export function glb() {
  const raw = JSON.stringify({ ...base, buffers: [{ byteLength: bytes.length }] })
  const json = Buffer.from(raw.padEnd(Math.ceil(raw.length / 4) * 4, ' '))
  const result = Buffer.alloc(28 + json.length + bytes.length)
  result.write('glTF')
  result.writeUInt32LE(2, 4)
  result.writeUInt32LE(result.length, 8)
  result.writeUInt32LE(json.length, 12)
  result.write('JSON', 16)
  json.copy(result, 20)
  result.writeUInt32LE(bytes.length, 20 + json.length)
  result.write('BIN', 24 + json.length)
  bytes.copy(result, 28 + json.length)
  return result
}

export async function textured(png: Buffer) {
  const { MeshoptEncoder } = await import('meshoptimizer')
  await MeshoptEncoder.ready
  const encoded = Buffer.from(MeshoptEncoder.encodeGltfBuffer(bytes, 12, 12, 'ATTRIBUTES', 0))
  const uv = new Float32Array(Array.from({ length: 4 }, () => [0, 0, 1, 0, 0, 1]).flat())
  const data = Buffer.concat([Buffer.from(uv.buffer), encoded])
  const ext = 'EXT_meshopt_compression'
  return Buffer.from(
    JSON.stringify({
      ...base,
      extensionsUsed: [ext],
      extensionsRequired: [ext],
      buffers: [
        {
          byteLength: data.length,
          uri: 'data:application/octet-stream;base64,' + data.toString('base64'),
        },
        { byteLength: bytes.length, extensions: { [ext]: { fallback: true } } },
      ],
      bufferViews: [
        {
          buffer: 1,
          byteLength: bytes.length,
          extensions: {
            [ext]: {
              buffer: 0,
              byteOffset: uv.byteLength,
              byteLength: encoded.length,
              count: 12,
              byteStride: 12,
              mode: 'ATTRIBUTES',
            },
          },
        },
        { buffer: 0, byteLength: uv.byteLength },
      ],
      images: [{ uri: 'data:image/png;base64,' + png.toString('base64') }],
      textures: [{ source: 0 }],
      materials: [
        { name: 'Seat', pbrMetallicRoughness: { baseColorTexture: { index: 0 } } },
        { name: 'Frame' },
      ],
      accessors: [0, 6].flatMap((offset) => [
        { ...base.accessors[0], count: 6, byteOffset: offset * 12 },
        { componentType: 5126, count: 6, type: 'VEC2', bufferView: 1, byteOffset: offset * 8 },
      ]),
      meshes: [
        {
          primitives: [0, 1].map((material) => ({
            material,
            attributes: { POSITION: material * 2, TEXCOORD_0: material * 2 + 1 },
          })),
        },
      ],
    }),
  )
}
