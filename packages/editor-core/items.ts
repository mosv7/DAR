import { rad, uid, type Item, type Project } from '@dar/domain'
import { surfaceHeight } from '@dar/spatial-analysis/footprints'
export function members(p: Project, id: string) {
  const group = p.items.find((i) => i.id === id)?.group
  return p.items.filter((i) => i.id === id || (!!group && i.group === group))
}
export function transform(p: Project, id: string, patch: Partial<Item>, snap = false) {
  const target = p.items.find((i) => i.id === id)
  if (!target) return
  const items = members(p, id)
  if (items.some((i) => i.locked) && patch.locked !== false) throw Error('Unlock the selection first')
  const x = target.x,
    y = target.y,
    angle = (patch.angle ?? target.angle) - target.angle
  const c = Math.cos(rad(angle)),
    s = Math.sin(rad(angle)),
    dx = (patch.x ?? x) - x,
    dy = (patch.y ?? y) - y
  for (const i of items) {
    const u = i.x - x,
      v = i.y - y
    i.x = Math.round(x + dx + u * c - v * s)
    i.y = Math.round(y + dy + u * s + v * c)
    i.angle += angle
    if (patch.locked !== undefined) i.locked = patch.locked
  }
  Object.assign(target, patch)
  if (snap && items.length === 1) target.e = surfaceHeight(target, p.items)
}
export function cloneItems(p: Project, items: Item[]) {
  if (!items.length) return
  const groups = new Map<string, string>()
  const copies = items.map((i) => {
    const copy = { ...i, id: uid(), x: i.x + 300, y: i.y + 300, locked: false }
    if (i.group) {
      if (!groups.has(i.group)) groups.set(i.group, uid())
      copy.group = groups.get(i.group)
    }
    return copy
  })
  p.items.push(...copies)
  return copies[0].id
}
