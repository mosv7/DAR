import { type Project, type Budget } from '@dar/domain'
import { edge, holes, interior, net, distance } from '@dar/geometry'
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
    measures.Ceiling += area
    const ceiling =
      Math.max(
        ...room.loop.map((v, j) => {
          const w = edge(p, v, room.loop[(j + 1) % room.loop.length])
          return w.h + w.e
        }),
      ) - (room.drop ?? 0)
    for (let i = 0; i < poly.length; i++) {
      const next = (i + 1) % poly.length
      const index = poly[i].edgeIndex
      const wall = edge(p, room.loop[index], room.loop[(index + 1) % room.loop.length])
      const len = distance(poly[i], poly[next])
      const openings = poly[i].step ? [] : holes(p, wall)
      const height = Math.min(wall.h, Math.max(0, ceiling - wall.e))
      const gap = openings.reduce((s, o) => s + o.w * Math.max(0, Math.min(o.h, height - o.sill)), 0)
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
