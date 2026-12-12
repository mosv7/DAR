import { expect, test } from 'vitest'
import { empty } from '@dar/domain'
import { rectangle, addOpening } from '@dar/geometry'
import { analyze } from '@dar/spatial-analysis/map'
test('entry reachability responds to doors and body width', () => {
  const p = empty()
  rectangle(p, 0, 0, 4000, 5000)
  rectangle(p, 4160, 0, 4000, 5000)
  const entry = addOpening(p, p.walls[0], 'door')
  const door = addOpening(p, p.walls[1], 'door')
  expect(analyze(p, 450)?.rooms.map((r) => r.reached)).toEqual([true, true])
  door.open = false
  expect(analyze(p, 450)?.rooms.map((r) => r.reached)).toEqual([true, false])
  expect(analyze(p, 1100)?.blocked).toBe(true)
  entry.open = false
  expect(analyze(p, 450)?.area).toBe(0)
})
