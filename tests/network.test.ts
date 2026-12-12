import { expect, test } from 'vitest'
import { empty } from '@dar/domain'
import { line, addOpening, net, rectangle, split, validate } from '@dar/geometry'
import { addWall, deleteWall, moveVertex, join, reverse, resizeWall } from '@dar/geometry/network'
import { spatialIndex } from '@dar/geometry/snap'
test('closed L, divider, crossing, T junction and identity', () => {
  const p = empty()
  const pts = [
    [0, 0],
    [5000, 0],
    [5000, 2000],
    [3000, 2000],
    [3000, 4000],
    [0, 4000],
    [0, 0],
  ].map(([x, y]) => ({ x, y }))
  for (let i = 1; i < pts.length; i++) addWall(p, pts[i - 1], pts[i])
  expect(validate(p).rooms).toHaveLength(1)
  const r = p.rooms[0]
  expect(net(p, r)).toBeCloseTo(4.84 * 1.84 + 2.84 * 2)
  addWall(p, { x: 1500, y: 0 }, { x: 1500, y: 4000 })
  expect(validate(p).rooms).toHaveLength(2)
  expect(p.rooms.some((t) => t.id === r.id)).toBe(true)
  addWall(p, { x: 0, y: 1000 }, { x: 5000, y: 1000 })
  expect(validate(p).rooms).toHaveLength(4)
  expect(p.vertices.filter((v) => v.x === 1500 && v.y === 1000)).toHaveLength(1)
  expect(() => addWall(p, pts[0], pts[1])).toThrow(/overlap/)
})
test('reversing, splitting, joining and moving endpoints preserves openings', () => {
  const p = empty(),
    r = rectangle(p, 0, 0, 4000, 5000),
    w = p.walls[0]
  const o = addOpening(p, w, 'door', 950)
  reverse(p, w)
  expect(o.at).toBe(3210)
  expect(o.flip).toBe(true)
  split(p, w, { x: 2000, y: 0 })
  join(p, p.vertices.find((v) => v.x === 2000)!)
  expect(validate(p).rooms[0].id).toBe(r.id)
  expect(o.at).toBe(3210)
  moveVertex(p, w.b, { x: -200, y: 0 })
  expect(o.at).toBe(3210)
  expect(line(p, w).len).toBe(4360)
  resizeWall(p, w, 4560, Math.PI)
  validate(p)
  expect(() => deleteWall(p, w.id)).toThrow(/openings/)
  deleteWall(p, p.walls[1].id)
  expect(validate(p).rooms).toHaveLength(0)
})
test('snaps and rejects bad wall strokes and collapsed offsets', () => {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000)
  const snap = spatialIndex(p)
  expect(snap({ x: 2078, y: 5 }, 30).kind).toBe('Midpoint')
  expect(snap({ x: 5, y: 2 }, 30).kind).toBe('Endpoint')
  expect(snap({ x: 5, y: 2 }, 30, undefined, true).kind).toBe('Free')
  expect(() => addWall(p, { x: 0, y: 0 }, { x: 0, y: 0 })).toThrow()
  expect(() => addWall(p, { x: 100, y: 0 }, { x: 320, y: 0 })).toThrow()
  expect(() => moveVertex(p, p.walls[0].a, { x: 6000, y: 3000 })).toThrow()
})
