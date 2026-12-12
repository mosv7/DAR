import { useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  FolderOpen,
  Import,
  Redo2,
  Settings2,
  Undo2,
  Upload,
} from 'lucide-react'
import { portable, importPortable } from '@dar/persistence/files'
import { empty, uid, type Unit } from '@dar/domain'
import { garden } from '@dar/editor-core/demo'
import { edit, get, history, load, report, save, set, useStudio } from '@dar/editor-core'
import { library } from '@dar/persistence'
import { Field, Menu, Action, TextField } from './Controls'
import { download } from './download'
import { Designs } from './Designs'
import { Estimate } from './Estimate'
import { csv } from '@dar/estimation'
export function Toolbar() {
  const { p, past, future, status, grid, cut, unit, quality, stats, exposure, eye, speed, fov } =
    useStudio()
  const [compare, show] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const [recent, update] = useState<{ id: string; name: string }[]>([])
  async function open(id: string) {
    try {
      const current = get().p
      const opened = await library.load(id)
      if (get().p === current) load(opened)
      else report('Project changed while opening. Choose the saved design again.')
    } catch (e) {
      report(e)
    }
  }
  return (
    <header>
      <strong>
        <svg
          width="35"
          height="27"
          viewBox="0 0 36 27"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="none"
        >
          <path d="M1 24V11a8.5 8.5 0 0 1 17 0v13H1zm17 0V11a8.5 8.5 0 0 1 17 0v13H18z" />
        </svg>
        DAR / Studio
      </strong>
      <div
        className="project"
        onPointerDown={() => library.recent().then(update).catch(report)}
        onFocus={() => library.recent().then(update).catch(report)}
      >
        <Menu
          label="File menu"
          trigger={
            <>
              <span>{p.name}</span>
              <ChevronDown />
            </>
          }
        >
          <TextField
            label="Project name"
            value={p.name}
            change={(name) =>
              edit((p) => {
                p.name = name
              })
            }
          />
          <Action run={() => load(empty())}>
            <FilePlus2 /> New project
          </Action>
          <Action run={() => load(garden())}>Open demo copy</Action>
          <Action run={() => load({ ...get().p, id: uid(), name: get().p.name.slice(0, 94) + ' copy' })}>
            Save as copy
          </Action>
          <Action run={() => show(true)}>Designs & walkability</Action>
          <Action run={() => file.current?.click()}>
            <Import /> Import .dar
          </Action>
          <h3>Recent projects</h3>
          {recent.map((r) => (
            <Action key={r.id} run={() => open(r.id)}>
              <FolderOpen />
              {r.name}
            </Action>
          ))}
        </Menu>
      </div>
      <input
        hidden
        type="file"
        accept=".dar"
        aria-label="Import project"
        ref={file}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 16000000) throw Error('File exceeds 16 MB')
            load(await importPortable(new Uint8Array(await f.arrayBuffer())))
          } catch (err) {
            report(err)
          }
        }}
      />
      <div className="history">
        <button title="Undo" aria-label="Undo" disabled={!past.length} onClick={() => history()}>
          <Undo2 />
        </button>
        <button title="Redo" aria-label="Redo" disabled={!future.length} onClick={() => history(true)}>
          <Redo2 />
        </button>
      </div>
      <button className="save" aria-label="Save" title="Save" onClick={() => save()}>
        {status === 'Saved' && <CheckCircle2 />}
        <span>{status}</span>
      </button>
      {compare && <Designs close={() => show(false)} />}
      <Estimate />
      <Menu label="Settings" trigger={<Settings2 />}>
        <h3>View settings</h3>
        <label>
          Units
          <select value={unit} onChange={(e) => set({ unit: e.target.value as Unit })}>
            {['mm', 'cm', 'm'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Render quality
          <select value={quality} onChange={(e) => set({ quality: e.target.value })}>
            {['Performance', 'Balanced', 'High', 'Ultra', 'Final Render'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Exposure
          <input
            type="range"
            min=".4"
            max="1.8"
            step=".05"
            value={exposure}
            onChange={(e) => set({ exposure: Number(e.target.value) })}
          />
        </label>
        <details>
          <summary>Walk settings</summary>
          <Field
            label="Eye height"
            value={eye}
            change={(eye) => set({ eye: Math.max(500, Math.min(1800, eye)) })}
          />
          <Field
            label="Movement speed"
            raw="m/s"
            value={speed}
            change={(speed) => set({ speed: Math.max(0.2, Math.min(5, speed)) })}
          />
          <Field
            label="Field of view"
            raw="°"
            value={fov}
            change={(fov) => set({ fov: Math.max(40, Math.min(105, fov)) })}
          />
        </details>
        <label className="spread">
          Dark theme
          <input
            type="checkbox"
            defaultChecked={document.documentElement.classList.contains('dark')}
            onChange={(e) => document.documentElement.classList.toggle('dark', e.target.checked)}
          />
        </label>
        <label className="spread">
          Plan grid
          <input type="checkbox" checked={grid} onChange={() => set({ grid: !grid })} />
        </label>
        <label className="spread">
          Cutaway
          <input type="checkbox" checked={cut} onChange={() => set({ cut: !cut })} />
        </label>
        <label className="spread">
          Live 3D metrics
          <input type="checkbox" checked={stats} onChange={() => set({ stats: !stats })} />
        </label>
      </Menu>
      <div className="export">
        <Menu
          label="Export"
          trigger={
            <>
              <Upload />
              <span>Export</span>
            </>
          }
        >
          <Action
            run={() =>
              void portable(p)
                .then((blob) => download(blob, p.name + '.dar'))
                .catch(report)
            }
          >
            Portable project (.dar)
          </Action>
          <Action
            run={() => {
              const rows = p.items.map((i) => [
                i.name,
                i.brand ?? '',
                i.supplier ?? '',
                i.w,
                i.d,
                i.h,
                i.quantity ?? 1,
                i.price,
                i.url,
              ])
              download(
                csv([
                  [
                    'Item',
                    'Brand',
                    'Supplier',
                    'Width mm',
                    'Depth mm',
                    'Height mm',
                    'Quantity',
                    'EGP',
                    'URL',
                  ],
                  ...rows,
                ]),
                p.name + '.csv',
              )
            }}
          >
            Furniture list (.csv)
          </Action>
        </Menu>
      </div>
    </header>
  )
}
