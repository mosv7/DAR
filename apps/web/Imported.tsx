import { tr } from '@dar/i18n'
import { useRef, useState } from 'react'
import { library } from '@dar/persistence'
import { report, set, useStudio } from '@dar/editor-core'
import { imported, catalog } from '@dar/furniture'
import { edit } from '@dar/editor-core'
import { make } from '@dar/furniture'
import { roomAnchor } from '@dar/geometry/network'
import { interior } from '@dar/geometry'

export function Imported() {
  const file = useRef<HTMLInputElement>(null)
  const [id, choose] = useState(''),
    [scale, units] = useState(1000)
  const p = useStudio((s) => s.p)
  const definition = catalog.find((a) => a.id === id)
  const dims = imported.get(id)?.map((n) => Math.round(n * scale))
  return (
    <>
      <button className="primary wide" onClick={() => file.current?.click()}>
        {tr('Import GLB or glTF')}{' '}
      </button>
      <input
        hidden
        type="file"
        accept=".glb,.gltf"
        aria-label={tr('Import model')}
        ref={file}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 8000000) throw Error('Model exceeds 8 MB')
            const { registerModel } = await import('@dar/furniture/import')
            const bytes = new Uint8Array(await f.arrayBuffer())
            const id = await registerModel(bytes)
            await library.models.put(bytes, id)
            choose(id)
            set({ category: 'Imported' })
          } catch (err) {
            report(err)
          }
        }}
      />
      <p>
        {tr(
          'Static triangle meshes with embedded buffers, up to 8 MB. Exclude textures, animations and external files.',
        )}{' '}
      </p>
      {definition && dims && (
        <>
          <label>
            {tr('Source units')}{' '}
            <select value={scale} onChange={(e) => units(Number(e.target.value))}>
              <option value={1000}>{tr('Meters')}</option>
              <option value={10}>{tr('Centimeters')}</option>
              <option value={1}>{tr('Millimeters')}</option>
            </select>
          </label>
          <p>
            {dims[0]} × {dims[2]} × {dims[1]} {tr('mm')}{' '}
          </p>
          <button
            className="wide"
            onClick={() => {
              const r = p.rooms[0]
              if (!r) {
                report('Draw a room in Plan first')
                return
              }
              const q = roomAnchor(interior(p, r))
              const item = {
                ...make(id, Math.round(q.x), Math.round(q.y)),
                w: dims[0],
                d: dims[2],
                h: dims[1],
              }
              if (
                edit((p) => {
                  p.items.push(item)
                  return item.id
                })
              )
                set({ inspector: true })
            }}
          >
            {tr('Place at this scale')}{' '}
          </button>
        </>
      )}
    </>
  )
}
