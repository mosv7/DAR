import { tr } from '@dar/i18n'
import { useState } from 'react'
import { rad, type Project, type Item } from '@dar/domain'
import { line } from '@dar/geometry'
import { entries } from '@dar/spatial-analysis/map'
import { carried, delivery, postures, type Posture, stairFit } from '@dar/spatial-analysis/delivery'
import { gaps } from '@dar/spatial-analysis'
import { penetration, separation } from '@dar/spatial-analysis/footprints'
import { Field } from './Controls'
const standards: Record<string, number> = {
  dresser: 800,
  wardrobe: 900,
  counter: 1000,
  fridge: 1100,
  seat: 750,
  office: 900,
  desk: 900,
  washer: 900,
  oven: 1000,
  sofa: 450,
  bed: 700,
  basin: 700,
  toilet: 650,
}
export function Access({ p, i }: { p: Project; i: Item }) {
  const [pose, setPose] = useState<Posture>('Upright')
  const load = carried(i, pose)
  const doors = entries(p)
  const [entry, choose] = useState(''),
    [padding, pad] = useState(20),
    [result, show] = useState<{ design: Project; message: string }>()
  const [space, resize] = useState(standards[i.model] ?? 600)
  const pull = ['seat', 'office', 'chair'].includes(i.model)
  const a = rad(i.angle + (pull ? 180 : 0)),
    dist = (i.d + space) / 2
  const zone = {
    ...i,
    model: 'clearance',
    x: i.x - Math.sin(a) * dist,
    y: i.y + Math.cos(a) * dist,
    d: space,
  }
  const conflict = p.items
    .filter((j) => j.id !== i.id && penetration(zone, j) > 0)
    .sort((a, b) => separation(i, a) - separation(i, b))[0]
  const gap = gaps(p, i)[pull ? 0 : 2] ?? Infinity
  const near = p.items
    .filter((j) => j.id !== i.id && i.e < j.e + j.h && i.e + i.h > j.e && j.model !== 'rug')
    .map((j) => ({ name: j.name, mm: Math.round(separation(i, j)) }))
    .sort((a, b) => a.mm - b.mm)[0]
  const window = p.openings.find((o) => {
    if (o.kind !== 'window') return false
    const wall = p.walls.find((w) => w.id === o.wall)!,
      axis = line(p, wall)
    return (
      penetration(i, {
        ...i,
        ...axis.point(o.at),
        model: 'window',
        e: o.sill + wall.e,
        w: o.w,
        d: wall.t + 600,
        h: o.h,
        angle: (axis.angle * 180) / Math.PI,
      }) > 0
    )
  })
  return (
    <section>
      {near && i.model !== 'rug' && (
        <p>
          {tr('Nearest object')} · {tr(near.name)} · {near.mm} {tr('mm')}
        </p>
      )}
      {window && (
        <p className="warning">
          {tr('Window obstructed. Move away from the glazing or lower the object.')}
        </p>
      )}
      {standards[i.model] && (
        <>
          <Field
            label={tr(pull ? 'Chair pull-out' : 'Front access')}
            value={space}
            change={(n) => resize(Math.max(1, Math.min(5000, n)))}
          />
          {conflict ? (
            <p className="warning">
              {tr(pull ? 'Clear space behind the chair' : 'Clear the space in front of this item ·')}{' '}
              {tr(conflict.name)} · {Math.round(separation(i, conflict))} / {space} {tr('mm')}
            </p>
          ) : gap < space ? (
            <p className="warning">
              {gap} / {space} {tr('mm')} · {tr('Too close to the wall. Rotate or move the item.')}
            </p>
          ) : (
            <p>{tr('Access clear within the selected depth.')}</p>
          )}
        </>
      )}
      <details>
        <summary>{tr('Delivery fit')}</summary>
        <p>
          {tr(
            'Box estimate with 10 cm steps and quarter turns. Check packaging and final orientation separately.',
          )}
        </p>
        <label>
          {tr('Carrying position')}
          <select
            value={pose}
            onChange={(e) => {
              setPose(e.target.value as Posture)
              show(undefined)
            }}
          >
            {postures.map((s) => (
              <option key={s} value={s}>
                {tr(s)}
              </option>
            ))}
          </select>
        </label>
        <p dir="ltr">
          {load.w} × {load.d} × {load.h} {tr('mm')}
        </p>
        <label>
          {tr('Entrance')}
          <select
            value={entry}
            onChange={(e) => {
              choose(e.target.value)
              show(undefined)
            }}
          >
            <option value="">{tr('Choose an exterior door')}</option>
            {doors.map((o, j) => (
              <option key={o.id} value={o.id}>
                {j + 1} · {o.w} × {o.h} {tr('mm')}
              </option>
            ))}
          </select>
        </label>
        <Field
          label={tr('Side allowance')}
          value={padding}
          change={(n) => {
            pad(Math.max(0, Math.min(500, n)))
            show(undefined)
          }}
        />
        <button
          className="wide"
          disabled={!entry}
          onClick={() => show({ design: p, message: delivery(p, load, entry, padding) })}
        >
          {tr('Check route')}
        </button>
        {result?.design === p && <p role="status">{tr(result.message)}</p>}
        <Stairs load={load} margin={padding} />
      </details>
    </section>
  )
}

function Stairs({ load, margin }: { load: Item; margin: number }) {
  const [width, setWidth] = useState(1100),
    [pitch, setPitch] = useState(30),
    [height, setHeight] = useState(2200),
    [landing, setLanding] = useState(1500)
  const { fits, turn } = stairFit(load, margin, width, height, pitch, landing)
  return (
    <details>
      <summary>{tr('Stair clearance')}</summary>
      <p>
        {tr(
          'Level load on a straight flight with a square landing. Measure clear space after handrails. Check each flight separately.',
        )}
      </p>
      <Field label={tr('Clear stair width')} value={width} change={(v) => setWidth(Math.max(1, v))} />
      <Field label={tr('Vertical headroom')} value={height} change={(v) => setHeight(Math.max(1, v))} />
      <Field
        label={tr('Stair pitch')}
        value={pitch}
        raw="°"
        change={(v) => setPitch(Math.min(80, Math.max(0, v)))}
      />
      <Field label={tr('Landing side')} value={landing} change={(v) => setLanding(Math.max(1, v))} />
      <p>
        {tr('Minimum landing side')} · {turn} {tr('mm')}
      </p>
      <p role="status" className={fits ? '' : 'warning'}>
        {tr(fits ? 'Fits the entered stair dimensions' : 'Insufficient stair or landing clearance')}
      </p>
    </details>
  )
}
