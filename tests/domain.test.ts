import { test, expect } from 'vitest'
import fc from 'fast-check'
import { empty, schema, inUnit, mm, type Unit } from '@dar/domain'
test('round trips every supported unit', () =>
  fc.assert(
    fc.property(
      fc.integer({ min: -500000, max: 500000 }),
      fc.constantFrom<Unit>('mm', 'cm', 'm'),
      (n, u) => mm(inUnit(n, u), u) === n,
    ),
  ))
test('serializes strict projects', () => {
  const p = empty()
  expect(schema.parse(JSON.parse(JSON.stringify(p)))).toEqual(p)
  expect(schema.safeParse({ ...p, version: 2 }).success).toBe(false)
})
