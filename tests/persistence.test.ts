import 'fake-indexeddb/auto'
import { test, expect } from 'vitest'
import { garden } from '@dar/editor-core/demo'
import { pack, unpack, library, restore } from '@dar/persistence'
import { load, edit, history, get } from '@dar/editor-core'
test('round trip archive, assets, migration and database', async () => {
  const p = garden()
  expect(unpack(pack(p))).toEqual(p)
  expect(restore({ ...p, version: 0 })).toEqual(p)
  await library.save(p)
  expect(await library.load(p.id)).toEqual(p)
  const data = pack(p)
  data[30] = 46
  expect(() => unpack(data)).toThrow()
  expect(() => restore({ ...p, newerField: true })).toThrow()
})
test('bounded reversible commands', () => {
  load(garden())
  for (let i = 0; i < 121; i++)
    edit((p) => {
      p.items[0].angle = i
    })
  expect(get().past.length).toBe(100)
  history()
  expect(get().p.items[0].angle).toBe(119)
  history(true)
  expect(get().p.items[0].angle).toBe(120)
})
