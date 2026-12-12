import { tr } from '@dar/i18n'
import { useMemo, useState, useRef } from 'react'
import { X } from 'lucide-react'
import { uid, type Project } from '@dar/domain'
import { bounds, blocks, line, net } from '@dar/geometry'
import { estimate } from '@dar/estimation'
import { analyze, entries } from '@dar/spatial-analysis/map'
import { library, restore } from '@dar/persistence'
import { hydrate } from '@dar/persistence/assets'
import { useStudio, edit, report, fit } from '@dar/editor-core'
import { Field } from './Controls'
function Comparison({ p, diameter, name }: { p: Project; diameter: number; name: string }) {
  const [entry, choose] = useState('')
  const doors = entries(p)
  const result = useMemo(() => analyze(p, diameter, entry), [p, diameter, entry])
  const b = bounds(p.vertices),
    cost = estimate(p)
  const total = p.rooms.reduce((s, r) => s + net(p, r), 0)
  return (
    <div className="alternative">
      <h3>{tr(name)}</h3>
      <svg
        aria-label={name + ' reachability'}
        viewBox={[b.x - 300, b.y - 300, b.w + 600, b.d + 600].join(' ')}
      >
        {result?.runs.map((d, i) => (
          <path key={i} d={d} fill={i ? '#99c8af' : '#e6b367'} />
        ))}
        {p.walls.flatMap((w) => {
          const l = line(p, w)
          return blocks(p, w, 1000)
            .filter((a) => a.bottom === 0)
            .map((block, i) => {
              const a = l.point(block.start),
                b = l.point(block.end)
              return (
                <line
                  key={w.id + i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#3e3730"
                  strokeWidth={w.t}
                />
              )
            })
        })}
        {p.items
          .filter((i) => i.model !== 'rug')
          .map((i) => (
            <rect
              key={i.id}
              x={i.x - i.w / 2}
              y={i.y - i.d / 2}
              width={i.w}
              height={i.d}
              fill={i.finish}
              stroke="#6f624c"
              strokeWidth="22"
              transform={'rotate(' + i.angle + ' ' + i.x + ' ' + i.y + ')'}
            />
          ))}
        {result?.origin && (
          <circle
            cx={result.origin.x}
            cy={result.origin.y}
            r="120"
            fill={result.blocked ? '#aa3721' : '#064442'}
          />
        )}
      </svg>
      {doors.length > 1 && (
        <label>
          {tr('Entrance')}{' '}
          <select value={result?.entry?.id} onChange={(e) => choose(e.target.value)}>
            {doors.map((o, j) => (
              <option key={o.id} value={o.id}>
                {tr('Door')} {j + 1} · {o.w} {tr('mm')}{' '}
              </option>
            ))}
          </select>
        </label>
      )}
      <p>
        {tr('Interior ·')} {total.toFixed(2)} {tr('m²')}
      </p>
      <p>
        {tr('Known costs ·')} {cost.known.toLocaleString('en-US')} {tr('EGP')} <br />
        {cost.unknown} {tr('unpriced lines')}{' '}
      </p>
      {!result ? (
        <p>{tr('Add a room or reduce the plan size to calculate paths.')}</p>
      ) : (
        <>
          <p>
            {tr('Reachable ·')} {result.area.toFixed(2)} {tr('m²')}{' '}
            {tr(result.entry ? 'from entrance' : 'from a free starting point')}
          </p>
          {p.openings
            .filter((o) => o.kind !== 'window' && o.w < diameter)
            .map((o) => (
              <p key={o.id} className="warning">
                {tr('Narrow opening')} · {o.w} / {diameter} {tr('mm')} · {tr('Widen the opening')}
              </p>
            ))}
          {result.blocked && (
            <p className="conflict">{tr('No clear start. Check the entrance and open the door.')}</p>
          )}
          {result.rooms
            .filter((r) => !r.reached)
            .map((r, j) => (
              <p key={j} className="warning">
                {tr(r.name)} {tr('· No path found. Check door states and nearby furniture.')}{' '}
              </p>
            ))}
        </>
      )}
    </div>
  )
}
export function Designs({ close }: { close: () => void }) {
  const p = useStudio((s) => s.p)
  const [diameter, size] = useState(450),
    [name, rename] = useState(''),
    [compare, show] = useState<Project>()
  const reading = useRef('')
  const [chosen, update] = useState('')
  const [records, list] = useState<{ id: string; name: string }[]>([])
  async function refresh() {
    list(
      (await library.listSnapshots(p.id)).map(({ id, name }) => ({
        id,
        name,
      })),
    )
  }
  async function create() {
    reading.current = ''
    const project = { ...p, name: name.trim() }
    const id = uid()
    await library.snapshots.add({ id, owner: p.id, name: project.name, project })
    await refresh()
    show(project)
    update(id)
    rename('')
  }
  async function read(id: string) {
    reading.current = id
    show(undefined)
    update(id)
    if (!id) {
      show(undefined)
      return
    }
    const saved = await library.snapshots.get(id)
    const loaded = await hydrate(restore(saved?.project), library.models)
    if (reading.current === id) show(loaded)
  }
  return (
    <dialog
      className="designs"
      aria-label={tr('Compare designs')}
      ref={(node) => {
        if (node && !node.open) {
          node.showModal()
          void refresh().catch(report)
        }
      }}
      onClose={close}
    >
      <div className="spread">
        <h2>{tr('Designs & walkability')}</h2>
        <button aria-label={tr('Close comparison')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="row">
        <label>
          {tr('Snapshot name')}{' '}
          <input maxLength={100} value={name} onChange={(e) => rename(e.target.value)} />
        </label>
        <button className="primary" disabled={!name.trim()} onClick={() => void create().catch(report)}>
          {tr('Save snapshot')}{' '}
        </button>
        <label>
          {tr('Compare with')}{' '}
          <select value={chosen} onChange={(e) => void read(e.target.value).catch(report)}>
            <option value="">{tr('Select snapshot')}</option>
            {records.map((rec) => (
              <option key={rec.id} value={rec.id}>
                {rec.name}
              </option>
            ))}
          </select>
        </label>
        <Field
          label={tr('Body width')}
          value={diameter}
          change={(n) => size(Math.min(1200, Math.max(200, n)))}
        />
      </div>
      <p>
        {tr(
          'Green shows connected floor space. Amber marks free space without a path. The 10 cm grid uses the chosen body width and current door states. These are approximate layout checks.',
        )}{' '}
      </p>
      <div className="comparisons">
        <Comparison p={p} diameter={diameter} name="Current design" />
        {compare && (
          <Comparison key={compare.name} p={compare} diameter={diameter} name={compare.name} />
        )}
      </div>
      {compare && (
        <button
          className="wide"
          onClick={() => {
            const target = compare
            if (
              edit((draft) => {
                for (const key of ['reference', 'costs', 'daylight', 'cameras'] as const)
                  delete draft[key]
                Object.assign(draft, target, { id: p.id, name: p.name })
                return ''
              })
            ) {
              fit()
              close()
            }
          }}
        >
          {tr('Restore snapshot')}{' '}
        </button>
      )}
    </dialog>
  )
}
