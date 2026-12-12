import { uid, type Point, type Project, type Room, type Vertex, type Wall } from '@dar/domain'
import { area, distance, holes, line, same, split, thickness, vertex } from './index'

export const cross = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
const within = (n: number, a: number, b: number) => n >= Math.min(a, b) && n <= Math.max(a, b)
function contains(a: Point, b: Point, q: Point) {
  return within(q.x, a.x, b.x) && within(q.y, a.y, b.y)
}
export function intersection(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const ac = cross(a, b, c),
    ad = cross(a, b, d),
    ca = cross(c, d, a),
    cb = cross(c, d, b)
  if (Math.abs(ac - ad) < 1e-8) {
    if (Math.abs(ac) > 1e-8) return
    const shared = [a, b, c, d].filter((q) => contains(a, b, q) && contains(c, d, q))
    if (shared.some((q) => !same(shared[0], q))) throw Error('Wall segments cannot overlap')
    return shared[0]
  }
  if (ac * ad > 0 || ca * cb > 0) return
  const t = ca / (ca - cb)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}
export function inside(loop: Point[], q: Point) {
  let inside = false
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i],
      b = loop[(i + 1) % loop.length]
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x)
      inside = !inside
  }
  return inside
}
export function assertPlanar(p: Project) {
  const lines = p.walls.map((w) => line(p, w))
  for (let i = 0; i < lines.length; i++) {
    const { a, b, len } = lines[i]
    if (len < 10) throw Error('Walls must be at least 10 mm long')
    for (let j = 0; j < i; j++) {
      const { a: c, b: d } = lines[j]
      if (
        Math.min(a.x, b.x) > Math.max(c.x, d.x) ||
        Math.min(c.x, d.x) > Math.max(a.x, b.x) ||
        Math.min(a.y, b.y) > Math.max(c.y, d.y) ||
        Math.min(c.y, d.y) > Math.max(a.y, b.y)
      )
        continue
      if (intersection(a, b, c, d) && ![a.id, b.id].some((id) => id === c.id || id === d.id))
        throw Error('Connect intersecting walls at a shared vertex')
    }
  }
}
export function assertInterior(pts: (Point & { edgeIndex: number; step: boolean })[], outer: Point[]) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length],
      u = outer[a.edgeIndex],
      v = outer[(a.edgeIndex + 1) % outer.length]
    if (!inside(outer, a) || (!a.step && (b.x - a.x) * (v.x - u.x) + (b.y - a.y) * (v.y - u.y) < 0.001))
      throw Error('Wall thickness leaves no clear interior')
    for (let j = i + 2; j < pts.length; j++) {
      if (!i && j === pts.length - 1) continue
      if (intersection(a, b, pts[j], pts[(j + 1) % pts.length])) throw Error('Interior boundaries cross')
    }
  }
}
// Find all bridges first so peninsulas and unfinished strokes cannot become room boundaries.
function adjacency(p: Project) {
  const neighbors = new Map(p.vertices.map((v) => [v.id, [] as string[]]))
  for (const w of p.walls) {
    neighbors.get(w.a)!.push(w.b)
    neighbors.get(w.b)!.push(w.a)
  }
  const times = new Map<string, number>(),
    low = new Map<string, number>(),
    bridges: [string, string][] = []
  function visit(a: string, parent?: string) {
    const t = times.size
    times.set(a, t)
    low.set(a, t)
    for (const b of neighbors.get(a)!) {
      if (parent === b) continue
      if (times.has(b)) low.set(a, Math.min(low.get(a)!, times.get(b)!))
      else {
        visit(b, a)
        low.set(a, Math.min(low.get(a)!, low.get(b)!))
        if (low.get(b)! > t) bridges.push([a, b])
      }
    }
  }
  for (const a of neighbors.keys()) if (!times.has(a)) visit(a)
  for (const [a, b] of bridges) {
    neighbors.set(
      a,
      neighbors.get(a)!.filter((v) => v !== b),
    )
    neighbors.set(
      b,
      neighbors.get(b)!.filter((v) => v !== a),
    )
  }
  return neighbors
}
export function faces(p: Project) {
  const graph = adjacency(p),
    points = new Map(p.vertices.map((v) => [v.id, v]))
  for (const [key, list] of graph) {
    const a = points.get(key)!
    const angle = (id: string) => Math.atan2(points.get(id)!.y - a.y, points.get(id)!.x - a.x)
    list.sort((b, c) => angle(b) - angle(c))
  }
  const seen = new Set<string>(),
    loops: string[][] = []
  for (const [start, list] of graph)
    for (const next of list) {
      let a = start,
        b = next
      const loop: string[] = []
      while (!seen.has(a + '/' + b)) {
        seen.add(a + '/' + b)
        loop.push(a)
        const options = graph.get(b)!
        const target = options[(options.indexOf(a) + options.length - 1) % options.length]
        a = b
        b = target
      }
      if (loop.length >= 3 && area(loop.map((id) => points.get(id)!)) > 0) loops.push(loop)
    }
  const polygons = loops.map((loop) => loop.map((id) => points.get(id)!))
  for (const poly of polygons)
    for (const other of polygons) {
      if (poly !== other && other.every((v) => !poly.includes(v)) && inside(poly, other[0]))
        throw Error('Nested room islands are unsupported')
    }
  return loops
}
export function refreshRooms(p: Project) {
  const remaining = new Set(p.rooms)
  const next: Room[] = []
  const loops = faces(p).sort((a, b) => b.length - a.length)
  const matches = loops
    .flatMap((loop) =>
      p.rooms.map((r) => ({ loop, r, count: loop.filter((id) => r.loop.includes(id)).length })),
    )
    .sort((a, b) => b.count - a.count)
  const matched = new Map<string[], Room>()
  for (const { loop, r, count } of matches)
    if (count >= 2 && !matched.has(loop) && remaining.has(r)) {
      matched.set(loop, r)
      remaining.delete(r)
    }
  for (const loop of loops) {
    const r = matched.get(loop)
    next.push(
      r
        ? { ...r, loop }
        : {
            id: uid(),
            name:
              'Room ' +
              (p.rooms.length + 1 + next.filter((r) => !p.rooms.some((old) => old.id === r.id)).length),
            floor: 'Oak',
            ceiling: '#fffaf0',
            loop,
          },
    )
  }
  p.rooms = next
}
export function addWall(p: Project, start: Point, end: Point) {
  if (distance(start, end) < 10) throw Error('Choose a different endpoint')
  // Resolve rounded snaps on an oblique host before calculating crossings.
  for (const q of [start, end]) {
    for (const w of [...p.walls]) {
      const l = line(p, w),
        at = l.project(q)
      if (at > 0 && at < l.len && !same(l.a, q) && !same(l.b, q) && distance(q, l.point(at)) <= 0.71) {
        split(p, w, q, 0.71)
        break
      }
    }
  }
  const points = [start, end]
  for (const w of [...p.walls]) {
    const { a, b } = line(p, w)
    const hit = intersection(a, b, start, end)
    if (!hit) continue
    const q = { x: Math.round(hit.x), y: Math.round(hit.y) }
    if (!same(a, q) && !same(b, q)) split(p, w, q, 0.71)
    if (!points.some((v) => same(v, q))) points.push(q)
  }
  points.sort((a, b) => distance(start, a) - distance(start, b))
  let id = ''
  for (let i = 1; i < points.length; i++) {
    id = uid()
    p.walls.push({
      id,
      a: vertex(p, points[i - 1]),
      b: vertex(p, points[i]),
      t: thickness,
      e: 0,
      h: 2800,
      left: '#ecddc9',
      right: '#f4e5d1',
    })
  }
  refreshRooms(p)
  return id
}
export function deleteWall(p: Project, id: string) {
  if (p.openings.some((o) => o.wall === id)) throw Error('Remove attached openings first')
  p.walls = p.walls.filter((w) => w.id !== id)
  p.vertices = p.vertices.filter((v) => p.walls.some((w) => w.a === v.id || w.b === v.id))
  refreshRooms(p)
}
export function reverse(p: Project, w: Wall) {
  const length = line(p, w).len
  for (const o of holes(p, w)) {
    o.at = Math.round(length - o.at)
    o.flip = !o.flip
    o.hingeEnd = !o.hingeEnd
  }
  const { a, b, left, right } = w
  Object.assign(w, { a: b, b: a, left: right, right: left })
}
export function moveVertex(p: Project, id: string, point: Point) {
  const v = p.vertices.find((q) => q.id === id)!
  const other = p.vertices.find((q) => q.id !== id && same(q, point))
  if (other) {
    for (const w of p.walls) {
      if (w.a === id) w.a = other.id
      if (w.b === id) w.b = other.id
    }
    p.vertices = p.vertices.filter((q) => q.id !== id)
  } else Object.assign(v, { x: point.x, y: point.y })
  assertPlanar(p)
  refreshRooms(p)
}
export function join(p: Project, v: Vertex) {
  const walls = p.walls.filter((w) => w.a === v.id || w.b === v.id)
  if (walls.length !== 2) throw Error('Join requires exactly two segments')
  const [a, b] = walls
  if (a.a === v.id) reverse(p, a)
  if (b.b === v.id) reverse(p, b)
  const first = line(p, a),
    last = line(p, b)
  if (
    Math.abs(cross(first.a, v, last.b)) > 0.001 ||
    a.h !== b.h ||
    a.t !== b.t ||
    a.e !== b.e ||
    a.left !== b.left ||
    a.right !== b.right
  )
    throw Error('Join requires matching collinear walls')
  for (const o of holes(p, b)) {
    o.wall = a.id
    o.at += Math.round(first.len)
  }
  a.b = b.b
  p.walls = p.walls.filter((w) => w.id !== b.id)
  p.vertices = p.vertices.filter((q) => q.id !== v.id)
  refreshRooms(p)
  return a.id
}
export function perimeter(pts: Point[]) {
  return pts.reduce((sum, a, i) => sum + distance(a, pts[(i + 1) % pts.length]), 0)
}
export function resizeWall(p: Project, w: Wall, length: number, angle: number) {
  const { a } = line(p, w)
  moveVertex(p, w.b, {
    x: Math.round(a.x + Math.cos(angle) * length),
    y: Math.round(a.y + Math.sin(angle) * length),
  })
}

export function roomAnchor(points: Point[]) {
  const xs = points.map((q) => q.x),
    ys = points.map((q) => q.y)
  const left = Math.min(...xs),
    top = Math.min(...ys),
    w = Math.max(...xs) - left,
    h = Math.max(...ys) - top
  const center = { x: left + w / 2, y: top + h / 2 }
  if (Math.abs(area(points) - w * h) < 0.001) return center
  let best = points[0],
    max = 0
  for (let i = 1; i < 16; i++)
    for (let j = 1; j < 16; j++) {
      const q = { x: left + (i * w) / 16, y: top + (j * h) / 16 }
      if (!inside(points, q)) continue
      let radius = Infinity
      for (let k = 0; k < points.length; k++) {
        const a = points[k],
          b = points[(k + 1) % points.length],
          dx = b.x - a.x,
          dy = b.y - a.y
        const t = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy)))
        radius = Math.min(radius, Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy))
      }
      if (radius > max) {
        best = q
        max = radius
      }
    }
  return best
}
