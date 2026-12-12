import { tr } from '@dar/i18n'
import { useState } from 'react'
import { Sun, Trash2 } from 'lucide-react'
import { edit, report, set, useStudio } from '@dar/editor-core'
import { mansoura, sun } from '@dar/lighting'
import type { Daylight } from '@dar/domain'
import { sceneAPI } from '@dar/renderer-3d/bridge'
import { Field, Menu } from './Controls'
import { desktop, encode } from '@dar/persistence/native'
import { invoke } from '@tauri-apps/api/core'
import { download } from './download'
export function Views() {
  const { p, section, roof, isolate, mode, adaptive } = useStudio()
  const d = p.daylight ?? mansoura
  const [name, title] = useState('')
  const patch = (data: Partial<Daylight>) =>
    edit((p) => {
      p.daylight = { ...d, ...data }
    })
  return (
    <Menu label={tr('Light and cameras')} trigger={<Sun />}>
      <h3>{tr('Daylight')}</h3>
      <label className="spread">
        {tr('Solar preview')}
        <input
          type="checkbox"
          checked={!!p.daylight}
          onChange={(e) =>
            edit((p) => {
              if (e.target.checked) p.daylight = mansoura
              else delete p.daylight
            })
          }
        />
      </label>
      {p.daylight && (
        <>
          <div className="row">
            <Field
              label={tr('Latitude')}
              raw="°"
              value={d.latitude}
              change={(latitude) => patch({ latitude })}
            />
            <Field
              label={tr('Longitude')}
              raw="°"
              value={d.longitude}
              change={(longitude) => patch({ longitude })}
            />
          </div>
          <div className="row">
            <Field label={tr('North')} raw="°" value={d.north} change={(north) => patch({ north })} />
            <Field label={tr('UTC offset')} raw="h" value={d.zone} change={(zone) => patch({ zone })} />
          </div>
          <label>
            {tr('Date')}
            <input type="date" value={d.date} onChange={(e) => patch({ date: e.target.value })} />
          </label>
          <label>
            {tr('Local time ·')} {Math.floor(d.hour)}:
            {String(Math.round((d.hour % 1) * 60)).padStart(2, '0')}
            <input
              type="range"
              min="0"
              max="23.75"
              step=".25"
              value={d.hour}
              onChange={(e) => patch({ hour: Number(e.target.value) })}
            />
          </label>
          <p>
            {tr('Solar elevation ·')} {sun(d).altitude.toFixed(1)}°
          </p>
          <button className="wide" onClick={() => patch(mansoura)}>
            {tr('Reset to Mansoura')}
          </button>
          <p>{tr('Visual approximation. Set the UTC offset for the chosen date.')}</p>
        </>
      )}
      {mode !== 'Plan' && mode !== 'Walk' && (
        <>
          <h3>{tr('Camera')}</h3>
          <label className="spread">
            {tr('Adaptive resolution')}
            <input type="checkbox" checked={adaptive} onChange={() => set({ adaptive: !adaptive })} />
          </label>
          <label className="spread">
            {tr('Show ceilings')}
            <input type="checkbox" checked={roof} onChange={() => set({ roof: !roof })} />
          </label>
          <label>
            {tr('Isolate room')}
            <select
              aria-label={tr('Isolate room')}
              value={isolate}
              onChange={(e) => set({ isolate: e.target.value })}
            >
              <option value="">{tr('Entire project')}</option>
              {p.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {tr(r.name)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('Section height ·')} {section ? section + ' ' + tr('mm') : tr('Off')}
            <input
              type="range"
              min="0"
              max="4500"
              step="50"
              value={section}
              onChange={(e) => set({ section: Number(e.target.value) })}
            />
          </label>
          <input
            placeholder={tr('Camera name')}
            aria-label={tr('Camera name')}
            maxLength={100}
            value={name}
            onChange={(e) => title(e.target.value)}
          />
          <button
            className="wide"
            disabled={!name.trim()}
            onClick={() => {
              const view = sceneAPI.capture?.(name.trim())
              if (
                view &&
                edit((p) => {
                  ;(p.cameras ??= []).push(view)
                })
              )
                title('')
            }}
          >
            {tr('Save camera')}
          </button>
          {p.cameras?.map((c) => (
            <div key={c.id} className="spread">
              <button
                onClick={() =>
                  set({
                    cameraId: c.id,
                    mode: c.perspective ? 'Camera' : '3D',
                    fov: c.fov,
                    fit: useStudio.getState().fit + 1,
                  })
                }
              >
                {c.name}
              </button>
              <button
                aria-label={'Remove ' + c.name}
                onClick={() =>
                  edit((p) => {
                    p.cameras = p.cameras?.filter((v) => v.id !== c.id)
                  })
                }
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      )}
    </Menu>
  )
}
export function Render() {
  const { p, mode } = useStudio()
  const [width, W] = useState(1920),
    [height, H] = useState(1080),
    [samples, S] = useState(64),
    [denoise, D] = useState(true),
    [busy, B] = useState(false)
  if (mode === 'Plan') return null
  async function render(native: boolean) {
    B(true)
    try {
      const data = await sceneAPI.export?.()
      if (!data) throw Error('Wait for the scene to load')
      if (native) {
        const saved = await invoke('render_scene', {
          data: encode(new Uint8Array(await data.arrayBuffer())),
          width,
          height,
          samples,
          denoise,
        })
        if (saved) report('Blender render saved')
      } else download(data, p.name + '.glb')
    } catch (e) {
      report(e)
    } finally {
      B(false)
    }
  }
  return (
    <>
      <button
        className="action"
        disabled={busy}
        onClick={() =>
          void sceneAPI
            .png?.()
            .then((blob) => download(blob, p.name + '.png'))
            .catch(report)
        }
      >
        {tr('Viewport image (.png)')}
      </button>
      <button className="action" disabled={busy} onClick={() => void render(false)}>
        {tr('3D scene (.glb)')}
      </button>
      {desktop && (
        <details>
          <summary>{tr('Blender render')}</summary>
          <div className="row">
            <Field label={tr('Pixels wide')} raw="" value={width} change={W} />
            <Field label={tr('Pixels high')} raw="" value={height} change={H} />
          </div>
          <Field label={tr('Samples')} raw="" value={samples} change={S} />
          <label className="spread">
            {tr('Denoise')}
            <input type="checkbox" checked={denoise} onChange={() => D(!denoise)} />
          </label>
          <button className="primary wide" disabled={busy} onClick={() => void render(true)}>
            {tr(busy ? 'Rendering…' : 'Choose Blender and render')}
          </button>
        </details>
      )}
    </>
  )
}
