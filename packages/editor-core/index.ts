import { create } from 'zustand'
import { produce } from 'immer'
import { cloneItems, members as collect, transform as apply } from './items'
import { surfaceHeight } from '@dar/spatial-analysis/footprints'
import { empty, type Item, type Project, type Unit, type Point } from '@dar/domain'
import { garden } from '@dar/editor-core/demo'
import { interior, validate, rectangle } from '@dar/geometry'
import { library, assetIds } from '@dar/persistence'
import { addWall, deleteWall, roomAnchor, inside } from '@dar/geometry/network'
import { make } from '@dar/furniture'
export type Mode = 'Plan' | '3D' | 'Walk' | 'Camera'
export type Tool = 'Select' | 'Calibrate' | 'Wall' | 'Room' | 'Door' | 'Window'
type Snapshot = { p: Project; selected: string; extra: string[] }
type State = Snapshot & {
  dragModel?: string
  section: number
  roof: boolean
  isolate: string
  adaptive: boolean
  cameraId: string
  eye: number
  speed: number
  fov: number
  anchor?: Point
  marks?: Point[]
  past: Snapshot[]
  future: Snapshot[]
  mode: Mode
  tool: Tool
  unit: Unit
  message: string
  status: string
  category: string
  fit: number
  grid: boolean
  cut: boolean
  quality: string
  exposure: number
  panel: boolean
  inspector: boolean
  full: boolean
  stats: boolean
}
const initial = empty()
export const useStudio = create<State>(() => ({
  section: 0,
  roof: false,
  isolate: '',
  adaptive: true,
  cameraId: '',
  eye: 1650,
  speed: 1.8,
  fov: 70,
  p: initial,
  selected: '',
  extra: [],
  past: [],
  future: [],
  mode: '3D',
  tool: 'Select',
  unit: 'cm',
  message: '',
  status: 'Opening',
  category: 'Furniture',
  fit: 0,
  grid: true,
  cut: true,
  quality: 'Balanced',
  exposure: 1,
  panel: true,
  inspector: true,
  full: false,
  stats: false,
}))
export const get = useStudio.getState,
  set = useStudio.setState
