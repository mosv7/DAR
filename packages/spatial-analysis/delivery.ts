import { rad, type Project, type Item, type Point } from '@dar/domain'
import { blocks, corners, line } from '@dar/geometry'
import { inside } from '@dar/geometry/network'
import { entries } from './map'
type Box = Point & { w: number; d: number; angle: number }
function collider(box: Box) {
  const a = rad(box.angle),
    c = Math.cos(a),
    s = Math.sin(a),
    w = box.w / 2,
    d = box.d / 2
  const rx = w * Math.abs(c) + d * Math.abs(s),
    ry = d * Math.abs(c) + w * Math.abs(s)
  return (x: number, y: number, u: number, v: number) => {
    const dx = x - box.x,
      dy = y - box.y
    return (
      Math.abs(dx) < rx + u &&
      Math.abs(dy) < ry + v &&
      Math.abs(dx * c + dy * s) < w + u * Math.abs(c) + v * Math.abs(s) &&
      Math.abs(dx * s - dy * c) < d + u * Math.abs(s) + v * Math.abs(c)
    )
  }
}
// A sample is valid if the entire rectangular load is clear. Translations
// check the swept rectangle, quarter turns use a circumscribed square.
export function delivery(p: Project, item: Item, doorId: string, margin = 20) {
  const door = entries(p).find((o) => o.id === doorId)
  if (!door) return 'Choose an exterior door'
  if (!door.open) return 'Open the entrance first'
  if (door.h < item.h + margin || door.w < Math.min(item.w, item.d) + 2 * margin)
    return 'Load exceeds the entrance'
  const host = p.walls.find((w) => w.id === door.wall)!,
    l = line(p, host),
    origin = l.point(door.at)
  const rooms = p.rooms.map((r) => ({
    pts: corners(p, r),
    height:
      Math.max(
        ...p.walls.filter((w) => r.loop.includes(w.a) && r.loop.includes(w.b)).map((w) => w.h + w.e),
      ) - (r.drop ?? 0),
  }))
  const basis = (q: Point) => ({
    x: (q.x - origin.x) * l.dx + (q.y - origin.y) * l.dy,
    y: -(q.x - origin.x) * l.dy + (q.y - origin.y) * l.dx,
  })
  const target = basis(item)
  const tests: ReturnType<typeof collider>[] = []
  function add(q: Point, w: number, d: number, angle: number) {
    tests.push(collider({ ...basis(q), w, d, angle: angle - (l.angle * 180) / Math.PI }))
  }
  for (const w of p.walls) {
    const axis = line(p, w)
    for (const b of blocks(p, w))
      if (w.e + b.bottom < item.h + margin && w.e + b.top > 0)
        add(axis.point((b.start + b.end) / 2), b.end - b.start, w.t, (axis.angle * 180) / Math.PI)
    for (const o of p.openings)
      if (o.wall === w.id && (o.kind === 'window' || !o.open))
        add(axis.point(o.at), o.w, w.t, (axis.angle * 180) / Math.PI)
  }
  for (const i of p.items)
    if (i.id !== item.id && i.model !== 'rug' && i.e < item.h + margin && i.e + i.h > 0)
      add(i, i.w, i.d, i.angle)
  const free = (x: number, y: number, u: number, v: number) =>
    !tests.some((test) => test(x, y, u + margin, v + margin))
  const step = 100,
    queue: [number, number, number][] = []
  const seen = new Set<string>()
  function visit(x: number, y: number, r: number) {
    const id = [x, y, r].join(',')
    if (seen.has(id)) return
    const q = { x: origin.x + l.dx * x - l.dy * y, y: origin.y + l.dy * x + l.dx * y }
    if ((x || y) && !rooms.some((room) => room.height >= item.h + margin && inside(room.pts, q))) return
    seen.add(id)
    queue.push([x, y, r])
  }
  for (const r of [0, 1])
    if (free(0, 0, (r ? item.d : item.w) / 2, (r ? item.w : item.d) / 2)) visit(0, 0, r)
  const radius = Math.hypot(item.w, item.d) / 2
  for (let j = 0; j < queue.length; j++) {
    if (j * Math.max(1, tests.length) > 2000000 || j > 30000) return 'Search limit reached'
    const [x, y, r] = queue[j],
      u = (r ? item.d : item.w) / 2,
      v = (r ? item.w : item.d) / 2
    if (Math.hypot(target.x - x, target.y - y) <= step * 0.72) return 'Route found near the destination'
    for (const [dx, dy] of [
      [step, 0],
      [-step, 0],
      [0, step],
      [0, -step],
    ]) {
      if (free(x + dx / 2, y + dy / 2, u + Math.abs(dx) / 2, v + Math.abs(dy) / 2))
        visit(x + dx, y + dy, r)
    }
    if (free(x, y, radius, radius)) visit(x, y, 1 - r)
  }
  return 'No route found at this resolution'
}
