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
export function penetration(i: Item, j: Item) {
  if (i.model === 'rug' || j.model === 'rug' || i.e + i.h <= j.e || j.e + j.h <= i.e) return 0
  let depth = Infinity
  for (const a of [i.angle, i.angle + 90, j.angle, j.angle + 90]) {
    const c = Math.cos(rad(a)),
      s = Math.sin(rad(a))
    const project = (q: Point) => q.x * c + q.y * s
    const x = footprint(i).map(project),
      y = footprint(j).map(project)
    depth = Math.min(depth, Math.max(...x) - Math.min(...y), Math.max(...y) - Math.min(...x))
  }
  return depth < 0.001 ? 0 : depth
}
export function separation(i: Item, j: Item) {
  if (penetration(i, j) > 0) return 0
  function nearest(p: Item, target: Item) {
    return Math.min(
      ...footprint(p).map((q) => {
        const t = local(target, q)
        return Math.hypot(
          Math.max(0, Math.abs(t.x) - target.w / 2),
          Math.max(0, Math.abs(t.y) - target.d / 2),
        )
      }),
    )
  }
  return Math.min(nearest(i, j), nearest(j, i))
}
export function outside(p: Project, i: Item) {
  const rooms = p.rooms.map((r) => interior(p, r))
  return !rooms.some((pts) => footprint(i).every((q) => inside(pts, q)))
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
