import { installCloseGuard } from './lifecycle'
import { tr, arabic } from '@dar/i18n'
import { lazy, Suspense, useEffect, useState } from 'react'
import {
  Box,
  Camera,
  Footprints,
  Expand,
  Focus,
  Minus,
  PanelRightOpen,
  Plus,
  SquareSplitVertical,
} from 'lucide-react'
import { bounds, line, blocks } from '@dar/geometry'
import {
  useStudio,
  get,
  set,
  fit,
  changeMode,
  copy,
  paste,
  duplicate,
  history,
  remove,
  save,
  start,
} from '@dar/editor-core'
import { Toolbar } from './Toolbar'
import { Library } from './Library'
import { Inspector } from './Inspector'
const Plan = lazy(() => import('@dar/editor-2d'))
const View = lazy(() => import('@dar/renderer-3d'))
function Mini() {
  const p = useStudio((s) => s.p),
    b = bounds(p.vertices)
  if (!p.rooms.length) return null
  return (
    <button
      className="mini"
      title={tr('Open floor plan')}
      aria-label={tr('Open floor plan')}
      onClick={() => changeMode('Plan')}
    >
      <svg viewBox={[b.x - 250, b.y - 250, b.w + 500, b.d + 500].join(' ')}>
        <g stroke="#292825">
          {p.walls.flatMap((w) => {
            const l = line(p, w)
            return blocks(p, w, 1000)
              .filter((a) => a.bottom === 0)
              .map((block, i) => {
                const a = l.point(block.start),
                  b = l.point(block.end)
                return (
                  <line
                    key={w.id + i}
                    x1={a.x}
                    x2={b.x}
                    y1={a.y}
                    y2={b.y}
                    strokeWidth={w.t + 42}
                    strokeLinecap="square"
                  />
                )
              })
          })}
          {p.items.map((i) => (
            <rect
              key={i.id}
              x={i.x - i.w / 2}
              y={i.y - i.d / 2}
              width={i.w}
              height={i.d}
              fill="#fffaf2"
              strokeWidth="49"
              transform={'rotate(' + i.angle + ' ' + i.x + ' ' + i.y + ')'}
            />
          ))}
        </g>
      </svg>
      <span>
        {tr('N')}
        <br />▲
      </span>
    </button>
  )
}
function Divider({ side }: { side: 'left' | 'right' }) {
  function resize(value: number) {
    const width = Math.max(205, Math.min(440, innerWidth * 0.3, value))
    document.documentElement.style.setProperty('--' + side + '-width', width + 'px')
  }
  const sign = (side === 'left' ? 1 : -1) * (arabic ? -1 : 1)
  const [drag, begin] = useState<{ x: number; w: number }>()
  return (
    <div
      className="divider"
      aria-label={'Resize ' + side + ' panel'}
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(e) => {
        const panel = document.querySelector(side === 'left' ? '.library' : '.inspector')!
        begin({ x: e.clientX, w: panel.clientWidth })
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (drag) resize(drag.w + (e.clientX - drag.x) * sign)
      }}
      onLostPointerCapture={() => begin(undefined)}
      onDoubleClick={() => document.documentElement.style.removeProperty('--' + side + '-width')}
    />
  )
}
export default function App() {
  const { mode, status, full, message, inspector, selected, panel } = useStudio()
  useEffect(() => {
    const unlisten = installCloseGuard()
    void start().then(async () => {
      try {
        await unlisten
      } catch (error) {
        console.error(error)
      }
      void import('./nativeCheck').then((m) => m.nativeCheck())
      if (innerWidth < 931) set({ panel: false, inspector: false })
    })
    function keys(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest('input,select,textarea,dialog,[role=dialog]')) return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (!['z', 'y', 's', 'd', 'c', 'v'].includes(k)) return
        e.preventDefault()
        if (k === 'c') copy()
        else if (k === 'v') paste()
        else if (k === 's') void save()
        else if (k === 'd') duplicate()
        else history(k === 'y' || e.shiftKey)
      } else if (k === 'delete') remove()
      else if (k === 'escape' && get().mode === 'Walk') changeMode('3D')
      else if (k === 'escape')
        set({ tool: 'Select', anchor: undefined, full: false, selected: '', extra: [] })
      else if (k === 'f') fit()
    }
    const compact = window.matchMedia('(max-width:930px)')
    const layout = () => set({ panel: !compact.matches, inspector: !compact.matches })
    compact.addEventListener('change', layout)
    window.addEventListener('keydown', keys)
    return () => {
      void unlisten.then(
        (f) => f(),
        () => {},
      )
      window.removeEventListener('keydown', keys)
      compact.removeEventListener('change', layout)
    }
  }, [])
  if (status === 'Opening') return null
  const zoom = (detail: number) => window.dispatchEvent(new CustomEvent('darzoom', { detail }))
  return (
    <div className="studio">
      {!full && <Toolbar />}
      <main>
        {!full && <Library />}
        {!full && panel && <Divider side="left" />}
        <article>
          <Suspense
            fallback={
              <div className="hint">
                {tr('Opening')} {tr(mode)}…
              </div>
            }
          >
            {mode === 'Plan' ? <Plan /> : <View />}
          </Suspense>
          {mode === '3D' && <Mini />}
          <div className="modes">
            {(
              [
                ['Plan', SquareSplitVertical],
                ['3D', Box],
                ['Walk', Footprints],
                ['Camera', Camera],
              ] as const
            ).map(([name, Icon]) => (
              <button key={name} aria-pressed={mode === name} onClick={() => changeMode(name)}>
                <Icon />
                {tr(name)}
              </button>
            ))}
          </div>
          {mode === 'Walk' && (
            <div className="hint">
              {tr('WASD · Click to look · E for door · Esc to exit')} <span id="walk-position" />
            </div>
          )}
          {mode !== 'Walk' && (
            <div className="zoom">
              {!inspector && !full && (
                <button title={tr('Show inspector')} onClick={() => set({ inspector: true })}>
                  <PanelRightOpen />
                </button>
              )}
              <button title={tr('Zoom in')} onClick={() => zoom(1.2)}>
                <Plus />
              </button>
              <button title={tr('Zoom out')} onClick={() => zoom(1 / 1.2)}>
                <Minus />
              </button>
              <button title={tr('Fit project')} onClick={fit}>
                <Focus />
              </button>
              <button title={tr('Fullscreen viewport')} onClick={() => set({ full: !get().full })}>
                <Expand />
              </button>
            </div>
          )}
        </article>
        {!full && inspector && (
          <>
            <Divider side="right" />
            <Inspector key={selected} />
          </>
        )}
      </main>
      {message && <div role="alert">{tr(message)}</div>}
    </div>
  )
}
