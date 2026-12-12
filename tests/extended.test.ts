import 'fake-indexeddb/auto'
import { test, expect } from 'vitest'
import { empty } from '@dar/domain'
import { split, net, area, rectangle, validate, addOpening } from '@dar/geometry'
import { addWall } from '@dar/geometry/network'
import { junction } from '@dar/geometry/joins'
import { spatialIndex } from '@dar/geometry/snap'
import { edit, load, get, select, transform, history } from '@dar/editor-core'
import { garden } from '@dar/editor-core/demo'
import { analyze } from '@dar/spatial-analysis/map'
import { swingObstruction } from '@dar/spatial-analysis/walking'
import { outside, penetration } from '@dar/spatial-analysis/footprints'
import { delivery } from '@dar/spatial-analysis/delivery'
import { catalog, make } from '@dar/furniture'
import { buildModel } from '@dar/furniture/models'
import { Library, pack, unpack } from '@dar/persistence'
import { sun, mansoura } from '@dar/lighting'
import { numberText } from '@dar/i18n'
import { unzipSync } from 'fflate'
function room() {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000)
  return p
}
test('a change in thickness on a straight wall preserves the stepped net area', () => {
  const p = room(),
    w = p.walls[0]
  split(p, w, { x: 2080, y: 0 })
  w.t = 260
  expect(net(validate(p), p.rooms[0])).toBeCloseTo(19.9)
})
test('outer junction fills the uncovered corner with a bounded miter', () => {
  const p = room()
  expect(Math.abs(area(junction(p, p.vertices[0])))).toBeCloseTo(6400)
  const q = empty()
  addWall(q, { x: 0, y: 0 }, { x: 3000, y: 1000 })
  addWall(q, { x: 0, y: 0 }, { x: 200, y: 4000 })
  expect(junction(q, q.vertices[0])).toHaveLength(4)
  const snap = spatialIndex(q)
  expect(snap({ x: 3000, y: 6010 }, 20, { x: 0, y: 5000 }).kind).toBe('Parallel')
})
test('shared endpoint and opening changes respect wall lock', () => {
  const p = room()
  p.walls[0].locked = true
  load(p)
  expect(
    edit((d) => {
      d.vertices[0].x += 100
    }),
  ).toBe(false)
  expect(
    edit((d) => {
      addOpening(d, d.walls[0], 'door')
    }),
  ).toBe(false)
  expect(
    edit((d) => {
      d.walls[0].locked = false
    }),
  ).toBe(true)
  expect(
    edit((d) => {
      addOpening(d, d.walls[0], 'door')
    }),
  ).toBe(true)
})
test('temporary selection moves multiple items as one undoable edit', () => {
  const p = room()
  p.items.push(make('chair', 1000, 1000), make('seat', 2100, 1000))
  load(p)
  select(p.items[1].id, true)
  expect(edit((d) => transform(d, get().selected, { x: 2400 }))).toBe(true)
  expect(get().p.items.map((i) => i.x)).toEqual([1300, 2400])
  history()
  expect(get().p.items[0].x).toBe(1000)
})
test('delivery checks the door, interior route and obstacles', () => {
  const p = room(),
    door = addOpening(p, p.walls[0], 'door')
  const i = make('seat', 2080, 3000)
  p.items.push(i)
  expect(delivery(p, i, door.id)).toMatch(/^Route/)
  p.items.push({ ...make('wardrobe', 2080, 1750), w: 4000 })
  expect(delivery(p, i, door.id)).toMatch(/^No route/)
  expect(delivery(p, make('sofa', 2080, 3000), door.id)).toMatch(/exceeds/)
  door.open = false
  expect(delivery(p, i, door.id)).toMatch(/^Open/)
})
test('two database sessions reject stale edits and retain previous save', async () => {
  const a = new Library('dar-concurrency'),
    b = new Library('dar-concurrency'),
    p = room()
  try {
    await a.save(p)
    const stale = await b.load(p.id)
    await a.save({ ...p, name: 'دار' })
    await expect(b.save({ ...stale, name: 'conflicting' })).rejects.toThrow(/another tab/)
    expect((await a.previous(p.id))?.name).toBe(p.name)
    expect((await b.load(p.id)).name).toBe('دار')
  } finally {
    b.close()
    await a.delete()
  }
})
test('portable plan preview, older files, daylight and Arabic digits', () => {
  const p = room()
  p.daylight = mansoura
  expect(sun({ ...mansoura, hour: 12 }).altitude).toBeGreaterThan(55)
  expect(sun({ ...mansoura, hour: 0 }).altitude).toBeLessThan(0)
  expect(numberText('١٬٥٦٧٫٥')).toBe('1567.5')
  const zip = pack(p)
  expect(unzipSync(zip)['preview.svg']).toBeDefined()
  expect(unpack(zip)).toEqual(p)
  expect(unpack(pack(p, undefined, new Map(), false))).toEqual(p)
  p.rooms[0].drop = 2000
  expect(() => validate(p)).toThrow()
})
test('demo has clear swings, connected rooms and separated physical bounds', () => {
  const p = garden()
  expect(analyze(p, 450)?.rooms.every((r) => r.reached)).toBe(true)
  for (const o of p.openings)
    if (o.kind === 'door')
      expect(swingObstruction(p, p.walls.find((w) => w.id === o.wall)!, o).size).toBe(0)
  for (const [j, i] of p.items.entries()) {
    expect(outside(p, i), i.name).toBe(false)
    for (const t of p.items.slice(j + 1)) expect(penetration(i, t), i.name + ' / ' + t.name).toBe(0)
  }
})
test('authored catalog meshes are normalized on every axis', () => {
  expect(catalog.length).toBeGreaterThanOrEqual(40)
  for (const d of catalog) {
    const mesh = buildModel(d.id, d.finish)
    mesh.computeBoundingBox()
    const b = mesh.boundingBox!
    for (const k of ['x', 'y', 'z'] as const) expect(b.max[k] - b.min[k], d.id).toBeCloseTo(1)
    expect(b.min.y).toBeCloseTo(0)
  }
})
