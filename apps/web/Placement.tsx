import { tr } from '@dar/i18n'
import { type Project, type Item, uid } from '@dar/domain'
import { edit, select } from '@dar/editor-core'
import { members, transform, useStudio, set } from '@dar/editor-core'
import { penetration, outside, supportedBy } from '@dar/spatial-analysis/footprints'
export function Placement({ p, i }: { p: Project; i: Item }) {
  const extra = useStudio((s) => s.extra)
  const group = members(p, i.id)
  const others = p.items.filter((a) => !group.includes(a))
  const conflicts = others.map((a) => ({ a, mm: Math.ceil(penetration(i, a)) })).filter((c) => c.mm > 0)
  const out = outside(p, i)
  const tables = others.filter((t) => supportedBy({ ...i, x: t.x, y: t.y }, t))
  return (
    <>
      <section>
        <h3>{tr('Placement')}</h3>
        {extra.length > 0 && (
          <>
            <p>
              {group.length} {tr('selected')}
            </p>
            <button
              className="wide"
              onClick={() => {
                if (
                  edit((p) => {
                    const id = uid()
                    for (const item of members(p, i.id)) item.group = id
                  })
                )
                  set({ extra: [] })
              }}
            >
              {tr('Group selection')}
            </button>
            <button className="wide" onClick={() => select(i.id)}>
              {tr('Clear selection')}
            </button>
          </>
        )}
        {out && (
          <p className="warning">
            {tr('The footprint extends beyond a room. Move it inside the finished walls.')}{' '}
          </p>
        )}
        {conflicts.map(({ a, mm }) => (
          <button key={a.id} className="action conflict" onClick={() => select(a.id)}>
            {tr('Possible overlap with')} {tr(a.name)} {tr('· separate the bounds by')} {mm}{' '}
            {tr('mm')}{' '}
          </button>
        ))}
        {!conflicts.length && !out && (
          <p className="acceptable">{tr('No overlap with other object bounds.')}</p>
        )}
        <p>{tr('Based on rectangular bounds. Check detailed shapes and wall clearances separately.')}</p>
        {tables.length > 0 && !i.group && (
          <label>
            {tr('Place on surface')}{' '}
            <select
              value=""
              onChange={(e) => {
                const t = tables.find((t) => t.id === e.target.value)
                if (t) edit((p) => transform(p, i.id, { x: t.x, y: t.y, e: t.e + t.h }))
              }}
            >
              <option disabled value="">
                {tr('Choose surface…')}{' '}
              </option>
              {tables.map((t, n) => (
                <option key={t.id} value={t.id}>
                  {tr(t.name)} · {n + 1}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>
      <section>
        <h3>
          {tr('Group')}
          {group.length > 1 ? ' · ' + group.length + ' items' : ''}
        </h3>
        <label>
          {tr('Move together with')}{' '}
          <select
            value=""
            onChange={(e) => {
              const other = e.target.value
              if (!other) return
              edit((p) => {
                const id = i.group ?? uid()
                for (const item of [...members(p, i.id), ...members(p, other)]) item.group = id
              })
            }}
          >
            <option value="" disabled>
              {tr('Choose object…')}{' '}
            </option>
            {others
              .filter((a) => !a.locked)
              .map((t, n) => (
                <option key={t.id} value={t.id}>
                  {tr(t.name)} · {n + 1}
                </option>
              ))}
          </select>
        </label>
        {i.group && (
          <>
            <button
              className="wide"
              onClick={() =>
                edit((p) => {
                  for (const a of members(p, i.id)) delete a.group
                })
              }
            >
              {tr('Ungroup')}{' '}
            </button>
            <p>{tr('Move, rotate, copy, lock and delete affect the whole group.')}</p>
          </>
        )}
      </section>
    </>
  )
}
