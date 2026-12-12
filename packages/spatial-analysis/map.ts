import type { Project } from '@dar/domain'
import { bounds, corners, distance, line } from '@dar/geometry'
import { inside } from '@dar/geometry/network'
import { navigation } from './walking'
export function entries(p: Project) {
  return p.openings.filter(
    (o) =>
      o.kind === 'door' &&
      p.rooms.filter((r) => {
        const w = p.walls.find((w) => w.id === o.wall)!
        return r.loop.includes(w.a) && r.loop.includes(w.b)
      }).length === 1,
  )
}
export function analyze(p: Project, diameter: number, entryId?: string) {
  const b = bounds(p.vertices),
    step = 100,
    cols = Math.ceil(b.w / step),
    rows = Math.ceil(b.d / step)
  const cell = (idx: number) => ({
    x: b.x + ((idx % cols) + 0.5) * step,
    y: b.y + (Math.floor(idx / cols) + 0.5) * step,
  })
  const entry = entries(p).find((o) => o.id === entryId) ?? entries(p)[0]
  const door = entry && line(p, p.walls.find((w) => w.id === entry.wall)!).point(entry.at)
  if (!rows || !cols || rows * cols > 100000 || rows * cols * (p.walls.length + p.items.length) > 8e6)
    return null
  const walk = navigation(p, diameter / 2)
  const origin = door ?? walk.spawn('')
  const states = new Uint8Array(rows * cols)
  let start = -1,
    near = Infinity
  for (let idx = 0; idx < states.length; idx++) {
    const q = cell(idx)
    if (!walk.free(q)) continue
    states[idx] = 1
    if (!origin || (entry && !entry.open)) continue
    const delta = distance(q, origin)
    if (delta < near && (!door || delta < step * 1.5)) {
      near = delta
      start = idx
    }
  }
  const queue: number[] = []
  if (start >= 0) {
    queue.push(start)
    states[start] = 2
  }
  for (let i = 0; i < queue.length; i++) {
    const idx = queue[i]
    const next = [idx + cols, idx - cols]
    if (idx % cols) next.push(idx - 1)
    if (idx % cols < cols - 1) next.push(idx + 1)
    for (const n of next)
      if (states[n] === 1) {
        states[n] = 2
        queue.push(n)
      }
  }
  const rooms = p.rooms.map((r) => {
    const points = corners(p, r)
    return { name: r.name, reached: queue.some((idx) => inside(points, cell(idx))) }
  })
  const runs = [1, 2].map((s) => {
    const parts = []
    for (let i = 0; i < states.length; i++) {
      if (states[i] !== s) continue
      const a = cell(i)
      let count = 1
      while ((i + 1) % cols && states[i + 1] === s) {
        i++
        count++
      }
      parts.push(
        'M' +
          (a.x - step / 2) +
          ' ' +
          (a.y - step / 2) +
          'h' +
          count * step +
          'v' +
          step +
          'h-' +
          count * step +
          'Z',
      )
    }
    return parts.join('')
  })
  return { rooms, runs, area: (queue.length * step ** 2) / 1e6, entry, origin, blocked: start < 0 }
}
