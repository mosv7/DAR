import type { Point, Project, Opening, Wall } from '@dar/domain'
import { area, corners, holes, line } from '@dar/geometry'
import { inside } from '@dar/geometry/network'
import { local } from './footprints'
export function segmentDistance(q: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy)
}
export function doorLeaf(p: Project, w: Wall, o: Opening) {
  const l = line(p, w)
  const hinge = l.point(o.at + (o.hingeEnd ? 1 : -1) * (o.w / 2 - 40)),
    s = (o.flip ? -1 : 1) * (o.w - 80)
  return {
    hinge,
    tip: o.open
      ? { x: hinge.x - l.dy * s, y: hinge.y + l.dx * s }
      : l.point(o.at + (o.hingeEnd ? -1 : 1) * (o.w / 2 - 40)),
  }
}
export function swingObstruction(p: Project, w: Wall, o: Opening) {
  const { hinge } = doorLeaf(p, w, o)
  const l = line(p, w)
  const issues = new Map<string, number>()
  for (const i of p.items) {
    if (i.e >= o.h || i.e + i.h <= 20 || i.model === 'rug') continue
    const a = local(i, hinge)
    for (let k = 0; k <= 90; k += 2) {
      const u = (o.hingeEnd ? -1 : 1) * Math.cos((k * Math.PI) / 180) * (o.w - 80),
        v = (o.flip ? -1 : 1) * Math.sin((k * Math.PI) / 180) * (o.w - 80)
      const b = local(i, { x: hinge.x + u * l.dx - v * l.dy, y: hinge.y + u * l.dy + v * l.dx })
      let lo = 0,
        hi = 1
      for (const axis of ['x', 'y'] as const) {
        const h = (axis === 'x' ? i.w : i.d) / 2 + 24,
          delta = b[axis] - a[axis]
        if (Math.abs(delta) < 1e-9) {
          if (Math.abs(a[axis]) > h) hi = -1
          continue
        }
        const t1 = (-h - a[axis]) / delta,
          t2 = (h - a[axis]) / delta
        lo = Math.max(lo, Math.min(t1, t2))
        hi = Math.min(hi, Math.max(t1, t2))
      }
      if (lo <= hi) {
        issues.set(i.id, k)
        break
      }
    }
  }
  return issues
}
export function navigation(p: Project, radius = 225, height = 1800) {
  const rooms = p.rooms
    .map((r) => ({ r, loop: corners(p, r) }))
    .sort((a, b) => area(b.loop) - area(a.loop))
  const walls = p.walls.flatMap((w) => {
    const l = line(p, w),
      parts: { a: Point; b: Point; pad: number }[] = []
    let start = 0
    for (const o of holes(p, w)) {
      if (o.kind === 'window' || o.sill || o.h - 50 < height || (o.kind === 'door' && !o.open)) continue
      parts.push({ a: l.point(start), b: l.point(o.at - o.w / 2 + 40), pad: w.t / 2 })
      start = o.at + o.w / 2 - 40
      if (o.kind === 'door') {
        const { hinge, tip } = doorLeaf(p, w, o)
        parts.push({ a: hinge, b: tip, pad: 24 })
      }
    }
    parts.push({ a: l.point(start), b: l.b, pad: w.t / 2 })
    return parts
  })
  const solid = p.items.filter((i) => i.e < height && i.e + i.h > 25 && i.model !== 'rug')
  const free = (q: Point) => {
    if (!rooms.some((r) => inside(r.loop, q))) return false
    for (const s of walls) if (segmentDistance(q, s.a, s.b) < radius + s.pad) return false
    for (const i of solid) {
      const d = local(i, q)
      if (
        Math.hypot(Math.max(0, Math.abs(d.x) - i.w / 2), Math.max(0, Math.abs(d.y) - i.d / 2)) < radius
      )
        return false
    }
    return true
  }
  function spawn(id: string) {
    const item = p.items.find((i) => i.id === id)
    const preferred = rooms.find((r) => r.r.id === id || (item && inside(r.loop, item)))
    for (const room of preferred ? [preferred, ...rooms] : rooms) {
      const xs = room.loop.map((v) => v.x),
        ys = room.loop.map((v) => v.y)
      const left = Math.min(...xs),
        right = Math.max(...xs),
        top = Math.min(...ys),
        bottom = Math.max(...ys)
      for (let row = 1; row < 20; row++)
        for (let col = 0; col < 19; col++) {
          const q = {
            x: (left + right) / 2 + (Math.ceil(col / 2) * (col % 2 ? 1 : -1) * (right - left)) / 20,
            y: bottom - (row * (bottom - top)) / 20,
          }
          if (inside(room.loop, q) && free(q)) return q
        }
    }
  }
  return { free, spawn }
}
