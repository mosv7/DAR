import { tr } from '@dar/i18n'
import { useState } from 'react'
import { type Item } from '@dar/domain'
import { members } from '@dar/editor-core'
import { library } from '@dar/persistence'
import { edit, useStudio, report } from '@dar/editor-core'
import { finishes } from '@dar/materials/finishes'
import { Field } from './Controls'
export function Finish({ i }: { i: Item }) {
  const { p, extra } = useStudio()
  const mapping = i.mapping ?? { angle: 0, x: 0, y: 0 }
  const update = (patch: Partial<typeof mapping>) => apply({ mapping: { ...mapping, ...patch } })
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
        <summary>{tr('Surface properties')}</summary>
        {[false, true].map((normal) => (
          <label key={String(normal)}>
            {tr(normal ? 'Normal map' : 'Custom texture')}
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  if (file.size > 8_000_000) throw Error('Texture exceeds 8 MB')
                  const bytes = new Uint8Array(await file.arrayBuffer())
                  const { registerTexture } = await import('@dar/materials/custom')
                  const texture = await registerTexture(bytes)
                  await library.models.put(bytes, texture)
                  if (normal) update({ normal: texture })
                  else apply({ texture })
                } catch (error) {
                  report(error)
                }
              }}
            />
          </label>
        ))}
        {mapping.normal && (
          <button className="wide" onClick={() => update({ normal: undefined })}>
            {tr('Remove normal map')}
          </button>
        )}
        <div className="row">
          <Field
            label={tr('UV angle')}
            value={mapping.angle}
            raw="°"
            change={(angle) => update({ angle })}
          />
          <Field
            label={tr('Opacity')}
            value={(i.opacity ?? 1) * 100}
            raw="%"
            change={(v) => apply({ opacity: v / 100 })}
          />
        </div>
        <div className="row">
          <Field label="U" value={mapping.x} raw="" change={(x) => update({ x })} />
          <Field label="V" value={mapping.y} raw="" change={(y) => update({ y })} />
        </div>
        {i.texture && (
          <button className="wide" onClick={() => apply({ texture: undefined })}>
            {tr('Remove texture')}
          </button>
        )}
        <Field
          label={tr('Texture repeat')}
          raw="×"
          value={i.textureScale ?? 1}
          change={(textureScale) => apply({ textureScale })}
        />
        {(i.group || extra.length > 0) && (
          <label className="spread">
            {tr('Apply to group')}{' '}
            <input type="checkbox" checked={group} onChange={(e) => all(e.target.checked)} />
          </label>
        )}
        <label>
          {tr('Surface preset')}{' '}
          <select
            value=""
            onChange={(e) => apply({ opacity: 1, ...finishes[e.target.value as keyof typeof finishes] })}
          >
            <option disabled value="">
              {tr('Choose preset…')}{' '}
            </option>
            {Object.keys(finishes).map((name) => (
              <option key={name} value={name}>
                {tr(name)}
              </option>
            ))}
          </select>
        </label>
        <div className="row">
          <Field
            label={tr('Roughness')}
            raw="%"
            value={Math.round((i.roughness ?? 0.84) * 100)}
            change={(v) => apply({ roughness: v / 100 })}
          />
          <Field
            label={tr('Metalness')}
            raw="%"
            value={Math.round((i.metalness ?? 0) * 100)}
            change={(v) => apply({ metalness: v / 100 })}
          />
        </div>
        <label>
          {tr('Sample another item')}{' '}
          <select
            value=""
            onChange={(e) => {
              const from = p.items.find((t) => t.id === e.target.value)
              if (from)
                apply({
                  finish: from.finish,
                  roughness: from.roughness,
                  metalness: from.metalness,
                  texture: from.texture,
                  textureScale: from.textureScale,
                  mapping: from.mapping,
                  opacity: from.opacity,
                })
            }}
          >
            <option value="" disabled>
              {tr('Choose finish…')}{' '}
            </option>
            {p.items
              .filter((t) => t.id !== i.id)
              .map((t, n) => (
                <option key={t.id} value={t.id}>
                  {tr(t.name)} · {n + 1}
                </option>
              ))}
          </select>
        </label>
      </details>
    </section>
  )
}
