import { empty } from '@dar/domain'
import { addOpening, line, rectangle, validate } from '@dar/geometry'
import { make } from '@dar/furniture'

export function garden() {
  const p = empty('Garden Apartment')
  function room(x: number, y: number, w: number, d: number, name: string, floor = 'Oak') {
    rectangle(p, x, y, w - 160, d - 160, name, floor)
  }
  room(0, 0, 4300, 3900, 'Master bedroom')
  room(4300, 0, 3000, 3900, 'Study')
  room(7300, 0, 4100, 3900, 'Bedroom')
  room(0, 3900, 8500, 1850, 'Hall')
  room(8500, 3900, 2900, 1850, 'Bathroom', 'Stone')
  room(0, 5750, 8500, 4650, 'Reception & dining')
  room(8500, 5750, 2900, 4650, 'Kitchen', 'Tile')
  room(0, 10400, 6400, 1400, 'Balcony', 'Stone')
  p.rooms.at(-1)!.outdoor = true
  for (const w of p.walls) {
    const { a, b } = line(p, w)
    if (Math.max(a.y, b.y) > 10400) w.h = 840
  }
  function opening(
    x: number,
    y: number,
    width = 900,
    kind: 'door' | 'window' | 'passage' = 'door',
    flip = false,
  ) {
    const q = { x, y }
    for (const w of p.walls) {
      const l = line(p, w),
        at = l.project(q)
      if (at > 0 && at < l.len && Math.hypot(l.point(at).x - x, l.point(at).y - y) < 0.01) {
        const o = addOpening(p, w, kind, Math.round(at), width)
        o.flip = flip
        if (y === 10400 && kind === 'window') {
          o.sill = 150
          o.h = 2000
        }
        return
      }
    }
    throw Error('Demo opening off wall')
  }
  opening(3540, 3900)
  opening(5140, 3900)
  opening(7900, 3900)
  opening(8500, 4820, 820, 'door', true)
  opening(5600, 5750, 4100, 'passage')
  opening(8500, 8100, 1700, 'passage')
  opening(7620, 10400, 1000)
  opening(1750, 10400, 2550, 'window')
  opening(3800, 10400, 1100, 'passage')
  opening(5350, 10400, 1570, 'window')
  for (const [x, y, w] of [
    [0, 1900, 2200],
    [5800, 0, 1700],
    [9400, 0, 2250],
    [11400, 4750, 950],
    [11400, 8000, 1750],
    [0, 4800, 920],
    [0, 9530, 1030],
  ])
    opening(x, y, w, 'window')
  function put(
    model: string,
    x: number,
    y: number,
    a = 0,
    e?: number,
    w?: number,
    d?: number,
    h?: number,
  ) {
    const item = make(model, x, y, a, e)
    if (w) item.w = w
    if (d) item.d = d
    if (h) item.h = h
    if (model === 'lamp') item.light = { lumens: 120, kelvin: 2900 }
    p.items.push(item)
  }
  put('sofa', 2530, 6850)
  put('rug', 2450, 7730)
  put('coffee', 2310, 8270)
  put('books', 2460, 8260, 12, 395)
  put('vase', 2090, 8160, 0, 395)
  put('console', 330, 8110, -90, 0, 1660, 420, 520)
  put('tv', 138, 8110, -90)
  put('plant', 570, 6340)
  put('chair', 3910, 8890, 134)
  put('plant', 908, 9440, 0, 0, 610, 610, 960)
  put('dining', 6270, 7900)
  put('vase', 6270, 7900, 0, 760)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    put('seat', 6270 + Math.round(Math.sin(a) * 960), 7900 - Math.round(Math.cos(a) * 960), i * 90)
  }
  put('plant', 7930, 6320)
  put('bed', 1890, 1190)
  put('rug', 1890, 1900, 0, 0, 2850, 2300)
  put('art', 1890, 125)
  for (const x of [620, 3160]) {
    put('side', x, 450)
    put('lamp', x, 450, 0, 490)
  }
  put('wardrobe', 3900, 1410, 90)
  put('tree', 560, 3150)
  put('desk', 5780, 495)
  put('office', 5780, 1210, 180)
  put('monitor', 5840, 350, 0, 770)
  put('shelf', 6510, 220, 0, 1660, 820)
  put('lamp', 5230, 450, 0, 770)
  put('plant', 6880, 650, 0, 0, 550, 550, 1210)
  put('console', 6950, 2300, 90, 0, 1300)
  put('bed', 10210, 1400, 90, 0, 1480, 2090)
  put('rug', 9670, 1440, 0, 0, 2500, 2350)
  put('side', 10900, 2570)
  put('lamp', 10900, 2570, 0, 490)
  put('wardrobe', 7760, 1490, -90)
  put('bath', 10920, 4820, 90, 0, 1550)
  put('basin', 9790, 4260)
  put('toilet', 9960, 5290, 180, 0, 425, 680)
  for (const [i, m] of ['counter', 'hob', 'sink', 'counter', 'fridge'].entries())
    put(m, 10935, 6300 + i * 880, 90, 0, 860)
  put('console', 9510, 6090)
  put('mirror', 9780, 4010, 0, 1150, 570, 40, 910)
  put('wallcabinet', 11120, 6300, 90, 1520, 860)
  put('worktop', 9510, 6090, 0, 650, 1850, 470)
  put('console', 1550, 4280)
  put('art', 1550, 4040)
  put('tree', 430, 5260, 0, 0, 600, 600, 1400)
  put('plant', 600, 11030)
  put('chair', 1850, 11140, 196, 0, 750, 750)
  put('side', 2660, 11140)
  put('plant', 5810, 11120)
  return validate(p)
}
