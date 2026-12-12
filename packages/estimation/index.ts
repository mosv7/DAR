import { type Project, type Budget } from '@dar/domain'
import { line, ceilingPlane, edge, holes, interior, net, distance } from '@dar/geometry'
// Mean of a linear height clipped to [0, limit], including partial openings.
function clipped(a: number, b: number, limit: number) {
  const integral = (x: number) => (x <= 0 ? 0 : x < limit ? (x * x) / 2 : limit * (x - limit / 2))
  return Math.abs(a - b) < 1e-6 ? Math.min(limit, Math.max(0, a)) : (integral(b) - integral(a)) / (b - a)
}
export const defaults: Budget = { budget: null, labor: null, additional: null, waste: 0, rates: {} }
export function estimate(p: Project) {
  const input = p.costs ?? defaults
  const measures: Record<string, number> = { 'Wall paint': 0, Ceiling: 0, Baseboard: 0 }
  for (const room of p.rooms) {
    const floor = room.floor + ' flooring'
    const area = net(p, room),
      poly = interior(p, room)
    measures[floor] = (measures[floor] ?? 0) + area
    if (room.outdoor) continue
    const plane = ceilingPlane(p, room)
    measures.Ceiling += area * plane.factor
    for (let i = 0; i < poly.length; i++) {
      const next = (i + 1) % poly.length
      const index = poly[i].edgeIndex
      const wall = edge(p, room.loop[index], room.loop[(index + 1) % room.loop.length])
      const len = distance(poly[i], poly[next])
      const openings = poly[i].step ? [] : holes(p, wall)
      const height = clipped(plane.at(poly[i]) - wall.e, plane.at(poly[next]) - wall.e, wall.h)
      const axis = line(p, wall)
      const gap = openings.reduce((s, o) => {
        const rise = (at: number) => plane.at(axis.point(at)) - wall.e - o.sill
        return s + o.w * clipped(rise(o.at - o.w / 2), rise(o.at + o.w / 2), o.h)
      }, 0)
      measures['Wall paint'] += Math.max(0, len * height - gap) / 1e6
      measures.Baseboard +=
        Math.max(0, len - openings.filter((o) => !o.sill).reduce((s, o) => s + o.w, 0)) / 1000
    }
  }
  const entries = Object.entries(measures)
    .filter(([, quantity]) => quantity > 0)
    .map(([name, quantity]) => {
      const rate = input.rates[name] ?? { price: null, coverage: 1 }
      const adjusted = quantity * (1 + input.waste / 100)
      const packs = Math.ceil(adjusted / rate.coverage - 1e-9)
      const cost = rate.price === null ? null : rate.price * packs
      const tiles = name === 'Tile flooring' ? Math.ceil(adjusted / 0.36 - 1e-9) : undefined
      return { name, quantity, packs, cost, tiles, rate, unit: name === 'Baseboard' ? 'm' : 'm²' }
    })
  const objects = p.items.map((i) => ({
    name: i.name,
    total: i.price === null ? null : i.price * (i.quantity ?? 1),
  }))
  const furniture = objects.reduce((s, i) => s + (i.total ?? 0), 0)
  const known =
    entries.reduce((s, m) => s + (m.cost ?? 0), 0) +
    furniture +
    (input.labor ?? 0) +
    (input.additional ?? 0)
  const unknown = [
    ...entries.map((m) => m.cost),
    ...objects.map((i) => i.total),
    input.labor,
    input.additional,
  ].filter((v) => v === null).length
  return {
    entries,
    furniture,
    known,
    unknown,
    remaining: input.budget === null ? null : input.budget - known,
  }
}
export function csv(rows: (string | number | null)[][]) {
  return new Blob(
    [
      '\ufeff',
      rows
        .map((row) =>
          row
            .map(
              (c) =>
                '"' +
                String(c ?? 'Unknown')
                  .replace(/^[=+@\-\t\r]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(','),
        )
        .join('\r\n'),
    ],
    { type: 'text/csv' },
  )
}
