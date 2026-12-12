import { assertInterior, assertPlanar, faces } from './network'
import { schema, uid, type Point, type Wall, type Opening, type Room, type Project } from '@dar/domain'
export const thickness = 160
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const same = (a: Point, b: Point) => distance(a, b) < 0.001
export function bounds(pts: Point[]) {
  if (!pts.length) return { x: 0, y: 0, w: 6000, d: 6000 }
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y),
    x = Math.min(...xs),
    y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y }
}
export function ceilingPlane(p: Project, r: Room) {
  const b = bounds(corners(p, r))
  const high =
    Math.max(
      ...r.loop.map((v, i) => {
        const w = edge(p, v, r.loop[(i + 1) % r.loop.length])
        return w.e + w.h
      }),
    ) - (r.drop ?? 0)
  const { axis, fall } = r.slope ?? { axis: 'East', fall: 0 }
  const horizontal = axis === 'East' || axis === 'West'
  const span = Math.max(1, horizontal ? b.w : b.d)
  const gradient = fall / span
  function at(q: Point) {
    const dist = horizontal ? q.x - b.x : q.y - b.y
    return high - gradient * (axis === 'East' || axis === 'South' ? dist : span - dist)
  }
  return { at, min: high - fall, high, gradient, factor: Math.hypot(1, gradient) }
}
export function line(p: Project, w: Wall) {
  const a = p.vertices.find((v) => v.id === w.a),
    b = p.vertices.find((v) => v.id === w.b)
  if (!a || !b || same(a, b)) throw Error('Wall needs two distinct endpoints')
  const len = distance(a, b),
    dx = (b.x - a.x) / len,
    dy = (b.y - a.y) / len
  return {
    a,
    b,
    len,
    dx,
    dy,
    angle: Math.atan2(dy, dx),
    point: (s: number) => ({ x: a.x + dx * s, y: a.y + dy * s }),
    project: (q: Point) => (q.x - a.x) * dx + (q.y - a.y) * dy,
  }
}
export function edge(p: Project, a: string, b: string) {
  const w = p.walls.find((w) => (w.a === a && w.b === b) || (w.b === a && w.a === b))
  if (!w) throw Error('Missing room boundary')
  return w
}
export function corners(p: Project, r: Room) {
  return r.loop.map((id) => p.vertices.find((v) => v.id === id)!)
}
export const area = (points: Point[]) =>
  points.reduce((s, a, i) => {
    const b = points[(i + 1) % points.length]
    return s + a.x * b.y - a.y * b.x
  }, 0) / 2
export function interior(p: Project, r: Room) {
  const pts = corners(p, r)
  const lines = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length],
      t = edge(p, a.id, b.id).t / 2,
      l = distance(a, b),
      dx = (b.x - a.x) / l,
      dy = (b.y - a.y) / l
    return { x: a.x - dy * t, y: a.y + dx * t, dx, dy, t }
  })
  return lines.flatMap((q, i) => {
    const prev = lines[(i + lines.length - 1) % lines.length],
      det = q.dx * prev.dy - q.dy * prev.dx
    if (Math.abs(det) < 1e-8) {
      const next = { x: q.x, y: q.y, edgeIndex: i, step: false }
      return prev.t === q.t
        ? [next]
        : [
            { x: pts[i].x - prev.dy * prev.t, y: pts[i].y + prev.dx * prev.t, edgeIndex: i, step: true },
            next,
          ]
    }
    const s = ((prev.x - q.x) * prev.dy - (prev.y - q.y) * prev.dx) / det
    return [{ x: q.x + q.dx * s, y: q.y + q.dy * s, edgeIndex: i, step: false }]
  })
}
export const net = (p: Project, r: Room) => area(interior(p, r)) / 1e6
export function validate(p: Project) {
  const parsed = schema.safeParse(p)
  if (!parsed.success) throw Error('Invalid project field ' + parsed.error.issues[0].path.join('.'))
  const ids = [
    p.id,
    p.level,
    ...[...p.vertices, ...p.walls, ...p.openings, ...p.rooms, ...p.items, ...(p.cameras ?? [])].map(
      (v) => v.id,
    ),
  ]
  if (new Set(ids).size !== ids.length) throw Error('Duplicate identifiers')
  if (p.rooms.reduce((sum, r) => sum + r.loop.length, 0) > p.walls.length * 2)
    throw Error('Excessive room boundaries')
  if (new Set(p.vertices.map((v) => v.x + ',' + v.y)).size !== p.vertices.length)
    throw Error('Vertices must be shared')
  for (const o of p.openings) if (!p.walls.some((w) => w.id === o.wall)) throw Error('Missing host wall')
  const edges = new Set<string>()
  for (const w of p.walls) {
    const k = [w.a, w.b].sort().join('|')
    if (edges.has(k)) throw Error('Duplicate wall')
    edges.add(k)
    const { len } = line(p, w)
    let end = w.t / 2
    for (const o of holes(p, w)) {
      const s = o.at - o.w / 2
      if (
        s < end + 30 ||
        s + o.w > len - w.t / 2 - 30 ||
        o.sill + o.h > w.h ||
        o.w < 200 ||
        o.h < 200 ||
        (o.kind !== 'window' && o.sill)
      )
        throw Error('Opening overlaps another opening or is too close to a wall edge')
      end = s + o.w
    }
  }
  assertPlanar(p)
  const loopKey = (loop: string[]) => JSON.stringify([...loop].sort())
  const actual = new Set(faces(p).map(loopKey))
  if (p.rooms.length !== actual.size) throw Error('Room count does not match the wall network')
  for (const r of p.rooms) {
    if (!actual.delete(loopKey(r.loop))) throw Error('Invalid room boundary')
    if (ceilingPlane(p, r).min <= 0) throw Error('Ceiling must be above the floor')
    assertInterior(interior(p, r), corners(p, r))
    if (new Set(r.loop).size !== r.loop.length || net(p, r) <= 0) throw Error('Invalid room polygon')
  }
  return p
}
export const holes = (p: Project, w: Wall) =>
  p.openings.filter((o) => o.wall === w.id).sort((a, b) => a.at - b.at)
