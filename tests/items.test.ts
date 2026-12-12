import { test, expect } from 'vitest'
import { empty, uid } from '@dar/domain'
import { make } from '@dar/furniture'
import { penetration, surfaceHeight } from '@dar/spatial-analysis/footprints'
import { cloneItems, transform } from '@dar/editor-core/items'
test('rotated footprints distinguish separation, contact and height', () => {
  const a = make('desk', 0, 0),
    b = make('desk', 0, 700)
  expect(penetration(a, b)).toBe(0)
  b.angle = 45
  expect(penetration(a, b)).toBeGreaterThan(0)
  b.e = a.h
  expect(penetration(a, b)).toBe(0)
  expect(penetration(a, make('rug', 0, 0))).toBe(0)
})
test('surface placement accounts for the whole object and orientation', () => {
  const table = make('desk', 0, 0, 90, 400),
    lamp = make('lamp', 0, 200)
  expect(surfaceHeight(lamp, [table])).toBe(table.h + 400)
  lamp.x = 320
  expect(surfaceHeight(lamp, [table])).toBe(0)
})
test('group translation, rotation, locks and copies are independent', () => {
  const p = empty(),
    a = make('seat', 100, 100),
    b = make('seat', 800, 100)
  a.group = b.group = uid()
  p.items = [a, b]
  transform(p, a.id, { x: 200, angle: 90 })
  expect(b).toMatchObject({ x: 200, y: 800, angle: 90 })
  cloneItems(p, [a, b])
  expect(p.items[2].group).not.toBe(a.group)
  transform(p, a.id, { locked: true })
  expect(() => transform(p, b.id, { x: 900 })).toThrow()
})
