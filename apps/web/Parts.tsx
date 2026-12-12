import { useState } from 'react'
import { tr } from '@dar/i18n'
import type { Item } from '@dar/domain'
import { slots } from '@dar/furniture'
import { Field } from './Controls'
export function Parts({ i, patch }: { i: Item; patch: (v: Partial<Item>) => void }) {
  const [slot, choose] = useState(0)
  const group = slots.get(i.model)
  if (!group?.length) return null
  const { color, roughness, metalness } = i.parts?.find((v) => v.slot === slot) ?? group[slot]
  const others = i.parts?.filter((v) => v.slot !== slot) ?? []
  function change(v: Partial<{ color: string; roughness: number; metalness: number }>) {
    patch({ parts: [...others, { slot, color, roughness, metalness, ...v }] })
  }
  return (
    <section>
      <h3>{tr('Imported materials')}</h3>
      <label>
        {tr('Material slot')}
        <select
          aria-label={tr('Material slot')}
          value={slot}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {group.map((m, k) => (
            <option key={k} value={k}>
              {k + 1} · {m.name || tr('Surface')}
            </option>
          ))}
        </select>
      </label>
      <label className="spread">
        {tr('Part color')}
        <input type="color" value={color} onChange={(e) => change({ color: e.target.value })} />
      </label>
      <div className="row">
        <Field
          label={tr('Part roughness')}
          short={tr('Roughness')}
          raw="%"
          value={Math.round(100 * roughness)}
          change={(v) => change({ roughness: v / 100 })}
        />
        <Field
          label={tr('Part metalness')}
          short={tr('Metalness')}
          raw="%"
          value={Math.round(100 * metalness)}
          change={(v) => change({ metalness: v / 100 })}
        />
      </div>
      <button
        className="wide"
        disabled={!i.parts?.some((v) => v.slot === slot)}
        onClick={() => patch({ parts: others })}
      >
        {tr('Reset part')}
      </button>
    </section>
  )
}
