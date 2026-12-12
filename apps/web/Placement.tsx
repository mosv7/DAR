import { type Project, type Item, uid } from '@dar/domain'
import { edit, select } from '@dar/editor-core'
import { members, transform } from '@dar/editor-core/items'
import { penetration, outside, supportedBy } from '@dar/spatial-analysis/footprints'
export function Placement({ p, i }: { p: Project; i: Item }) {
  const group = members(p, i.id)
  const others = p.items.filter((a) => !group.includes(a))
  const conflicts = others.map((a) => ({ a, mm: Math.ceil(penetration(i, a)) })).filter((c) => c.mm > 0)
  const out = outside(p, i)
  const tables = others.filter((t) => supportedBy({ ...i, x: t.x, y: t.y }, t))
  return (
    <>
      <section>
        <h3>Placement</h3>
        {out && (
          <p className="warning">
            The footprint extends beyond a room. Move it inside the finished walls.
          </p>
        )}
        {conflicts.map(({ a, mm }) => (
          <button key={a.id} className="action conflict" onClick={() => select(a.id)}>
            Possible overlap with {a.name} · separate the bounds by {mm} mm
          </button>
        ))}
        {!conflicts.length && !out && <p className="acceptable">No overlap with other object bounds.</p>}
        <p>Based on rectangular bounds. Check detailed shapes and wall clearances separately.</p>
        {tables.length > 0 && !i.group && (
          <label>
            Place on surface
            <select
              value=""
              onChange={(e) => {
                const t = tables.find((t) => t.id === e.target.value)
                if (t) edit((p) => transform(p, i.id, { x: t.x, y: t.y, e: t.e + t.h }))
              }}
            >
              <option disabled value="">
                Choose surface…
              </option>
              {tables.map((t, n) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {n + 1}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>
      <section>
        <h3>Group{group.length > 1 ? ' · ' + group.length + ' items' : ''}</h3>
        <label>
          Move together with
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
              Choose object…
            </option>
            {others
              .filter((a) => !a.locked)
              .map((t, n) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {n + 1}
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
              Ungroup
            </button>
            <p>Move, rotate, copy, lock and delete affect the whole group.</p>
          </>
        )}
      </section>
    </>
  )
}
