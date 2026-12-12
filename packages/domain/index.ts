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
  locked: z.boolean().optional(),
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
  slope: z
    .strictObject({ fall: z.int().min(0).max(5000), axis: z.enum(['East', 'West', 'North', 'South']) })
    .optional(),
  drop: z.int().min(0).max(1000).optional(),
  repeat: z.number().min(0.1).max(10).optional(),
  rotation: z.number().optional(),
})
const item = z.strictObject({
  id,
  brand: z.string().max(200).optional(),
  supplier: z.string().max(200).optional(),
  quantity: z.int().min(1).max(10000).optional(),
  parts: z
    .array(
      z.strictObject({
        slot: z.int().min(0).max(127),
        color,
        roughness: z.number().min(0).max(1),
        metalness: z.number().min(0).max(1),
      }),
    )
    .max(128)
    .optional(),
  texture: z
    .string()
    .regex(/^texture-[a-f0-9]{64}$/)
    .optional(),
  mapping: z
    .strictObject({
      angle: z.number(),
      x: z.number(),
      y: z.number(),
      normal: z
        .string()
        .regex(/^texture-[a-f0-9]{64}$/)
        .optional(),
    })
    .optional(),
  opacity: z.number().min(0.05).max(1).optional(),
  textureScale: z.number().min(0.05).max(25).optional(),
  cabinet: z
    .strictObject({
      bays: z.int().min(1).max(8),
      rows: z.int().min(1).max(8),
      style: z.enum(['Open', 'Doors', 'Drawers']),
      handles: z.boolean(),
      inset: color,
    })
    .optional(),
  light: z
    .strictObject({ kelvin: z.int().min(1500).max(10000), lumens: z.int().min(0).max(50000) })
    .optional(),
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
const triple = z.tuple([z.number(), z.number(), z.number()])
const camera = z.strictObject({
  id,
  name: id,
  eye: triple,
  target: triple,
  zoom: z.number().positive(),
  perspective: z.boolean(),
  fov: z.number().min(30).max(120),
})
export type CameraRecord = z.infer<typeof camera>
const daylight = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  north: z.number(),
  date: z.iso.date(),
  hour: z.number().min(0).max(24),
  zone: z.number().min(-12).max(14),
})
export type Daylight = z.infer<typeof daylight>
export const schema = z.strictObject({
  cameras: z.array(camera).max(100).optional(),
  daylight: daylight.optional(),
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
