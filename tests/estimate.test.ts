import { expect, test } from 'vitest'
import { empty } from '@dar/domain'
import { rectangle, addOpening } from '@dar/geometry'
import { make } from '@dar/furniture'
import { estimate, defaults } from '@dar/estimation'
test('paint subtracts openings, waste rounds up, missing prices stay visible', () => {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000, 'Room', 'Tile')
  addOpening(p, p.walls[0], 'door')
  addOpening(p, p.walls[1], 'window')
  p.items.push({ ...make('seat', 1000, 1000), quantity: 4, price: 200 })
  p.costs = {
    ...defaults,
    budget: 20000,
    waste: 10,
    labor: 500,
    additional: 0,
    rates: { 'Tile flooring': { coverage: 2, price: 125 } },
  }
  const result = estimate(p)
  expect(result.entries.find((m) => m.name === 'Wall paint')!.quantity).toBeCloseTo(
    18 * 2.8 - 0.9 * 2.15 - 1.5 * 1.5,
  )
  expect(result.entries.find((m) => m.name === 'Baseboard')!.quantity).toBeCloseTo(17.1)
  expect(result.entries.find((m) => m.name === 'Tile flooring')).toMatchObject({
    quantity: 20,
    packs: 11,
    tiles: 62,
    cost: 1375,
  })
  expect(result).toMatchObject({ furniture: 800, known: 2675, unknown: 3, remaining: 17325 })
})
