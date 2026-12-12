import { z } from 'zod'
export const uid = () => crypto.randomUUID()
const id = z.string().min(1).max(100)
const coord = z.int().min(-500000).max(500000)
const size = z.int().positive().max(100000)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const vertex = z.strictObject({ id, x: coord, y: coord })
const wall = z.strictObject({
  id,
  a: id,
  b: id,
  t: size.max(1500),
  h: size,
  e: coord,
  left: color,
  right: color,
})
const opening = z.strictObject({
  id,
  wall: id,
  kind: z.enum(['door', 'window', 'passage']),
  at: size,
  w: size,
  h: size,
  sill: coord.nonnegative(),
  flip: z.boolean(),
  hingeEnd: z.boolean().optional(),
  open: z.boolean(),
})
const room = z.strictObject({
  id,
  outdoor: z.boolean().optional(),
  name: id,
  loop: z.array(id).min(3),
  floor: id,
  ceiling: color,
})
const item = z.strictObject({
  id,
  brand: z.string().max(200).optional(),
  supplier: z.string().max(200).optional(),
  quantity: z.int().min(1).max(10000).optional(),
  group: id.optional(),
  roughness: z.number().min(0).max(1).optional(),
  metalness: z.number().min(0).max(1).optional(),
  model: id,
  name: id,
  x: coord,
  y: coord,
  e: coord,
  w: size,
  d: size,
  h: size,
  angle: z.number().finite(),
  finish: color,
  locked: z.boolean(),
  price: z.number().nonnegative().max(1e12).nullable(),
  url: z.string().max(2000),
})
const reference = z.strictObject({
  id,
  x: coord,
  y: coord,
  w: size,
  h: size,
  opacity: z.number().min(0).max(1),
  angle: z.number().finite(),
  locked: z.boolean(),
})
export type Reference = z.infer<typeof reference>
const price = z.number().min(0).max(1e12).nullable()
const budget = z.strictObject({
  budget: price,
  labor: price,
  additional: price,
  waste: z.number().min(0).max(1000),
  rates: z.record(id, z.strictObject({ price, coverage: z.number().min(0.0001).max(1e6) })),
})
export type Budget = z.infer<typeof budget>
export const schema = z.strictObject({
  costs: budget.optional(),
  version: z.literal(1),
  reference: reference.optional(),
  id,
  name: id,
  level: id,
  vertices: z.array(vertex).max(2000),
  walls: z.array(wall).max(2000),
  openings: z.array(opening).max(2000),
  rooms: z.array(room).max(1000),
  items: z.array(item).max(3000),
})
export type Project = z.infer<typeof schema>
export type Item = z.infer<typeof item>
export type Wall = z.infer<typeof wall>
export type Opening = z.infer<typeof opening>
export type Room = z.infer<typeof room>
export type Vertex = z.infer<typeof vertex>
export type Point = Pick<Vertex, 'x' | 'y'>
export function empty(name = 'Untitled apartment'): Project {
  return {
    id: uid(),
    version: 1,
    name,
    level: uid(),
    vertices: [],
    walls: [],
    openings: [],
    rooms: [],
    items: [],
  }
}
export const units = { mm: 1, cm: 10, m: 1000 }
export type Unit = keyof typeof units
export const mm = (value: number, unit: Unit) => Math.round(value * units[unit])
export const inUnit = (n: number, u: Unit) => n / units[u]
export const meters = (n: number) => inUnit(n, 'm')
export const rad = (a: number) => (a * Math.PI) / 180
