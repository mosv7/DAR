import { useState } from 'react'
import { type Item } from '@dar/domain'
import { members } from '@dar/editor-core/items'
import { edit, useStudio } from '@dar/editor-core'
import { finishes } from '@dar/materials/finishes'
import { Field } from './Controls'
export function Finish({ i }: { i: Item }) {
  const p = useStudio((s) => s.p)
  const [group, all] = useState(false)
  function apply(values: Partial<Item>) {
    edit((p) => {
      const targets = group ? members(p, i.id) : p.items.filter((a) => a.id === i.id)
      if (targets.some((t) => t.locked)) throw Error('Unlock the group first')
      for (const item of targets) Object.assign(item, values)
    })
  }
  return (
    <section>
      <details>
        <summary>Surface properties</summary>
        {i.group && (
          <label className="spread">
            Apply to group
            <input type="checkbox" checked={group} onChange={(e) => all(e.target.checked)} />
          </label>
        )}
        <label>
          Surface preset
          <select value="" onChange={(e) => apply(finishes[e.target.value as keyof typeof finishes])}>
            <option disabled value="">
              Choose preset…
            </option>
            {Object.keys(finishes).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <div className="row">
          <Field
            label="Roughness"
            raw="%"
            value={Math.round((i.roughness ?? 0.84) * 100)}
            change={(v) => apply({ roughness: v / 100 })}
          />
          <Field
            label="Metalness"
            raw="%"
            value={Math.round((i.metalness ?? 0) * 100)}
            change={(v) => apply({ metalness: v / 100 })}
          />
        </div>
        <label>
          Sample another item
          <select
            value=""
            onChange={(e) => {
              const from = p.items.find((t) => t.id === e.target.value)
              if (from)
                apply({ finish: from.finish, roughness: from.roughness, metalness: from.metalness })
            }}
          >
            <option value="" disabled>
              Choose finish…
            </option>
            {p.items
              .filter((t) => t.id !== i.id)
              .map((t, n) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {n + 1}
                </option>
              ))}
          </select>
        </label>
      </details>
    </section>
  )
}
