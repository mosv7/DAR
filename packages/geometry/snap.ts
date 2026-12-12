import { type Point, type Project } from '@dar/domain'
import { distance, line } from './index'
type Candidate = Point & {
  kind: 'Endpoint' | 'Midpoint' | 'Wall' | 'Grid' | 'Angle' | 'Free' | 'Parallel' | 'Perpendicular'
}
const round = (q: Point, step = 1) => ({
  x: Math.round(q.x / step) * step,
  y: Math.round(q.y / step) * step,
})
export function spatialIndex(p: Project) {
  const cells = new Map<string, Candidate[]>()
  const bucket = (n: number) => Math.floor(n / 1000)
  function add(q: Point, kind: Candidate['kind']) {
    const key = bucket(q.x) + ',' + bucket(q.y)
    const cell = cells.get(key) ?? []
    cell.push({ ...round(q), kind })
    cells.set(key, cell)
  }
  p.vertices.forEach((v) => add(v, 'Endpoint'))
  const lines = p.walls.map((w) => line(p, w))
  lines.forEach((l) => add(l.point(l.len / 2), 'Midpoint'))
  return function snap(q: Point, radius: number, start?: Point, alt = false, shift = false): Candidate {
    if (alt) return { ...round(q), kind: 'Free' }
    const candidates: Candidate[] = []
    for (let i = bucket(q.x - radius); i <= bucket(q.x + radius); i++)
      for (let j = bucket(q.y - radius); j <= bucket(q.y + radius); j++)
        candidates.push(...(cells.get(i + ',' + j) ?? []))
    const best = candidates
      .filter((v) => distance(v, q) <= radius)
      .sort((a, b) => distance(a, q) - distance(b, q))[0]
    if (best) return best
    const onWall = lines
      .map((l) => l.point(Math.min(l.len, Math.max(0, l.project(q)))))
      .filter((v) => distance(v, q) <= radius)
      .sort((a, b) => distance(a, q) - distance(b, q))[0]
    if (onWall) return { ...round(onWall), kind: 'Wall' }
    if (start) {
      const angle = Math.atan2(q.y - start.y, q.x - start.x),
        step = Math.PI / (shift ? 2 : 4),
        a = Math.round(angle / step) * step
      if (shift || Math.abs(angle - a) < 0.065) {
        const len = Math.round(distance(start, q) / 50) * 50
        return {
          ...round({ x: start.x + Math.cos(a) * len, y: start.y + Math.sin(a) * len }),
          kind: 'Angle',
        }
      }
      const directions = lines
        .map((l) => l.angle)
        .flatMap((a) => [a, a + Math.PI / 2])
        .map((a, i) => ({ a, i, error: Math.abs(Math.sin(angle - a)) }))
        .sort((a, b) => a.error - b.error)
      const closest = directions[0]
      if (closest?.error < 0.04) {
        const dx = Math.cos(closest.a),
          dy = Math.sin(closest.a),
          len = (q.x - start.x) * dx + (q.y - start.y) * dy
        return {
          ...round({ x: start.x + dx * len, y: start.y + dy * len }),
          kind: closest.i % 2 ? 'Perpendicular' : 'Parallel',
        }
      }
    }
    return { ...round(q, 50), kind: 'Grid' }
  }
}
