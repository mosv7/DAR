import { arabic, tr } from '@dar/i18n'
import { useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  Import,
  Redo2,
  Settings2,
  Undo2,
  Upload,
} from 'lucide-react'
import { Thumbnail } from './Thumbnail'
import { portable, importPortable } from '@dar/persistence/files'
import { empty, uid, type Unit } from '@dar/domain'
import { garden } from '@dar/editor-core/demo'
import { edit, get, history, load, report, save, set, useStudio } from '@dar/editor-core'
import { library } from '@dar/persistence'
import { Field, Menu, Action, TextField } from './Controls'
import { download } from './download'
import { Designs } from './Designs'
import { Views, Render } from './Views'
import { Estimate } from './Estimate'
import { csv } from '@dar/estimation'
export function Toolbar() {
  const { p, past, future, status, grid, cut, unit, quality, stats, exposure, eye, speed, fov } =
    useStudio()
  const [compare, show] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const [recent, update] = useState<{ id: string; name: string }[]>([])
  async function recover() {
    try {
      const previous = await library.previous(p.id)
      if (!previous) {
        report('No previous saved version')
        return
      }
      load({ ...previous, id: uid(), name: previous.name.slice(0, 85) + ' recovered' })
    } catch (error) {
      report(error)
    }
  }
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
        {tr('DAR / Studio')}{' '}
      </strong>
      <div
        className="project"
        onPointerDown={() => library.recent().then(update).catch(report)}
        onFocus={() => library.recent().then(update).catch(report)}
      >
        <Menu
          label={tr('File menu')}
          trigger={
            <>
              <span dir="auto" title={p.name}>
                {p.name}
              </span>
              <ChevronDown />
            </>
          }
        >
          <TextField
            label={tr('Project name')}
            value={p.name}
            change={(name) =>
              edit((p) => {
                p.name = name
              })
            }
          />
          <Action run={() => load(empty())}>
            <FilePlus2 /> {tr('New project')}{' '}
          </Action>
          <Action run={() => load(garden())}>{tr('Open demo copy')}</Action>
          <Action run={() => load({ ...get().p, id: uid(), name: get().p.name.slice(0, 94) + ' copy' })}>
            {tr('Save as copy')}{' '}
          </Action>
          <Action run={() => void recover()}>{tr('Recover previous save as copy')}</Action>
          <Action run={() => show(true)}>{tr('Designs & walkability')}</Action>
          <Action run={() => file.current?.click()}>
            <Import /> {tr('Import .dar')}{' '}
          </Action>
          <h3>{tr('Recent projects')}</h3>
          {recent.map((r) => (
            <Action key={r.id} run={() => open(r.id)}>
              <Thumbnail id={r.id} />
              {tr(r.name)}
            </Action>
          ))}
        </Menu>
      </div>
      <input
        hidden
        type="file"
        accept=".dar"
        aria-label={tr('Import project')}
        ref={file}
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 16000000) throw Error('File exceeds 16 MB')
            const current = get().p
            const project = await importPortable(new Uint8Array(await f.arrayBuffer()))
            await library.save(project)
            if (get().p === current) load(project)
            else report('Imported design saved to Recent projects')
          } catch (err) {
            report(err)
          }
        }}
      />
      <div className="history">
        <button
          title={tr('Undo')}
          aria-label={tr('Undo')}
          disabled={!past.length}
          onClick={() => history()}
        >
          <Undo2 />
        </button>
        <button
          title={tr('Redo')}
          aria-label={tr('Redo')}
          disabled={!future.length}
          onClick={() => history(true)}
        >
          <Redo2 />
        </button>
      </div>
      <button className="save" aria-label={tr('Save')} title={tr('Save')} onClick={() => save()}>
        {status === 'Saved' && <CheckCircle2 />}
        <span>{tr(status)}</span>
      </button>
      {compare && <Designs close={() => show(false)} />}
      <Views />
      <Estimate />
      <Menu label={tr('Settings')} trigger={<Settings2 />}>
        <h3>{tr('View settings')}</h3>
        <label>
          Language / اللغة
          <select
            aria-label="Language / اللغة"
            value={arabic ? 'ar' : 'en'}
            onChange={async (e) => {
              const lang = e.target.value
              await save()
              if (get().status === 'Saved') {
                localStorage.setItem('dar.language', lang)
                location.reload()
              }
            }}
          >
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </label>
        <label>
          {tr('Units')}{' '}
          <select value={unit} onChange={(e) => set({ unit: e.target.value as Unit })}>
            {['mm', 'cm', 'm'].map((v) => (
              <option key={v} value={v}>
                {tr(v)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Render quality')}{' '}
          <select value={quality} onChange={(e) => set({ quality: e.target.value })}>
            {['Performance', 'Balanced', 'High', 'Ultra', 'Final Render'].map((v) => (
              <option key={v} value={v}>
                {tr(v)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Exposure')}{' '}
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
          <summary>{tr('Walk settings')}</summary>
          <Field
            label={tr('Eye height')}
            value={eye}
            change={(eye) => set({ eye: Math.max(500, Math.min(1800, eye)) })}
          />
          <Field
            label={tr('Movement speed')}
            raw="m/s"
            value={speed}
            change={(speed) => set({ speed: Math.max(0.2, Math.min(5, speed)) })}
          />
          <Field
            label={tr('Field of view')}
            raw="°"
            value={fov}
            change={(fov) => set({ fov: Math.max(40, Math.min(105, fov)) })}
          />
        </details>
        <label className="spread">
          {tr('Dark theme')}{' '}
          <input
            type="checkbox"
            defaultChecked={document.documentElement.classList.contains('dark')}
            onChange={(e) => document.documentElement.classList.toggle('dark', e.target.checked)}
          />
        </label>
        <label className="spread">
          {tr('Plan grid')}{' '}
          <input type="checkbox" checked={grid} onChange={() => set({ grid: !grid })} />
        </label>
        <label className="spread">
          {tr('Cutaway')} <input type="checkbox" checked={cut} onChange={() => set({ cut: !cut })} />
        </label>
        <label className="spread">
          {tr('Live 3D metrics')}{' '}
          <input type="checkbox" checked={stats} onChange={() => set({ stats: !stats })} />
        </label>
      </Menu>
      <div className="export">
        <Menu
          label={tr('Export')}
          trigger={
            <>
              <Upload />
              <span>{tr('Export')}</span>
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
            {tr('Portable project (.dar)')}{' '}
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
            {tr('Furniture list (.csv)')}{' '}
          </Action>
          <Render />
        </Menu>
      </div>
    </header>
  )
}
