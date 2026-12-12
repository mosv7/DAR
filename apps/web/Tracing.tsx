import { tr } from '@dar/i18n'
import { useRef, useState } from 'react'
import { storeImage } from '@dar/persistence/files'
import { distance } from '@dar/geometry'
import { edit, fit, get, report, set, useStudio } from '@dar/editor-core'
import type { Reference } from '@dar/domain'
import { Field } from './Controls'
export function Tracing() {
  const { p, marks = [], tool } = useStudio(),
    r = p.reference
  const input = useRef<HTMLInputElement>(null),
    [length, update] = useState(1000)
  const patch = (data: Partial<Reference>) =>
    edit((p) => {
      Object.assign(p.reference!, data)
    })
  return (
    <section>
      <h3>{tr('Trace a plan')}</h3>
      <input
        hidden
        type="file"
        aria-label={tr('Reference image')}
        ref={input}
        accept="image/jpeg,image/png"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try {
            if (file.size > 8000000) throw Error('Choose a PNG or JPEG under 8 MB')
            const { id, ratio } = await storeImage(new Uint8Array(await file.arrayBuffer()))
            if (get().p.id !== p.id) return
            const w = Math.round(6000 / Math.max(1, ratio))
            if (
              edit((p) => {
                p.reference = {
                  id,
                  x: 0,
                  y: 0,
                  w,
                  h: Math.round(w * ratio),
                  angle: 0,
                  locked: false,
                  opacity: 0.58,
                }
              })
            ) {
              set({ tool: 'Calibrate', marks: [] })
              fit()
            }
          } catch (e) {
            report(e)
          }
        }}
      />
      {!r ? (
        <button className="wide" onClick={() => input.current?.click()}>
          {tr('Import PNG or JPEG')}{' '}
        </button>
      ) : (
        <>
          <button
            className="wide"
            onClick={() => {
              patch({ locked: !r.locked })
              set({ tool: 'Select', marks: [] })
            }}
          >
            {r.locked ? 'Unlock image' : 'Lock image'}
          </button>
          {!r.locked && (
            <>
              {tool === 'Calibrate' ? (
                <>
                  <p>
                    {tr('Mark two points on the image.')} {marks.length} {tr('of 2 selected.')}
                  </p>
                  <Field label={tr('Known distance')} value={length} change={update} />
                  <button
                    className="primary wide"
                    disabled={marks.length !== 2}
                    onClick={() => {
                      const ratio = length / distance(marks[0], marks[1])
                      if (!Number.isFinite(ratio) || ratio <= 0) {
                        report('Pick distinct points and a positive distance')
                        return
                      }
                      if (
                        patch({
                          w: Math.round(r.w * ratio),
                          h: Math.round(r.h * ratio),
                          x: Math.round(marks[0].x + (r.x - marks[0].x) * ratio),
                          y: Math.round(marks[0].y + (r.y - marks[0].y) * ratio),
                        })
                      ) {
                        set({ tool: 'Select', marks: [] })
                        fit()
                      }
                    }}
                  >
                    {tr('Apply scale')}{' '}
                  </button>
                </>
              ) : (
                <button className="wide" onClick={() => set({ tool: 'Calibrate', marks: [] })}>
                  {tr('Calibrate')}{' '}
                </button>
              )}
              <label>
                {tr('Opacity')}{' '}
                <input
                  type="range"
                  step=".05"
                  min=".05"
                  max="1"
                  value={r.opacity}
                  onChange={(e) => patch({ opacity: Number(e.target.value) })}
                />
              </label>
              <Field
                label={tr('Image rotation')}
                raw="°"
                value={r.angle}
                change={(angle) => patch({ angle })}
              />
              <div className="row">
                <Field label={tr('Image X')} short="X" value={r.x} change={(x) => patch({ x })} />
                <Field label={tr('Image Y')} short="Y" value={r.y} change={(y) => patch({ y })} />
              </div>
              <button
                className="wide"
                onClick={() => {
                  edit((p) => {
                    delete p.reference
                  })
                  set({ tool: 'Select' })
                }}
              >
                {tr('Remove image')}{' '}
              </button>
            </>
          )}
        </>
      )}
    </section>
  )
}
