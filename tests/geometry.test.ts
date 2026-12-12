import { test, expect } from 'vitest'
import { empty } from '@dar/domain'
import { garden } from '@dar/editor-core/demo'
import { rectangle, net, addOpening, split, validate, blocks } from '@dar/geometry'
import fc from 'fast-check'
test('net area uses inside faces', () =>
  fc.assert(
    fc.property(fc.integer({ min: 500, max: 30000 }), fc.integer({ min: 500, max: 30000 }), (w, d) => {
      const p = empty(),
        r = rectangle(p, 0, 0, w, d)
      expect(net(validate(p), r)).toBeCloseTo((w * d) / 1e6, 8)
    }),
  ))
test('split retains attached openings and room area', () => {
  const p = empty(),
    r = rectangle(p, 0, 0, 4000, 5000)
  const door = addOpening(p, p.walls[0], 'door', 900),
    win = addOpening(p, p.walls[0], 'window', 3000)
  const w = split(p, p.walls[0], { x: 1800, y: 0 })
  expect(win.wall).toBe(w.id)
  expect(win.at).toBe(1200)
  expect(door.at).toBe(900)
  expect(net(validate(p), r)).toBe(20)
  expect(blocks(p, w)).toHaveLength(4)
  win.at = 100
  expect(() => validate(p)).toThrow(/Opening/)
})
test('demo uses normal validated rooms', () => {
  const p = garden()
  expect(p.rooms).toHaveLength(8)
  expect(p.rooms.reduce((s, r) => s + net(p, r), 0)).toBeGreaterThan(110)
})
