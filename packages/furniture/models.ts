import type { Item } from '@dar/domain'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { texture } from '@dar/materials/custom'
import { pattern } from '@dar/materials'
import { catalog, defaults } from './index'
const black = '#302b25',
  cream = '#ede1cb',
  ivory = '#fbf2e5',
  wood = '#92603c',
  brass = '#bd9052'
export const originalMaterials = new Map<string, T.MeshStandardMaterial[]>()
const importedMaterials = new Map<string, T.MeshStandardMaterial[]>()
type SurfaceSpec = Partial<
  Pick<Item, 'parts' | 'opacity' | 'roughness' | 'metalness' | 'mapping' | 'texture' | 'textureScale'>
>
export function modelSurface(id: string, spec: SurfaceSpec) {
  const { roughness, metalness, texture: tex, textureScale: scale, mapping, opacity, parts } = spec
  const originals = originalMaterials.get(id)
  if (!originals) return surface(roughness, metalness, tex, scale, mapping, opacity)
  const key = id + JSON.stringify([roughness, metalness, tex, scale, mapping, opacity, parts])
  const cached = importedMaterials.get(key)
  if (cached) return cached
  const list = originals.map((source, slot) => {
    const override = parts?.find((p) => p.slot === slot)
    const mat = source.clone()
    mat.vertexColors = true
    if (override) mat.color.set(override.color)
    mat.roughness = override?.roughness ?? roughness ?? mat.roughness
    mat.metalness = override?.metalness ?? metalness ?? mat.metalness
    if (opacity !== undefined) {
      mat.opacity = opacity
      mat.transparent = opacity < 1
      mat.depthWrite = !mat.transparent
    }
    if (tex || mapping || scale) {
      const custom = surface(roughness, metalness, tex, scale, mapping, opacity)
      if (tex) mat.map = custom.map
      else if (mat.map) {
        const map = mat.map.clone()
        map.repeat.multiplyScalar(scale ?? 1)
        map.rotation += ((mapping?.angle ?? 0) * Math.PI) / 180
        map.offset.x += mapping?.x ?? 0
        map.offset.y += mapping?.y ?? 0
        map.needsUpdate = true
        mat.map = map
      }
      if (mapping?.normal) mat.normalMap = custom.normalMap
    }
    return mat
  })
  importedMaterials.set(key, list)
  return list
}
export const sourceMeshes = new Map<string, T.BufferGeometry>()
const geometryCache = new Map<string, T.BufferGeometry>()
export function buildModel(id: string, finish: string, cabinet?: Item['cabinet']) {
  const key = id + finish + JSON.stringify(cabinet)
  if (geometryCache.has(key)) return geometryCache.get(key)!
  const source = sourceMeshes.get(id)
  if (source) {
    const geo = source.clone(),
      colors = geo.getAttribute('color'),
      c = new T.Color(finish)
    for (let i = 0; i < colors.count; i++)
      colors.setXYZ(i, colors.getX(i) * c.r, colors.getY(i) * c.g, colors.getZ(i) * c.b)
    geometryCache.set(key, geo)
    return geo
  }
  const entry = catalog.find((d) => d.id === id)!
  const w = entry.w / 1000,
    h = entry.h / 1000,
    d = entry.d / 1000
  const parts: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const geo = g.index ? g.toNonIndexed() : g,
      pos = geo.getAttribute('position'),
      col = new T.Color(c),
      colors = [],
      uv = []
    geo.computeBoundingBox()
    const b = geo.boundingBox!
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) - b.min.y) / (b.max.y - b.min.y || 1),
        shade = 0.68 + 0.32 * Math.min(1, t * 2)
      colors.push(col.r * shade, col.g * shade, col.b * shade)
      uv.push((pos.getX(i) + pos.getZ(i) * 0.45) * 2, (pos.getY(i) + pos.getZ(i) * 0.82) * 2)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.rotateX(rx)
    geo.rotateZ(rz)
    geo.rotateY(ry)
    geo.translate(x, y, z)
    parts.push(geo)
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    r = 0.01,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(
      r
        ? new RoundedBoxGeometry(width, height, depth, r > 0.05 ? 3 : 1, r)
        : new T.BoxGeometry(width, height, depth),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    )
  }
  function cyl(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    height: number,
    bottom = r,
    rz = 0,
  ) {
    add(new T.CylinderGeometry(r, bottom, height, 24), c, x, y, z, 0, 0, rz)
  }
  function ball(
    c: string,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    f: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(new T.SphereGeometry(1, 14, 10).scale(a, b, f), c, x, y, z, rx, ry, rz)
  }
  function legs(height: number, margin = 0.07, r = 0.028, c = wood) {
    for (const side of [-1, 1])
      for (const front of [-1, 1])
        cyl(
          c,
          side * (w / 2 - margin),
          height / 2,
          front * (d / 2 - margin),
          r,
          height,
          r * 0.7,
          side * 0.055,
        )
  }
  const f = finish
  switch (id) {
    case 'shelf':
    case 'worktop':
    case 'column':
    case 'beam':
      box(f, 0, h / 2, 0, w, h, d, 0.002)
      break
    case 'monitor':
      box(black, 0, 0.012, 0, 0.29, 0.024, d)
      box(f, 0, 0.18, -0.04, 0.065, 0.34, 0.05)
      box(f, 0, 0.28, 0, w, 0.36, 0.034)
      box('#4e6065', 0, 0.284, 0.018, w - 0.02, 0.33, 0.01)
      break
    case 'office':
      cyl(black, 0, 0.22, 0, 0.04, 0.42)
      for (let n = 0; n < 5; n++) {
        const a = n * Math.PI * 0.4
        box(black, 0.145 * Math.sin(a), 0.094, 0.145 * Math.cos(a), 0.04, 0.045, 0.29, 0.01, 0, a)
        ball(black, 0.28 * Math.sin(a), 0.043, 0.28 * Math.cos(a), 0.042, 0.045, 0.042)
      }
      box(f, 0, 0.456, 0, 0.54, 0.115, 0.53, 0.056)
      box(f, 0, 0.74, -0.226, 0.505, 0.49, 0.096, 0.045, -0.13)
      for (const s of [-1, 1]) {
        box(black, s * 0.286, 0.55, 0, 0.038, 0.24, 0.048)
        box(f, s * 0.286, 0.666, 0, 0.078, 0.043, 0.287)
      }
      break
    case 'curtains':
      cyl(brass, 0, h - 0.03, 0, 0.019, w, 0.019, Math.PI / 2)
      for (const s of [-1, 1])
        for (let j = 0; j < 9; j++)
          box(
            f,
            s * (w / 2 - 0.06 - j * 0.052),
            h * 0.49,
            0.03 * Math.cos(j * Math.PI),
            0.109,
            h * 0.98,
            0.084,
            0.042,
            0,
            0.21 * s,
          )
      break
    case 'mirror':
      for (const [c, inset] of [
        [f, 0],
        ['#a8bbb8', 0.026],
      ] as const) {
        box(c, 0, (h - w / 2 + inset) / 2, inset, w - 2 * inset, h - w / 2 - inset, 0.024)
        add(
          new T.CylinderGeometry(
            w / 2 - inset,
            w / 2 - inset,
            0.024,
            40,
            1,
            false,
            Math.PI / 2,
            Math.PI,
          ),
          c,
          0,
          h - w / 2,
          inset,
          Math.PI / 2,
        )
      }
      break
    case 'washer':
    case 'oven':
      box(f, 0, h / 2, 0, w, h, d - 0.026, 0.019)
      box('#a4a19d', 0, h - 0.075, d / 2 - 0.01, w - 0.014, 0.123, 0.025)
      for (const s of [-1, 1])
        add(
          new T.CylinderGeometry(0.036, 0.036, 0.029, 20),
          black,
          0.198 * s,
          h - 0.075,
          d / 2,
          Math.PI / 2,
        )
      if (id === 'washer') {
        for (const [r, c, z] of [
          [0.223, '#a5a19b', 0],
          [0.19, black, 0.012],
          [0.16, '#5d6769', 0.023],
        ] as const)
          add(new T.CylinderGeometry(r, r, 0.03, 40), c, 0, 0.39, d / 2 + z, Math.PI / 2)
      } else {
        box(black, 0, 0.226, d / 2, w - 0.01, 0.446, 0.028)
        box('#514841', 0, 0.203, d / 2 + 0.016, w - 0.115, 0.25, 0.01)
        box('#aaa59c', 0, 0.388, d / 2 + 0.04, w - 0.08, 0.035, 0.043)
      }
      break
    case 'shower':
      box(f, 0, 0.055, 0, w, 0.11, d, 0.028)
      cyl(black, 0, 1.14, -0.43, 0.016, 2.12)
      box(black, 0, 2.18, -0.22, 0.03, 0.03, 0.44)
      cyl(black, 0, 2.15, 0, 0.142, 0.033)
      box(brass, 0, 1, -0.41, 0.24, 0.052, 0.06)
      cyl('#83837b', 0, 0.111, 0.29, 0.057, 0.01)
      break
    case 'ladder':
      for (const s of [-1, 1]) box(f, s * 0.23, 0.79, 0, 0.04, h, 0.04, 0.012, -0.09)
      for (let j = 0; j < 6; j++)
        cyl(f, 0, 0.24 + j * 0.23, 0.05 - j * 0.021, 0.018, 0.46, 0.018, Math.PI / 2)
      box(cream, 0, 0.694, 0.055, 0.316, 0.47, 0.05, 0.023, -0.09)
      break
    case 'pendant':
      cyl(black, 0, 0.525, 0, 0.008, 0.58)
      cyl(brass, 0, 0.785, 0, 0.078, 0.07)
      cyl(f, 0, 0.18, 0, 0.044, 0.22, 0.22)
      ball(ivory, 0, 0.08, 0, 0.079, 0.079, 0.079)
      break
    case 'sconce':
      box(f, 0, 0.16, -0.09, 0.118, h, 0.047)
      box(brass, 0, 0.083, 0, 0.033, 0.036, d)
      ball(ivory, 0, 0.19, 0.04, 0.1, 0.1, 0.1)
      break
    case 'floorlamp':
      cyl(black, 0, 0.026, 0, 0.167, 0.052)
      cyl(brass, 0, 0.71, 0, 0.015, 1.385)
      cyl(f, 0, 1.37, 0, 0.128, 0.3, 0.2)
      break
    case 'spot':
    case 'ceilinglight':
      cyl(f, 0, h * 0.56, 0, w / 2, h * 0.88)
      cyl(ivory, 0, h * 0.08, 0, w * 0.42, h * 0.16)
      break
    case 'led':
      box(brass, 0, 0.021, 0, w, 0.014, d)
      box(f, 0, 0.007, 0, w - 0.01, 0.014, d - 0.005)
      break
    case 'shelves':
    case 'dresser':
    case 'wallcabinet':
    case 'counter':
    case 'wardrobe': {
      const { bays, rows, handles, inset, style } = cabinet ?? defaults(id)
      box(inset, 0, h / 2, -d / 2 + 0.01, w, h, 0.02, 0)
      for (let j = 0; j <= bays; j++)
        box(f, (w - 0.022) * (j / bays - 0.5), h / 2, 0, 0.022, h, d - 0.02, 0.003)
      for (let j = 0; j <= rows; j++) box(f, 0, 0.012 + ((h - 0.024) * j) / rows, 0, w, 0.024, d, 0.003)
      if (style !== 'Open')
        for (let i = 0; i < bays; i++)
          for (let j = 0; j < rows; j++) {
            const x = w * ((i + 0.5) / bays - 0.5),
              y = (h * (j + 0.5)) / rows
            box(f, x, y, d / 2, w / bays - 0.008, h / rows - 0.008, 0.025, 0.004)
            if (handles)
              box(
                brass,
                x + (style === 'Doors' ? ((0.33 * w) / bays) * (i % 2 ? -1 : 1) : 0),
                y,
                d / 2 + 0.026,
                style === 'Doors' ? 0.014 : Math.min(0.16, (w / bays) * 0.6),
                style === 'Doors' ? Math.min(0.17, (h / rows) * 0.5) : 0.014,
                0.032,
                0.006,
              )
          }
      if (id === 'counter') box(cream, 0, h - 0.018, 0, w, 0.036, d + 0.056)
      break
    }
    case 'sofa':
      for (const s of [-1, 1]) {
        cyl(black, s * 1.04, 0.056, -0.643, 0.035, 0.112)
        cyl(black, s * 1.04, 0.056, s === 1 ? 0.611 : 0.083, 0.035, 0.112)
      }
      box(f, 0, 0.205, -0.285, 2.36, 0.26, 0.94, 0.055)
      box(f, 0.79, 0.205, 0.32, 0.77, 0.26, 0.87, 0.05)
      box(f, 0, 0.49, -0.666, 2.36, 0.57, 0.21, 0.06)
      for (const s of [-1, 1]) {
        box(f, s * 1.096, 0.39, -0.22, 0.208, 0.55, 1.08, 0.068)
        box(f, s * 1.096, 0.39, -0.22, 0.213, 0.018, 1.08, 0.008)
      }
      for (let i = -1; i <= 1; i++) {
        const z = i === 1 ? 0.11 : -0.205,
          l = i === 1 ? 1.32 : 0.69
        box(f, i * 0.662, 0.371, z, 0.656, 0.202, l, 0.064)
        box(f, i * 0.662, 0.381, z, 0.66, 0.012, l + 0.002, 0.005)
        box(f, i * 0.661, 0.597, -0.475, 0.665, 0.466, 0.238, 0.087, -0.17)
      }
      for (const s of [-1, 1])
        box(
          s === 1 ? '#d2bda4' : '#e0cdb1',
          s * 0.775,
          0.646,
          -0.208,
          0.423,
          0.433,
          0.198,
          0.088,
          -0.24,
          -s * 0.38,
          s * 0.39,
        )
      break
    case 'chair':
    case 'pouf':
      legs(0.1, 0.13, 0.04)
      box(f, 0, 0.235, 0, w, 0.36, d, 0.145)
      if (id === 'chair') {
        box(f, 0, 0.516, -0.267, w, 0.565, 0.325, 0.155, -0.09)
        for (const s of [-1, 1]) box(f, s * 0.33, 0.42, 0.006, 0.19, 0.48, 0.823, 0.094)
        box(f, 0, 0.399, 0.089, 0.56, 0.176, 0.645, 0.079)
      } else box(f, 0, 0.362, 0, w + 0.002, 0.012, d + 0.002, 0.005)
      break
    case 'coffee':
      for (const x of [-0.32, 0.32]) cyl(f, x, 0.173, 0, 0.128, 0.346)
      add(new T.CylinderGeometry(1, 1, 0.066, 48).scale(0.55, 1, 0.375), f, 0, 0.362, 0)
      break
    case 'dining':
    case 'side':
      cyl(f, 0, h - 0.04, 0, w / 2, 0.08)
      cyl(f, 0, h * 0.45, 0, w * 0.147, h * 0.89, w * 0.21)
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14
        cyl(f, Math.cos(a) * w * 0.17, h * 0.45, Math.sin(a) * w * 0.17, w * 0.014, h * 0.86)
      }
      cyl(wood, 0, 0.026, 0, w * 0.215, 0.052)
      break
    case 'seat':
      legs(0.45, 0.051, 0.024, f)
      box('#c19a69', 0, 0.45, 0, w, 0.065, d, 0.032)
      for (const s of [-1, 1]) cyl(f, s * 0.208, 0.622, -0.217, 0.018, 0.46)
      box(f, 0, 0.842, -0.21, 0.472, 0.046, 0.05, 0.02)
      box('#d3ac77', 0, 0.702, -0.208, 0.402, 0.22, 0.022)
      for (let i = -8; i <= 8; i++) cyl(f, i * 0.022, 0.701, -0.19, 0.003, 0.22)
      break
    case 'desk':
      legs(0.72, 0.089, 0.042, f)
      box(f, 0, 0.728, 0, w, 0.084, d, 0.025)
      box(f, 0, 0.622, 0, w - 0.185, 0.138, 0.59)
      for (const x of [-0.33, 0.33]) box(brass, x, 0.625, 0.31, 0.162, 0.015, 0.031)
      break
    case 'bed':
      box(f, 0, 0.239, 0, w, 0.382, d, 0.078)
      box(f, 0, 0.61, -0.984, w, 1, 0.18, 0.083)
      box(ivory, 0, 0.511, 0.047, 1.74, 0.256, 1.98, 0.104)
      box(cream, 0, 0.638, 0.307, 1.787, 0.176, 1.51, 0.081)
      for (const x of [-0.437, 0.437]) {
        box(cream, x, 0.731, -0.632, 0.818, 0.21, 0.521, 0.099, 0.22)
        box(ivory, x, 0.758, -0.49, 0.75, 0.174, 0.396, 0.085, 0.28)
      }
      box('#928358', 0, 0.818, -0.323, 0.654, 0.209, 0.292, 0.089, 0.3)
      box('#b18365', 0, 0.725, 0.622, 1.803, 0.108, 0.445, 0.048)
      for (let i = 0; i < 7; i++) box('#c69879', 0, 0.78, 0.463 + i * 0.048, 1.749, 0.009, 0.01, 0.003)
      break
    case 'rug':
      box(f, 0, 0.007, 0, w, 0.014, d, 0.006)
      for (const s of [-1, 1])
        for (const m of [0.06, 0.11, 0.14]) {
          box(cream, 0, 0.015, s * (d / 2 - m), w - m * 2, 0.001, 0.011, 0)
          box(cream, s * (w / 2 - m), 0.015, 0, 0.011, 0.001, d - m * 2, 0)
        }
      break
    case 'vase':
      add(
        new T.LatheGeometry(
          [
            [0, 0],
            [0.05, 0],
            [0.072, 0.026],
            [0.085, 0.118],
            [0.081, 0.176],
            [0.043, 0.225],
            [0.041, 0.276],
            [0.047, 0.28],
            [0.037, 0.28],
            [0.036, 0.225],
            [0.06, 0.165],
            [0, 0.155],
          ].map(([x, y]) => new T.Vector2(x, y)),
          32,
        ),
        f,
        0,
        0,
        0,
      )
      break
    case 'books':
      for (let i = 0; i < 3; i++) {
        const y = 0.019 + i * 0.037
        box(ivory, 0, y, 0, 0.295, 0.032, 0.217, 0.002, 0, i * 0.06)
        for (const s of [-1, 1])
          box([wood, cream, f][i], 0, y + s * 0.017, 0, 0.302, 0.004, 0.224, 0.002, 0, i * 0.06)
      }
      break
    case 'lamp':
      cyl('#ba8c5f', 0, 0.144, 0, 0.071, 0.288, 0.081)
      cyl(brass, 0, 0.293, 0, 0.016, 0.102)
      add(new T.SphereGeometry(0.175, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), f, 0, 0.3, 0)
      cyl('#ffefab', 0, 0.299, 0, 0.173, 0.008)
      break
    case 'tree':
    case 'plant': {
      const tree = id === 'tree'
      cyl('#b38a64', 0, 0.214, 0, 0.215, 0.424, 0.144)
      cyl('#4c3423', 0, 0.418, 0, 0.198, 0.015)
      if (tree) cyl(wood, 0, 0.951, 0, 0.02, 1.15, 0.036)
      for (let i = 0; i < (tree ? 75 : 19); i++) {
        const a = i * 2.4,
          r = 0.13 + 0.18 * Math.sin(i * 1.75) ** 2,
          x = Math.sin(a) * r,
          z = Math.cos(a) * r
        const y = tree ? 1.39 + Math.cos(i * 3.77) * 0.335 : 1.27 - r * 1.1 + 0.18 * Math.cos(i * 3.13)
        const l = Math.hypot(r, y - 0.396)
        add(
          new T.CylinderGeometry(0.006, 0.009, l, 5),
          tree ? wood : f,
          x / 2,
          (y + 0.396) / 2,
          z / 2,
          Math.atan2(r, y - 0.396),
          a,
        )
        ball(
          i % 3 === 0 ? '#849250' : i % 3 === 1 ? f : '#39502b',
          x,
          y,
          z,
          tree ? 0.086 : 0.108,
          tree ? 0.146 : 0.32,
          tree ? 0.073 : 0.038,
          0.45 + r * 1.35,
          a,
          0.18,
        )
      }
      break
    }
    case 'art':
    case 'tv':
      box(f, 0, h / 2, 0, w, h, d, 0.017)
      box(id === 'tv' ? '#191b1d' : cream, 0, h / 2, d / 2, w - 0.047, h - 0.048, 0.006, 0)
      if (id === 'art') {
        box('#dcb994', 0, 0.41, 0.034, 1.05, 0.58, 0.004, 0)
        ball('#ffe9b7', 0.24, 0.53, 0.039, 0.097, 0.097, 0.002)
        for (let i = 0; i < 16; i++) {
          const a = 0.1 + Math.sin(i * 7) ** 2 * 0.137
          box(i % 2 ? wood : '#ab7752', -0.468 + i * 0.062, 0.12 + a / 2, 0.041, 0.062, a, 0.003, 0)
        }
      }
      break
    case 'bath':
      box(f, 0, 0.29, 0, w, 0.58, d, 0.148)
      box('#c1d2cc', 0, 0.581, 0, w - 0.17, 0.015, d - 0.17, 0.007)
      for (const s of [-1, 1]) {
        box(f, 0, 0.569, s * 0.332, w, 0.082, 0.085, 0.04)
        box(f, s * 0.78, 0.569, 0, 0.092, 0.082, 0.667, 0.038)
      }
      break
    case 'toilet':
      box(f, 0, 0.496, -0.257, 0.417, 0.568, 0.19, 0.054)
      cyl(f, 0, 0.202, 0.036, 0.172, 0.4, 0.126)
      ball(f, 0, 0.369, 0.048, 0.212, 0.116, 0.305)
      box(ivory, 0, 0.469, 0.065, 0.41, 0.057, 0.559, 0.026)
      break
    default: {
      const fridge = id === 'fridge',
        consoleUnit = id === 'console',
        wardrobe = id === 'wardrobe'
      const n = wardrobe ? 3 : consoleUnit ? 4 : 2,
        offset = consoleUnit ? 0.132 : 0.052
      if (consoleUnit) legs(0.169, 0.104, 0.023)
      else box(black, 0, 0.039, 0, w - 0.09, 0.074, d - 0.08, 0)
      box(f, 0, (h + offset) / 2 - 0.027, 0, w, h - offset - 0.054, d - 0.05, 0.012)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * w) / n - w / 2
        box(
          f,
          x,
          (h + offset) / 2 - 0.028,
          d / 2 - 0.021,
          w / n - 0.009,
          h - offset - 0.07,
          0.042,
          0.007,
        )
        if (!consoleUnit) box(fridge ? black : brass, x, h * 0.643, d / 2, 0.015, h * 0.21, 0.021)
      }
      box(consoleUnit || wardrobe || fridge ? f : cream, 0, h - 0.026, 0, w, 0.052, d)
      if (id === 'sink' || id === 'basin') {
        box('#70695f', 0, h + 0.001, 0, w * 0.708, 0.021, d * 0.66)
        box('#c6bcb2', 0, h + 0.012, 0, w * 0.657, 0.009, d * 0.581)
        cyl(black, 0, h + 0.109, -0.227, 0.016, 0.224)
        box(black, 0, h + 0.217, -0.149, 0.032, 0.032, 0.18)
      }
      if (id === 'hob') {
        box(black, 0, h + 0.002, 0, 0.674, 0.026, 0.493)
        for (const x of [-0.164, 0.164])
          for (const z of [-0.117, 0.117]) cyl('#544f48', x, h + 0.018, z, 0.093, 0.01)
      }
    }
  }
  const merged = mergeGeometries(parts)
  merged.computeBoundingBox()
  const size = merged.boundingBox!.getSize(new T.Vector3())
  merged
    .center()
    .scale(1 / size.x, 1 / size.y, 1 / size.z)
    .translate(0, 0.5, 0)
  geometryCache.set(key, merged)
  return merged
}
const materials = new Map<string, T.MeshStandardMaterial>()
export function surface(
  roughness = 0.84,
  metalness = 0,
  id?: string,
  scale = 1,
  mapping?: Item['mapping'],
  opacity = 1,
) {
  const key = [roughness, metalness, id, scale, JSON.stringify(mapping), opacity].join(':')
  if (!materials.has(key)) {
    const base = (id && texture(id)) || pattern('grain')
    function uv(source: T.Texture, normal = false) {
      if (scale === 1 && !mapping && !normal) return source
      const t = source.clone()
      t.repeat.multiplyScalar(scale)
      if (mapping) {
        t.rotation = (mapping.angle * Math.PI) / 180
        t.offset.set(mapping.x, mapping.y)
      }
      if (normal) t.colorSpace = T.NoColorSpace
      t.needsUpdate = true
      return t
    }
    const map = uv(base),
      normal = mapping?.normal ? texture(mapping.normal) : undefined
    materials.set(
      key,
      new T.MeshStandardMaterial({
        vertexColors: true,
        map,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity >= 1,
        normalMap: normal ? uv(normal, true) : null,
        bumpMap: normal ? null : map,
        bumpScale: 0.0015,
        roughness,
        metalness,
      }),
    )
  }
  return materials.get(key)!
}