export function vertex(p: Project, q: Point) {
  const existing = p.vertices.find((v) => same(v, q))
  if (existing) return existing.id
  const id = uid()
  p.vertices.push({ id, x: q.x, y: q.y })
  return id
}
export function split(p: Project, w: Wall, q: Point, tolerance = 0.001) {
  const l = line(p, w),
    s = l.project(q)
  if (s <= 0 || s >= l.len || distance(q, l.point(s)) > tolerance)
    throw Error('Split must be inside the wall')
  const id = vertex(p, q),
    next = { ...w, id: uid(), a: id }
  for (const o of holes(p, w)) {
    if (Math.abs(o.at - s) < o.w / 2 + w.t / 2 + 30) throw Error('Cannot split through an opening')
    if (o.at > s) {
      o.wall = next.id
      o.at = Math.round(o.at - s)
    }
  }
  for (const r of p.rooms) {
    const i = r.loop.findIndex((a, i) => {
      const b = r.loop[(i + 1) % r.loop.length]
      return (a === w.a && b === w.b) || (a === w.b && b === w.a)
    })
    if (i >= 0) r.loop.splice(i + 1, 0, id)
  }
  w.b = id
  p.walls.push(next)
  return next
}
export function rectangle(
  p: Project,
  x: number,
  y: number,
  width: number,
  depth: number,
  name = 'Room ' + (p.rooms.length + 1),
  floor = 'Oak',
) {
  if (Math.min(width, depth) < 300) throw Error('Room must be at least 300 mm on each side')
  const w = width + thickness,
    d = depth + thickness
  for (const r of p.rooms) {
    const b = bounds(corners(p, r))
    if (x < b.x + b.w && x + w > b.x && y < b.y + b.d && y + d > b.y)
      throw Error('Rooms overlap. Align their wall centerlines to share a wall.')
  }
  const pts = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + d },
    { x, y: y + d },
  ]
  for (const q of pts)
    for (const wall of [...p.walls]) {
      const l = line(p, wall)
      if (
        !same(q, l.a) &&
        !same(q, l.b) &&
        Math.abs(distance(q, l.a) + distance(q, l.b) - l.len) < 0.00001
      )
        split(p, wall, q)
    }
  pts.forEach((q) => vertex(p, q))
  const loop = pts.flatMap((a, i) => {
    const b = pts[(i + 1) % 4]
    return p.vertices
      .filter((v) => !same(v, b) && Math.abs(distance(a, v) + distance(v, b) - distance(a, b)) < 0.00001)
      .sort((v, u) => distance(a, v) - distance(a, u))
      .map((v) => v.id)
  })
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length]
    if (!p.walls.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a)))
      p.walls.push({ a, b, id: uid(), t: thickness, h: 2800, e: 0, left: '#ecddc9', right: '#f4e5d1' })
  })
  const room = { id: uid(), loop, name, floor, ceiling: '#fffaf0' }
  p.rooms.push(room)
  return room
}
export function addOpening(
  p: Project,
  w: Wall,
  kind: Opening['kind'],
  at = Math.round(line(p, w).len / 2),
  width = kind === 'window' ? 1500 : 900,
) {
  const o = {
    id: uid(),
    wall: w.id,
    kind,
    at,
    w: width,
    h: kind === 'window' ? 1500 : 2150,
    sill: kind === 'window' ? 800 : 0,
    flip: false,
    open: true,
  }
  p.openings.push(o)
  return o
}
export function blocks(p: Project, w: Wall, height = w.h) {
  const { len } = line(p, w),
    parts: { start: number; end: number; bottom: number; top: number }[] = []
  function add(start: number, end: number, bottom = 0, top = height) {
    if (top > bottom && end > start) parts.push({ start, end, bottom, top })
  }
  let last = 0
  for (const o of holes(p, w)) {
    const s = o.at - o.w / 2
    add(last, s)
    last = s + o.w
    add(s, last, 0, Math.min(height, o.sill))
    add(s, last, o.sill + o.h)
  }
  add(last, len)
  return parts
}
