import { rad, type Item, type Point, type Project } from '@dar/domain'
import { inside } from '@dar/geometry/network'
import { interior } from '@dar/geometry'
export function local(i: Item, q: Point) {
  const a = rad(i.angle),
    dx = q.x - i.x,
    dy = q.y - i.y
  return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) }
}
export function footprint(i: Item) {
  const a = rad(i.angle),
    c = Math.cos(a),
    s = Math.sin(a)
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]) => ({
    x: i.x + (u * i.w * c - v * i.d * s) / 2,
    y: i.y + (u * i.w * s + v * i.d * c) / 2,
  }))
}
// Convex pieces in plan coordinates. Ellipse edges are tangent to the top,
// so a coarse outline never understates clearance near a round table.
export function outlines(i: Item): Point[][] {
  const c = Math.cos(rad(i.angle)),
    s = Math.sin(rad(i.angle))
  const point = (u: number, v: number) => ({
    x: i.x + u * i.w * c - v * i.d * s,
    y: i.y + u * i.w * s + v * i.d * c,
  })
  if (['dining', 'side', 'coffee'].includes(i.model)) {
    const n = 32,
      r = 0.5 / Math.cos(Math.PI / n)
    return [
      Array.from({ length: n }, (_, k) => {
        const a = ((2 * k + 1) * Math.PI) / n
        return point(r * Math.cos(a), r * Math.sin(a))
      }),
    ]
  }
  if (i.model === 'sofa')
    return [
      [point(-0.5, -0.5), point(0.5, -0.5), point(0.5, 0.21), point(-0.5, 0.21)],
      [point(0.16, 0.21), point(0.5, 0.21), point(0.5, 0.5), point(0.16, 0.5)],
    ]
  return [footprint(i)]
}
export function overlap(a: Point[], b: Point[]) {
  let depth = Infinity
  for (const poly of [a, b])
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k],
        q = poly[(k + 1) % poly.length]
      const dx = q.x - p.x,
        dy = q.y - p.y,
        len = Math.hypot(dx, dy)
      if (!len) continue
      const value = (v: Point) => (v.x * dy - v.y * dx) / len
      const x = a.map(value),
        y = b.map(value)
      depth = Math.min(depth, Math.max(...x) - Math.min(...y), Math.max(...y) - Math.min(...x))
      if (depth < 0.001) return 0
    }
  return depth
}
export function penetration(i: Item, j: Item) {
  if (i.model === 'rug' || j.model === 'rug' || i.e + i.h <= j.e || j.e + j.h <= i.e) return 0
  const a = outlines(i),
    b = outlines(j)
  return Math.max(...a.flatMap((x) => b.map((y) => overlap(x, y))))
}
export function pointGap(poly: Point[], q: Point) {
  if (inside(poly, q)) return 0
  let gap = Infinity
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k],
      b = poly[(k + 1) % poly.length],
      dx = b.x - a.x,
      dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    gap = Math.min(gap, Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy))
  }
  return gap
}
export function separation(i: Item, j: Item) {
  const a = outlines(i),
    b = outlines(j)
  let gap = Infinity
  for (const x of a)
    for (const y of b) {
      if (overlap(x, y) > 0) return 0
      gap = Math.min(gap, ...x.map((p) => pointGap(y, p)), ...y.map((p) => pointGap(x, p)))
    }
  return gap
}
export function outside(p: Project, i: Item) {
  const rooms = p.rooms.map((r) => interior(p, r))
  return !rooms.some((pts) =>
    outlines(i)
      .flat()
      .every((q) => inside(pts, q)),
  )
}
export const supports = [
  'desk',
  'coffee',
  'side',
  'console',
  'dining',
  'counter',
  'wardrobe',
  'fridge',
  'worktop',
  'shelf',
  'dresser',
]
export function supportedBy(i: Item, table: Item) {
  if (!supports.includes(table.model) || i.id === table.id) return false
  return footprint(i).every((q) => {
    const { x, y } = local(table, q)
    if (table.model === 'side' || table.model === 'dining' || table.model === 'coffee')
      return ((2 * x) / table.w) ** 2 + ((2 * y) / table.d) ** 2 <= 1.00001
    return Math.abs(x) <= table.w / 2 + 0.001 && Math.abs(y) <= table.d / 2 + 0.001
  })
}
export function surfaceHeight(i: Item, items: Item[]) {
  if (!['lamp', 'vase', 'books', 'monitor'].includes(i.model)) return i.e
  return Math.max(0, ...items.filter((j) => supportedBy(i, j)).map((t) => t.h + t.e))
}
