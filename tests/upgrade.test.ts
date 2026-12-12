import { test, expect } from 'vitest'
import { empty } from '@dar/domain'
import { rectangle, validate, ceilingPlane, addOpening, net } from '@dar/geometry'
import { make } from '@dar/furniture'
import { palette } from '@dar/materials/palette'
import { estimate } from '@dar/estimation'
import { delivery, stairFit, carried } from '@dar/spatial-analysis/delivery'
import { penetration, separation } from '@dar/spatial-analysis/footprints'
import { navigation } from '@dar/spatial-analysis/walking'
import { library } from '@dar/persistence'
import { hydrate } from '@dar/persistence/assets'
function plan() {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000)
  for (const w of p.walls) w.h = 3000
  return p
}
test('Slopes change headroom, true surface areas and wall paint', () => {
  const p = plan(),
    r = p.rooms[0]
  r.slope = { fall: 1600, axis: 'East' }
  validate(p)
  const plane = ceilingPlane(p, r)
  expect(plane.min).toBe(1400)
  expect(plane.at(p.vertices[0])).toBe(3000)
  expect(navigation(p).free({ x: 3600, y: 2000 })).toBe(false)
  expect(navigation(p).free({ x: 600, y: 2000 })).toBe(true)
  const amount = (name: string) => estimate(p).entries.find((e) => e.name === name)!.quantity
  expect(amount('Ceiling')).toBeCloseTo(net(p, r) * Math.hypot(1, 1600 / 4160))
  expect(amount('Wall paint')).toBeCloseTo(18 * 2.2)
  const door = addOpening(p, p.walls[0], 'door')
  door.h = 2200
  expect(amount('Wall paint')).toBeCloseTo(
    18 * 2.2 - (door.w * (2200 - (door.w * 1600) / 4160 / 8)) / 1e6,
  )
  r.slope.axis = 'West'
  expect(navigation(p).free({ x: 600, y: 2000 })).toBe(false)
  r.drop = 500
  r.slope.fall = 2500
  expect(() => validate(p)).toThrow(/above the floor/)
})
test('Opened leaf, jamb, postures and straight flight checks', () => {
  const p = plan(),
    door = addOpening(p, p.walls[0], 'door')
  const item = { ...make('desk', 2080, 3000), w: 880, d: 1000, h: 530 }
  expect(delivery(p, item, door.id)).toMatch(/exceeds/)
  const tilted = carried(item, 'On side')
  expect(delivery(p, tilted, door.id)).toMatch(/^Route/)
  expect(carried(item, 'On back')).toMatchObject({ d: 530, h: 1000 })
  expect(stairFit(tilted, 20, 600, 1800, 30, 1200).fits).toBe(true)
  expect(stairFit(tilted, 20, 600, 1300, 30, 1200).fits).toBe(false)
  expect(stairFit(tilted, 20, 600, 1800, 30, 1000).fits).toBe(false)
  expect(delivery(p, { ...item, w: 780 }, door.id)).toMatch(/^No route/)
})
test('Curved tables and rotated chaise leave space inside their bounding boxes', () => {
  const sofa = make('sofa', 0, 0, 90)
  const small = { ...make('seat', -610, -450), w: 120, d: 120 }
  expect(penetration(sofa, small)).toBe(0)
  expect(separation(sofa, small)).toBeGreaterThan(100)
  expect(penetration(sofa, { ...small, y: 820 })).toBeGreaterThan(0)
  const table = { ...make('dining', 0, 0), w: 1000, d: 1000 }
  expect(penetration(table, { ...small, x: 450, y: 450 })).toBe(0)
  expect(penetration(table, { ...small, x: 230, y: 230 })).toBeGreaterThan(0)
})
test('Local palette skips transparent samples and orders dominant colors', () => {
  expect(
    palette(new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255, 255, 0, 0, 255, 0, 255, 0, 0])),
  ).toEqual(['#ff0000', '#0000ff'])
  expect(() => palette(new Uint8ClampedArray(4))).toThrow(/visible/)
})
test('Invalid material slots on built-in models cannot be hydrated', async () => {
  const p = plan()
  p.items.push({
    ...make('desk', 0, 0),
    parts: [{ slot: 0, color: '#ffffff', metalness: 0, roughness: 1 }],
  })
  await expect(hydrate(p, library.models)).rejects.toThrow(/material slot/)
})
