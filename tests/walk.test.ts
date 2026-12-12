import { expect, test } from 'vitest'
import { empty } from '@dar/domain'
import { garden } from '@dar/editor-core/demo'
import { rectangle, addOpening } from '@dar/geometry'
import { make } from '@dar/furniture'
import { navigation, swingObstruction } from '@dar/spatial-analysis/walking'
test('walk through open doors and stop at solids', () => {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000)
  rectangle(p, 4160, 0, 4000, 5000)
  const w = p.walls[1],
    o = addOpening(p, w, 'door')
  const q = { x: 4160, y: 2580 }
  expect(navigation(p).free(q)).toBe(true)
  expect(navigation(p).free({ x: 4160, y: 3800 })).toBe(false)
  o.open = false
  expect(navigation(p).free(q)).toBe(false)
  const a = make('seat', 3800, 2400, 40)
  p.items.push(a)
  expect(navigation(p).free(a)).toBe(false)
  expect(swingObstruction(p, w, o).has(a.id)).toBe(true)
})
test('demo has a walkable spawn and unobstructed door sweeps', () => {
  const p = garden()
  const nav = navigation(p)
  expect(nav.free(nav.spawn(p.items[0].id)!)).toBe(true)
  const collisions = p.openings
    .filter((o) => o.kind === 'door')
    .flatMap((o) => {
      const w = p.walls.find((w) => w.id === o.wall)!
      return [...swingObstruction(p, w, o)].map(([id, angle]) => [
        p.items.find((i) => i.id === id)?.name,
        o.at,
        angle,
      ])
    })
  expect(collisions).toEqual([])
})
