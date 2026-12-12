import { tr } from '@dar/i18n'
import { useEffect, useState } from 'react'
import {
  ChevronDown,
  Copy,
  Ellipsis,
  Lock,
  LockKeyholeOpen,
  PanelRightClose,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { Palette } from './Palette'
import { Parts } from './Parts'
import { catalog, colors, thumbnail } from '@dar/furniture'
import { join, perimeter, resizeWall, reverse } from '@dar/geometry/network'
import { Access } from './Access'
import { Cabinet } from './Cabinet'
import {
  ceilingPlane,
  area,
  corners,
  split,
  addOpening,
  bounds,
  holes,
  interior,
  line,
  net,
} from '@dar/geometry'
import { swingObstruction } from '@dar/spatial-analysis/walking'
import { gaps } from '@dar/spatial-analysis'
import { edit, duplicate, remove, select, set, useStudio } from '@dar/editor-core'
import { rad, inUnit, type Item, type Project, type Opening, type Wall } from '@dar/domain'
import { Finish } from './Finish'
import { floorOptions } from '@dar/materials/finishes'
import { Placement } from './Placement'
import { transform } from '@dar/editor-core'
import { Menu, Field, Action, TextField } from './Controls'
function InspectorTitle({ name, item, deletable }: { name: string; item?: Item; deletable?: boolean }) {
  return (
    <div className="spread">
      <h2>{tr(name)}</h2>
      <Menu label={tr('Object actions')} trigger={<Ellipsis />}>
        {item && (
          <>
            <Action run={duplicate}>
              <Copy /> {tr('Duplicate')}{' '}
            </Action>
            <Action run={() => edit((p) => transform(p, item.id, { locked: !item.locked }))}>
              <Lock />
              {tr(item.locked ? 'Unlock' : 'Lock')}
            </Action>
          </>
        )}
        {(deletable || (item && !item.locked)) && (
          <Action run={remove}>
            <Trash2 /> {tr(item?.group ? 'Delete group' : 'Delete')}
          </Action>
        )}
        <Action run={() => set({ inspector: false })}>
          <PanelRightClose /> {tr('Hide inspector')}{' '}
        </Action>
      </Menu>
    </div>
  )
}
const names = ['Ivory', 'Oat', 'Olive', 'Sand', 'Petrol', 'Terracotta', 'Linen', 'Stone']
function Preview({ i }: { i: Item }) {
  const {
    model,
    finish,
    w,
    d,
    h,
    roughness,
    metalness,
    cabinet,
    texture,
    textureScale,
    mapping,
    opacity,
    parts,
  } = i
  const original = catalog.find((a) => a.id === model)!
  const [src, update] = useState(thumbnail(model))
  useEffect(() => {
    if (
      !parts &&
      !opacity &&
      !mapping &&
      !texture &&
      !textureScale &&
      !cabinet &&
      roughness === undefined &&
      metalness === undefined &&
      original.finish === finish &&
      original.w === w &&
      original.d === d &&
      original.h === h
    ) {
      update(thumbnail(model))
      return
    }
    let live = true
    import('@dar/furniture/preview')
      .then(({ renderCatalog }) => {
        if (live)
          update(
            renderCatalog({
              model,
              finish,
              w,
              d,
              h,
              roughness,
              metalness,
              cabinet,
              texture,
              textureScale,
              mapping,
              opacity,
              parts,
            })[model],
          )
      })
      .catch(() => update('./models/' + model + '.webp'))
    return () => {
      live = false
    }
  }, [
    model,
    finish,
    w,
    d,
    h,
    original,
    roughness,
    metalness,
    cabinet,
    texture,
    textureScale,
    mapping,
    opacity,
    parts,
  ])
  return (
    <div className="preview">
      <img src={src} alt={tr(i.name)} />
    </div>
  )
}
function ObjectPanel({ p, i }: { p: Project; i: Item }) {
  const [scale, toggle] = useState(false),
    unit = useStudio((s) => s.unit)
  const patch = (values: Partial<Item>) => edit((draft) => transform(draft, i.id, values))
  const distances = gaps(p, i)
  return (
    <>
      <InspectorTitle name={i.name} item={i} />
      <Preview i={i} />
      {i.locked && (
        <button className="wide" onClick={() => patch({ locked: false })}>
          <Lock /> {tr('Locked · Unlock')}{' '}
        </button>
      )}
      <fieldset disabled={i.locked}>
        {['lamp', 'pendant', 'sconce', 'floorlamp', 'spot', 'led', 'ceilinglight'].includes(i.model) && (
          <section>
            <h3>{tr('Light source')}</h3>
            <label className="spread">
              {tr('Power')}
              <input
                type="checkbox"
                checked={!!i.light}
                onChange={(e) =>
                  patch({ light: e.target.checked ? { kelvin: 3000, lumens: 650 } : undefined })
                }
              />
            </label>
            {i.light && (
              <div className="row">
                <Field
                  label={tr('Temperature')}
                  raw="K"
                  value={i.light.kelvin}
                  change={(kelvin) => patch({ light: { ...i.light!, kelvin } })}
                />
                <Field
                  label={tr('Light output')}
                  raw="lm"
                  value={i.light.lumens}
                  change={(lumens) => patch({ light: { ...i.light!, lumens } })}
                />
              </div>
            )}
          </section>
        )}
        <section>
          <div className="spread">
            <h3>{tr('Dimensions')}</h3>
            <button
              title={tr('Proportional scaling')}
              aria-label={tr('Proportional scaling')}
              aria-pressed={scale}
              onClick={() => toggle(!scale)}
            >
              {scale ? <Lock /> : <LockKeyholeOpen />}
            </button>
          </div>
          <div className="row">
            {(['w', 'd', 'h'] as const).map((key, j) => (
              <Field
                key={key}
                label={['Width', 'Depth', 'Height'][j]}
                short={key.toUpperCase()}
                value={i[key]}
                change={(n) => {
                  const ratio = n / i[key]
                  patch(
                    scale
                      ? {
                          w: Math.round(i.w * ratio),
                          d: Math.round(i.d * ratio),
                          h: Math.round(i.h * ratio),
                        }
                      : { [key]: n },
                  )
                }}
              />
            ))}
          </div>
        </section>
        <section>
          <div className="spread">
            <h3>{tr(['sofa', 'bed', 'pouf', 'chair'].includes(i.model) ? 'Upholstery' : 'Finish')}</h3>
            <label className="custom">
              {tr(names[colors.indexOf(i.finish)] ?? 'Custom')}
              <input
                aria-label={tr('Custom color')}
                type="color"
                value={i.finish}
                onChange={(e) => patch({ finish: e.target.value })}
              />
              <ChevronDown />
            </label>
          </div>
          <div className="swatches">
            {colors.map((c, j) => (
              <button
                aria-label={tr(names[j])}
                title={tr(names[j])}
                key={c}
                style={{ backgroundColor: c }}
                aria-pressed={c === i.finish}
                onClick={() => patch({ finish: c })}
              />
            ))}
          </div>
          <Palette
            apply={(finish) => patch({ finish })}
            preview={(finish) => <Preview i={{ ...i, finish }} />}
          />
        </section>
        <section>
          <h3>{tr('Rotation')}</h3>
          <div className="row rotation">
            <Field
              short=""
              label={tr('Rotation')}
              raw="°"
              value={i.angle}
              change={(angle) => patch({ angle })}
            />
            <button
              aria-label={tr('Rotate clockwise')}
              onClick={() => patch({ angle: (i.angle + 90) % 360 })}
            >
              <RotateCw />
            </button>
            <button
              aria-label={tr('Rotate counterclockwise')}
              onClick={() => patch({ angle: (i.angle + 270) % 360 })}
            >
              <RotateCcw />
            </button>
          </div>
        </section>
        <section>
          <details open>
            <summary>{tr('Wall clearance')}</summary>
            <div className="clearance">
              <svg viewBox="0 0 240 138">
                <g fill="none" stroke="currentColor" strokeWidth="1.1">
                  <rect x="76" y="42" width="88" height="54" rx="4" />
                  <path d="M80 54h80M87 54v40m66-40v40M120 54v40M120 19v18m-3-3 3 3 3-3M120 101v17m-3-3 3 3 3-3M44 69h27l-4-3m4 3-4 3M169 69h27l-4-3m4 3-4 3" />
                </g>
              </svg>
              {distances.map((v, j) => (
                <span key={j}>{v === null ? '—' : inUnit(v, unit) + ' ' + tr(unit)}</span>
              ))}
            </div>
          </details>
        </section>
        <section>
          <h3>{tr('Position')}</h3>
          <div className="row">
            {(['x', 'y', 'e'] as const).map((k, j) => (
              <Field
                key={k}
                label={['X', 'Y', 'Elevation'][j]}
                value={i[k]}
                change={(v) => patch({ [k]: v })}
              />
            ))}
          </div>
        </section>
        <Parts i={i} patch={patch} />
        <Finish i={i} />
        <Cabinet i={i} patch={patch} />
        <Placement p={p} i={i} />
        <Access p={p} i={i} />
        <section>
          <h3>{tr('Product')}</h3>
          <TextField label={tr('Name')} value={i.name} change={(name) => patch({ name })} />
          <Field
            label={tr('Price')}
            raw="EGP"
            value={i.price}
            change={(price) => patch({ price })}
            clear={() => patch({ price: null })}
          />
          <Field
            label={tr('Purchase quantity')}
            raw=""
            value={i.quantity ?? 1}
            change={(quantity) => patch({ quantity })}
          />
          <TextField label={tr('Brand')} value={i.brand ?? ''} change={(brand) => patch({ brand })} />
          <TextField
            label={tr('Supplier')}
            value={i.supplier ?? ''}
            change={(supplier) => patch({ supplier })}
          />
          <TextField label={tr('Product URL')} value={i.url} change={(url) => patch({ url })} />
        </section>
      </fieldset>
    </>
  )
}
function WallPanel({ p, w }: { p: Project; w: Wall }) {
  const { angle, len } = line(p, w)
  const patch = (values: Partial<Wall>) =>
    edit((p) => {
      Object.assign(p.walls.find((a) => a.id === w.id)!, values)
    })
  return (
    <>
      <InspectorTitle name="Wall" deletable={!w.locked} />
      <button className="wide" aria-pressed={!!w.locked} onClick={() => patch({ locked: !w.locked })}>
        <Lock />
        {tr(w.locked ? 'Unlock wall' : 'Lock wall')}
      </button>
      <section>
        <h3>{tr('Dimensions')}</h3>
        <div className="row">
          <Field
            label={tr('Length')}
            value={Math.round(len)}
            change={(n) =>
              edit((p) => {
                if (n <= 0) throw Error('Enter a positive wall length')
                resizeWall(p, w, n, angle)
              })
            }
          />
          <Field
            label={tr('Angle')}
            raw="°"
            value={Math.round((angle * 180) / Math.PI)}
            change={(n) => edit((p) => resizeWall(p, w, len, rad(n)))}
          />
        </div>
        <div className="row">
          <Field label={tr('Thickness')} value={w.t} change={(t) => patch({ t })} />
          <Field label={tr('Height')} value={w.h} change={(h) => patch({ h })} />
        </div>
        <button
          className="wide"
          onClick={() => edit((p) => reverse(p, p.walls.find((v) => v.id === w.id)!))}
        >
          {tr('Reverse direction')}{' '}
        </button>
        <button
          className="wide"
          onClick={() =>
            edit((p) => {
              const pt = line(p, w).point(len / 2)
              split(
                p,
                p.walls.find((v) => v.id === w.id)!,
                { x: Math.round(pt.x), y: Math.round(pt.y) },
                0.71,
              )
            })
          }
        >
          {tr('Split at midpoint')}{' '}
        </button>
        {[w.a, w.b].map((id, j) => (
          <button
            key={id}
            className="wide"
            onClick={() => edit((p) => join(p, p.vertices.find((v) => v.id === id)!))}
          >
            {tr('Join at')} {tr(j ? 'end' : 'start')}
          </button>
        ))}
      </section>
      <section>
        <h3>{tr('Wall faces')}</h3>
        {(['left', 'right'] as const).map((k) => (
          <label key={k} className="spread">
            {tr(k === 'left' ? 'Left' : 'Right')} {tr('finish')}{' '}
            <input type="color" value={w[k]} onChange={(e) => patch({ [k]: e.target.value })} />
          </label>
        ))}
      </section>
      <section>
        <h3>{tr('Openings')}</h3>
        {holes(p, w).map((o) => (
          <button className="action" key={o.id} onClick={() => select(o.id)}>
            {tr(o.kind)} · {o.w} {tr('mm')}{' '}
          </button>
        ))}
        {(['door', 'window'] as const).map((kind) => (
          <button className="wide" key={kind} onClick={() => edit((p) => addOpening(p, w, kind).id)}>
            {tr('Add')} {tr(kind)}
          </button>
        ))}
      </section>
    </>
  )
}
function OpeningPanel({ o }: { o: Opening }) {
  const p = useStudio((s) => s.p)
  const obstruction =
    o.kind === 'door'
      ? swingObstruction(p, p.walls.find((w) => w.id === o.wall)!, o)
      : new Map<string, number>()
  const patch = (values: Partial<Opening>) =>
    edit((p) => {
      Object.assign(p.openings.find((t) => t.id === o.id)!, values)
    })
  return (
    <>
      <InspectorTitle name={o.kind[0].toUpperCase() + o.kind.slice(1)} deletable />
      <section>
        <div className="row">
          <Field label={tr('Opening width')} short="Width" value={o.w} change={(w) => patch({ w })} />
          <Field label={tr('Opening height')} short="Height" value={o.h} change={(h) => patch({ h })} />
        </div>
        <Field label={tr('Center from wall start')} value={o.at} change={(at) => patch({ at })} />
        {o.kind === 'window' && (
          <Field label={tr('Sill')} value={o.sill} change={(sill) => patch({ sill })} />
        )}
        {o.kind === 'door' && (
          <>
            <button className="wide" onClick={() => patch({ open: !o.open })}>
              {tr(o.open ? 'Close' : 'Open')} {tr('door')}{' '}
            </button>
            <button className="wide" onClick={() => patch({ flip: !o.flip })}>
              {tr('Reverse swing')}{' '}
            </button>
            {[...obstruction].map(([id, angle]) => (
              <p className="warning" key={id}>
                {tr('Swing meets')} {p.items.find((i) => i.id === id)?.name} {tr('at about')} {angle}
                {tr('°. Move it clear of the door.')}{' '}
              </p>
            ))}
          </>
        )}
        <button className="wide" onClick={() => select(o.wall)}>
          {tr('Select wall')}{' '}
        </button>
      </section>
    </>
  )
}
export function Inspector() {
  const { p, selected: id, unit } = useStudio()
  const i = p.items.find((v) => v.id === id),
    w = p.walls.find((v) => v.id === id),
    o = p.openings.find((v) => v.id === id),
    r = p.rooms.find((v) => v.id === id)
  const pts = r ? interior(p, r) : [],
    b = bounds(pts)
  return (
    <aside className="inspector">
      {i ? (
        <ObjectPanel key={i.id} p={p} i={i} />
      ) : w ? (
        <WallPanel p={p} w={w} />
      ) : o ? (
        <OpeningPanel o={o} />
      ) : r ? (
        <>
          <InspectorTitle name={r.name} deletable />
          <section>
            <TextField
              label={tr('Room name')}
              value={r.name}
              change={(name) =>
                edit((p) => {
                  p.rooms.find((r) => r.id === id)!.name = name
                })
              }
            />
            <h3>{tr('Net floor area')}</h3>
            <strong>
              {net(p, r).toFixed(2)} {tr('m²')}
            </strong>
            <p>
              {tr('Gross ·')} {(area(corners(p, r)) / 1e6).toFixed(2)} {tr('m²')}
            </p>
            <p>
              {inUnit(Math.round(b.w), unit)} × {inUnit(Math.round(b.d), unit)} {tr(unit)}{' '}
              {tr('inner bounds')}{' '}
            </p>
            <p>
              {tr('Perimeter ·')} {(perimeter(pts) / 1000).toFixed(2)} {tr('m')}
            </p>
            <label className="spread">
              {tr('Outdoor floor')}{' '}
              <input
                type="checkbox"
                checked={!!r.outdoor}
                onChange={(e) =>
                  edit((p) => {
                    p.rooms.find((t) => t.id === id)!.outdoor = e.target.checked
                  })
                }
              />
            </label>
            {!r.outdoor && (
              <>
                <Field
                  label={tr('Ceiling drop')}
                  value={r.drop ?? 0}
                  change={(drop) =>
                    edit((p) => {
                      p.rooms.find((t) => t.id === id)!.drop = drop
                    })
                  }
                />
                <Field
                  label={tr('Ceiling fall')}
                  value={r.slope?.fall ?? 0}
                  change={(fall) =>
                    edit((p) => {
                      const room = p.rooms.find((t) => t.id === id)!
                      if (fall) room.slope = { fall, axis: room.slope?.axis ?? 'East' }
                      else delete room.slope
                    })
                  }
                />
                {r.slope && (
                  <>
                    <label>
                      {tr('Low side')}
                      <select
                        value={r.slope.axis}
                        onChange={(e) =>
                          edit((p) => {
                            p.rooms.find((t) => t.id === id)!.slope!.axis = e.target
                              .value as NonNullable<typeof r.slope>['axis']
                          })
                        }
                      >
                        {['East', 'West', 'North', 'South'].map((s) => (
                          <option value={s} key={s}>
                            {tr(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>
                      {tr('Lowest height')} · {inUnit(ceilingPlane(p, r).min, unit)} {tr(unit)}
                    </p>
                  </>
                )}
                <button
                  className="wide"
                  onClick={() =>
                    set({
                      mode: 'Camera',
                      roof: true,
                      isolate: r.id,
                      cameraId: '',
                      section: 0,
                      tool: 'Select',
                      anchor: undefined,
                    })
                  }
                >
                  {tr('Preview ceiling')}
                </button>
              </>
            )}
            <div className="row">
              <Field
                label={tr('Tile scale')}
                raw="×"
                value={r.repeat ?? 1}
                change={(repeat) =>
                  edit((p) => {
                    p.rooms.find((t) => t.id === id)!.repeat = repeat
                  })
                }
              />
              <Field
                label={tr('Pattern angle')}
                raw="°"
                value={r.rotation ?? 0}
                change={(rotation) =>
                  edit((p) => {
                    p.rooms.find((t) => t.id === id)!.rotation = rotation
                  })
                }
              />
            </div>
            {!r.outdoor && (
              <label className="spread">
                {tr('Ceiling color')}{' '}
                <input
                  type="color"
                  value={r.ceiling}
                  onChange={(e) =>
                    edit((p) => {
                      p.rooms.find((t) => t.id === id)!.ceiling = e.target.value
                    })
                  }
                />
              </label>
            )}
            <label>
              {tr('Flooring')}{' '}
              <select
                value={r.floor}
                onChange={(e) =>
                  edit((p) => {
                    p.rooms.find((t) => t.id === id)!.floor = e.target.value
                  })
                }
              >
                {floorOptions.map((f) => (
                  <option key={f} value={f}>
                    {tr(f)}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <section>
            <h3>{tr('Walls')}</h3>
            {p.walls
              .filter((w) => r.loop.includes(w.a) && r.loop.includes(w.b))
              .map((w, j) => (
                <button key={w.id} className="action" onClick={() => select(w.id)}>
                  {tr('Wall')} {j + 1} · {inUnit(Math.round(line(p, w).len), unit)} {tr(unit)}
                </button>
              ))}
          </section>
        </>
      ) : (
        <>
          <InspectorTitle name="Apartment" />
          <section>
            <h3>{tr('Net floor area')}</h3>
            <strong>
              {p.rooms.reduce((s, r) => s + net(p, r), 0).toFixed(2)} {tr('m²')}
            </strong>
            <p>
              {p.rooms.length} {tr('rooms ·')} {p.items.length} {tr('objects')}{' '}
            </p>
          </section>
        </>
      )}
      <section>
        <h3>{tr('Furniture subtotal')}</h3>
        <b>
          {p.items.reduce((s, i) => s + (i.price ?? 0) * (i.quantity ?? 1), 0).toLocaleString('en-US')}{' '}
          {tr('EGP')}{' '}
        </b>
        {p.items.some((i) => i.price === null) && (
          <p>
            {p.items.filter((i) => i.price === null).length} {tr('items without prices')}
          </p>
        )}
      </section>
      <section>
        <h3>{tr('Project objects')}</h3>
        {[...p.rooms, ...p.openings, ...p.items].map((t) => (
          <button key={t.id} className="action" onClick={() => select(t.id)}>
            {'name' in t ? tr(t.name) : tr(t.kind) + ' · ' + t.w + ' mm'}
          </button>
        ))}
      </section>
    </aside>
  )
}