export const fit = () => set({ fit: get().fit + 1, cameraId: '' })
let notice: ReturnType<typeof setTimeout>
export function report(error: unknown) {
  clearTimeout(notice)
  set({ message: error instanceof Error ? error.message : String(error) })
  notice = setTimeout(() => set({ message: '' }), 5500)
}
export function members(p: Project, id: string) {
  const s = get()
  return collect(p, id, s.selected === id ? s.extra : [])
}
export function transform(p: Project, id: string, patch: Partial<Item>, snap = false) {
  const s = get()
  apply(p, id, patch, snap, s.selected === id ? s.extra : [])
}
export function select(selected: string, toggle = false, retain = false) {
  const s = get()
  const ids = [s.selected, ...s.extra].filter((id) => s.p.items.some((i) => i.id === id))
  let extra: string[] = []
  if (toggle && s.p.items.some((i) => i.id === selected)) {
    if (ids.includes(selected)) {
      const rest = ids.filter((id) => id !== selected)
      selected = rest.shift() ?? ''
      extra = rest
    } else extra = ids
  } else if (retain && ids.includes(selected)) extra = ids.filter((id) => id !== selected)
  set({
    extra,
    selected,
    ...(typeof innerWidth !== 'undefined' && innerWidth < 931
      ? { panel: false, inspector: !!selected }
      : { inspector: true }),
  })
}
export function changeMode(mode: Mode) {
  set({ mode, tool: 'Select', anchor: undefined, cameraId: '', isolate: '', section: 0 })
}
export function stroke(to: Point) {
  const { anchor } = get()
  const point = { x: to.x, y: to.y }
  if (!anchor) {
    set({ anchor: point })
    return
  }
  if (edit((p) => addWall(p, anchor, point))) set({ anchor: point })
}
function snapshot(): Snapshot {
  const { p, selected } = get()
  return { p, selected, extra: get().extra }
}
export function edit(command: (p: Project) => string | void) {
  const s = get()
  try {
    let selected = s.selected
    const p = produce(s.p, (draft) => {
      selected = command(draft) ?? selected
    })
    if (p === s.p) return false
    for (const w of s.p.walls)
      if (w.locked) {
        const next = p.walls.find((v) => v.id === w.id)
        if (next?.locked === false) continue
        if (
          w !== next ||
          s.p.vertices.some((v) => (v.id === w.a || v.id === w.b) && !p.vertices.includes(v)) ||
          JSON.stringify(p.openings.filter((o) => o.wall === w.id)) !==
            JSON.stringify(s.p.openings.filter((o) => o.wall === w.id))
        )
          throw Error('Unlock the wall first')
      }
    validate(p)
    assetIds(p)
    set({
      p,
      selected,
      extra: selected === s.selected ? s.extra : [],
      past: [...s.past.slice(-99), snapshot()],
      future: [],
      message: '',
    })
    return true
  } catch (err) {
    report(err)
    return false
  }
}
export function history(redo = false) {
  const { past, future } = get(),
    stack = redo ? future : past,
    entry = stack.at(-1)
  if (entry)
    set({
      ...entry,
      past: redo ? [...past, snapshot()] : past.slice(0, -1),
      future: redo ? future.slice(0, -1) : [...future, snapshot()],
    })
}
export function load(p: Project) {
  const blank = !p.rooms.length
  set({
    p,
    extra: [],
    cameraId: '',
    isolate: '',
    section: 0,
    roof: false,
    anchor: undefined,
    mode: blank ? 'Plan' : '3D',
    selected: p.items[0]?.id ?? p.rooms[0]?.id ?? '',
    tool: blank && !p.reference && !p.walls.length ? 'Room' : 'Select',
    category: blank ? 'Architecture' : 'Furniture',
    panel: true,
    inspector: true,
    full: false,
    past: [],
    future: [],
    fit: get().fit + 1,
  })
}
export function createRoom(x: number, y: number, w: number, d: number) {
  if (edit((p) => rectangle(p, x, y, w, d).id)) {
    set({ tool: 'Select', inspector: true })
    fit()
  }
}
export function place(model: string, position?: Point) {
  const { p, selected } = get()
  const current = p.items.find((i) => i.id === selected)
  const room =
    p.rooms.find((r) => r.id === selected || (current && inside(interior(p, r), current))) ?? p.rooms[0]
  if (!room) {
    report('Draw a room in Plan first')
    return
  }
  const q = position ?? roomAnchor(interior(p, room))
  const i = make(model, Math.round(q.x), Math.round(q.y))
  i.e = surfaceHeight(i, p.items)
  if (
    edit((p) => {
      p.items.push(i)
      return i.id
    })
  ) {
    set({ tool: 'Select' })
    select(i.id)
  }
}
let clipboard: Item[] = []
export function copy() {
  const { p, selected } = get()
  clipboard = members(p, selected)
}
export function paste() {
  edit((p) => cloneItems(p, clipboard))
}
export function duplicate() {
  edit((p) => cloneItems(p, members(p, get().selected)))
}
export function remove() {
  const id = get().selected
  edit((p) => {
    const group = members(p, id)
    if (group.some((i) => i.locked)) throw Error('Unlock this item first')
    if (p.walls.some((w) => w.id === id)) deleteWall(p, id)
    else if (p.openings.some((o) => o.id === id)) p.openings = p.openings.filter((o) => o.id !== id)
    else if (p.items.some((i) => i.id === id)) p.items = p.items.filter((i) => !group.includes(i))
    else if (p.rooms.some((r) => r.id === id)) {
      const uses = (r: Project['rooms'][number], w: Project['walls'][number]) =>
        r.loop.some((a, i) => {
          const b = r.loop[(i + 1) % r.loop.length]
          return (a === w.a && b === w.b) || (a === w.b && b === w.a)
        })
      const removed = p.rooms.find((r) => r.id === id)!
      p.rooms = p.rooms.filter((r) => r.id !== id)
      p.walls = p.walls.filter((w) => !uses(removed, w) || p.rooms.some((r) => uses(r, w)))
      p.vertices = p.vertices.filter((v) => p.walls.some((w) => w.a === v.id || w.b === v.id))
      p.openings = p.openings.filter((o) => p.walls.some((w) => w.id === o.wall))
    } else return
    return ''
  })
}
let pending = Promise.resolve()
export async function flushSaves() {
  let current
  do {
    current = pending
    await current
  } while (current !== pending)
}
export function save(p = get().p) {
  set({ status: 'Saving…' })
  pending = pending
    .then(() => library.save(p))
    .then(() => {
      if (get().p === p) set({ status: 'Saved' })
    })
    .catch((e) => {
      set({ status: 'Save failed' })
      report(e)
    })
  return pending
}
export async function start() {
  let p: Project
  try {
    const recent = await library.recent()
    p = recent.length ? await library.load(recent[0].id) : garden()
  } catch (error) {
    report(error)
    p = garden()
  }
  useStudio.subscribe((s, prev) => {
    if (s.p !== prev.p) void save(s.p)
  })
  load(p)
}
