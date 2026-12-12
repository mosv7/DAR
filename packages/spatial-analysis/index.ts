import { rad, type Item, type Project, type Point } from '@dar/domain'
import { line, blocks } from '@dar/geometry'
// Clip solid wall centerlines to each side of the rectangular footprint.
export function gaps(p: Project, i: Item) {
  return [0, 90, 180, 270].map((a, index) => {
    const r = rad(i.angle + a),
      c = Math.cos(r),
      s = Math.sin(r)
    const width = (index % 2 ? i.d : i.w) / 2,
      depth = (index % 2 ? i.w : i.d) / 2
    function local(q: Point) {
      return { x: (q.x - i.x) * c + (q.y - i.y) * s, y: (q.x - i.x) * s - (q.y - i.y) * c }
    }
    let nearest = Infinity
    for (const wall of p.walls) {
      const l = line(p, wall)
      for (const part of blocks(p, wall)) {
        if (part.top + wall.e <= i.e || part.bottom + wall.e >= i.e + i.h) continue
        const a = local(l.point(part.start)),
          b = local(l.point(part.end))
        if (a.x > b.x) {
          const t = { ...a }
          Object.assign(a, b)
          Object.assign(b, t)
        }
        if (b.x < -width || a.x > width) continue
        const dx = b.x - a.x,
          dy = b.y - a.y
        const lo = dx < 1e-6 ? a.y : a.y + Math.max(0, (-width - a.x) / dx) * dy
        const hi = dx < 1e-6 ? b.y : a.y + Math.min(1, (width - a.x) / dx) * dy
        if (Math.max(lo, hi) < 0) continue
        nearest = Math.min(nearest, Math.max(0, Math.min(lo, hi) - depth - wall.t / 2))
      }
    }
    return Number.isFinite(nearest) ? Math.round(nearest) : null
  })
}
