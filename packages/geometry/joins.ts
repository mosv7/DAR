import type { Project, Vertex, Wall, Point } from '@dar/domain'
import { line } from './index'
// Wall prisms terminate on the vertex. Only a reflex sector between
// successive incident rays can leave a gap outside their end faces.
export function junction(p: Project, v: Vertex, active: Wall[] = p.walls) {
  const rays = active
    .filter((w) => w.a === v.id || w.b === v.id)
    .map((w) => {
      const { dx, dy } = line(p, w),
        sign = w.a === v.id ? 1 : -1
      return { x: dx * sign, y: dy * sign, t: w.t / 2, angle: Math.atan2(dy * sign, dx * sign) }
    })
    .sort((a, b) => a.angle - b.angle)
  if (rays.length < 2) return []
  for (let i = 0; i < rays.length; i++) {
    const a = rays[i],
      b = rays[(i + 1) % rays.length],
      det = a.x * b.y - a.y * b.x
    if (det >= -1e-8) continue
    const first = { x: -a.y * a.t, y: a.x * a.t },
      last = { x: b.y * b.t, y: -b.x * b.t }
    const s = ((last.x - first.x) * b.y - (last.y - first.y) * b.x) / det
    const tip = { x: first.x + s * a.x, y: first.y + s * a.y }
    const result: Point[] = [{ x: 0, y: 0 }, first]
    if (Math.hypot(tip.x, tip.y) <= 4 * Math.max(a.t, b.t)) result.push(tip)
    result.push(last)
    return result.map((q) => ({ x: q.x + v.x, y: q.y + v.y }))
  }
  return []
}
