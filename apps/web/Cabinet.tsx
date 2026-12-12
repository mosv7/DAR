import { tr } from '@dar/i18n'
import type { Item } from '@dar/domain'
import { defaults } from '@dar/furniture'
import { Field } from './Controls'
export function Cabinet({ i, patch }: { i: Item; patch: (v: Partial<Item>) => void }) {
  if (!['counter', 'wardrobe', 'wallcabinet', 'shelves', 'dresser'].includes(i.model)) return null
  const c = i.cabinet ?? defaults(i.model)
  const update = (values: Partial<typeof c>) => patch({ cabinet: { ...c, ...values } })
  return (
    <section>
      <h3>{tr('Cabinet layout')}</h3>
      <div className="row">
        <Field label={tr('Bays')} raw="" value={c.bays} change={(bays) => update({ bays })} />
        <Field label={tr('Rows')} raw="" value={c.rows} change={(rows) => update({ rows })} />
      </div>
      <label>
        {tr('Fronts')}
        <select
          aria-label={tr('Fronts')}
          value={c.style}
          onChange={(e) => update({ style: e.target.value as typeof c.style })}
        >
          {['Open', 'Doors', 'Drawers'].map((s) => (
            <option key={s} value={s}>
              {tr(s)}
            </option>
          ))}
        </select>
      </label>
      {c.style === 'Open' ? (
        <label className="spread">
          {tr('Back panel')}
          <input type="color" value={c.inset} onChange={(e) => update({ inset: e.target.value })} />
        </label>
      ) : (
        <label className="spread">
          {tr('Handles')}
          <input
            type="checkbox"
            checked={c.handles}
            onChange={(e) => update({ handles: e.target.checked })}
          />
        </label>
      )}
    </section>
  )
}
