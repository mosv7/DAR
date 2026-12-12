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
import { catalog, colors, thumbnail } from '@dar/furniture'
import { join, perimeter, resizeWall, reverse } from '@dar/geometry/network'
import { area, corners, split, addOpening, bounds, holes, interior, line, net } from '@dar/geometry'
import { swingObstruction } from '@dar/spatial-analysis/walking'
import { gaps } from '@dar/spatial-analysis'
import { edit, duplicate, remove, select, set, useStudio } from '@dar/editor-core'
import { rad, inUnit, type Item, type Project, type Opening, type Wall } from '@dar/domain'
import { Finish } from './Finish'
import { floorOptions } from '@dar/materials/finishes'
import { Placement } from './Placement'
import { transform } from '@dar/editor-core/items'
import { Menu, Field, Action, TextField } from './Controls'
function InspectorTitle({ name, item, deletable }: { name: string; item?: Item; deletable?: boolean }) {
  return (
    <div className="spread">
      <h2>{name}</h2>
      <Menu label="Object actions" trigger={<Ellipsis />}>
        {item && (
          <>
            <Action run={duplicate}>
              <Copy /> Duplicate
            </Action>
            <Action run={() => edit((p) => transform(p, item.id, { locked: !item.locked }))}>
              <Lock />
              {item.locked ? 'Unlock' : 'Lock'}
            </Action>
          </>
        )}
        {(deletable || (item && !item.locked)) && (
          <Action run={remove}>
            <Trash2 /> {item?.group ? 'Delete group' : 'Delete'}
          </Action>
        )}
        <Action run={() => set({ inspector: false })}>
          <PanelRightClose /> Hide inspector
        </Action>
      </Menu>
    </div>
  )
}
const names = ['Ivory', 'Oat', 'Olive', 'Sand', 'Petrol', 'Terracotta', 'Linen', 'Stone']
function Preview({ i }: { i: Item }) {
  const { model, finish, w, d, h, roughness, metalness } = i
  const original = catalog.find((a) => a.id === model)!
  const [src, update] = useState(thumbnail(model))
  useEffect(() => {
    if (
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
        if (live) update(renderCatalog({ model, finish, w, d, h, roughness, metalness })[model])
      })
      .catch(() => update('./models/' + model + '.webp'))
    return () => {
      live = false
    }
  }, [model, finish, w, d, h, original, roughness, metalness])
  return (
    <div className="preview">
      <img src={src} alt={i.name} />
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
          <Lock /> Locked · Unlock
        </button>
      )}
      <fieldset disabled={i.locked}>
        <section>
          <div className="spread">
            <h3>Dimensions</h3>
            <button
              title="Proportional scaling"
              aria-label="Proportional scaling"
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
            <h3>{['sofa', 'bed', 'pouf', 'chair'].includes(i.model) ? 'Upholstery' : 'Finish'}</h3>
            <label className="custom">
              {names[colors.indexOf(i.finish)] ?? 'Custom'}
              <input
                aria-label="Custom color"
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
                aria-label={names[j]}
                title={names[j]}
                key={c}
                style={{ backgroundColor: c }}
                aria-pressed={c === i.finish}
                onClick={() => patch({ finish: c })}
              />
            ))}
          </div>
        </section>
        <section>
          <h3>Rotation</h3>
          <div className="row rotation">
            <Field
              short=""
              label="Rotation"
              raw="°"
              value={i.angle}
              change={(angle) => patch({ angle })}
            />
            <button aria-label="Rotate clockwise" onClick={() => patch({ angle: (i.angle + 90) % 360 })}>
              <RotateCw />
            </button>
            <button
              aria-label="Rotate counterclockwise"
              onClick={() => patch({ angle: (i.angle + 270) % 360 })}
            >
              <RotateCcw />
            </button>
          </div>
        </section>
        <section>
          <details open>
            <summary>Wall clearance</summary>
            <div className="clearance">
              <svg viewBox="0 0 240 138">
                <g fill="none" stroke="currentColor" strokeWidth="1.1">
                  <rect x="76" y="42" width="88" height="54" rx="4" />
                  <path d="M80 54h80M87 54v40m66-40v40M120 54v40M120 19v18m-3-3 3 3 3-3M120 101v17m-3-3 3 3 3-3M44 69h27l-4-3m4 3-4 3M169 69h27l-4-3m4 3-4 3" />
                </g>
              </svg>
              {distances.map((v, j) => (
                <span key={j}>{v === null ? '—' : inUnit(v, unit) + ' ' + unit}</span>
              ))}
            </div>
          </details>
        </section>
        <section>
          <h3>Position</h3>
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
        <Finish i={i} />
        <Placement p={p} i={i} />
        <section>
          <h3>Product</h3>
          <TextField label="Name" value={i.name} change={(name) => patch({ name })} />
          <Field
            label="Price"
            raw="EGP"
            value={i.price}
            change={(price) => patch({ price })}
            clear={() => patch({ price: null })}
          />
          <Field
            label="Purchase quantity"
            raw=""
            value={i.quantity ?? 1}
            change={(quantity) => patch({ quantity })}
          />
          <TextField label="Brand" value={i.brand ?? ''} change={(brand) => patch({ brand })} />
          <TextField
            label="Supplier"
            value={i.supplier ?? ''}
            change={(supplier) => patch({ supplier })}
          />
          <TextField label="Product URL" value={i.url} change={(url) => patch({ url })} />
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
      <InspectorTitle name="Wall" deletable />
      <section>
        <h3>Dimensions</h3>
        <div className="row">
          <Field
            label="Length"
            value={Math.round(len)}
            change={(n) =>
              edit((p) => {
                if (n <= 0) throw Error('Enter a positive wall length')
                resizeWall(p, w, n, angle)
              })
            }
          />
          <Field
            label="Angle"
            raw="°"
            value={Math.round((angle * 180) / Math.PI)}
            change={(n) => edit((p) => resizeWall(p, w, len, rad(n)))}
          />
        </div>
        <div className="row">
          <Field label="Thickness" value={w.t} change={(t) => patch({ t })} />
          <Field label="Height" value={w.h} change={(h) => patch({ h })} />
        </div>
        <button
          className="wide"
          onClick={() => edit((p) => reverse(p, p.walls.find((v) => v.id === w.id)!))}
        >
          Reverse direction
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
          Split at midpoint
        </button>
        {[w.a, w.b].map((id, j) => (
          <button
            key={id}
            className="wide"
            onClick={() => edit((p) => join(p, p.vertices.find((v) => v.id === id)!))}
          >
            Join at {j ? 'end' : 'start'}
          </button>
        ))}
      </section>
      <section>
        <h3>Wall faces</h3>
        {(['left', 'right'] as const).map((k) => (
          <label key={k} className="spread">
            {k === 'left' ? 'Left' : 'Right'} finish
            <input type="color" value={w[k]} onChange={(e) => patch({ [k]: e.target.value })} />
          </label>
        ))}
      </section>
      <section>
        <h3>Openings</h3>
        {holes(p, w).map((o) => (
          <button className="action" key={o.id} onClick={() => select(o.id)}>
            {o.kind} · {o.w} mm
          </button>
        ))}
        {(['door', 'window'] as const).map((kind) => (
          <button className="wide" key={kind} onClick={() => edit((p) => addOpening(p, w, kind).id)}>
            Add {kind}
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
          <Field label="Opening width" short="Width" value={o.w} change={(w) => patch({ w })} />
          <Field label="Opening height" short="Height" value={o.h} change={(h) => patch({ h })} />
        </div>
        <Field label="Center from wall start" value={o.at} change={(at) => patch({ at })} />
        {o.kind === 'window' && <Field label="Sill" value={o.sill} change={(sill) => patch({ sill })} />}
        {o.kind === 'door' && (
          <>
            <button className="wide" onClick={() => patch({ open: !o.open })}>
              {o.open ? 'Close' : 'Open'} door
            </button>
            <button className="wide" onClick={() => patch({ flip: !o.flip })}>
              Reverse swing
            </button>
            {[...obstruction].map(([id, angle]) => (
              <p className="warning" key={id}>
                Swing meets {p.items.find((i) => i.id === id)?.name} at about {angle}°. Move it clear of
                the door.
              </p>
            ))}
          </>
        )}
        <button className="wide" onClick={() => select(o.wall)}>
          Select wall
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
              label="Room name"
              value={r.name}
              change={(name) =>
                edit((p) => {
                  p.rooms.find((r) => r.id === id)!.name = name
                })
              }
            />
            <h3>Net floor area</h3>
            <strong>{net(p, r).toFixed(2)} m²</strong>
            <p>Gross · {(area(corners(p, r)) / 1e6).toFixed(2)} m²</p>
            <p>
              {inUnit(Math.round(b.w), unit)} × {inUnit(Math.round(b.d), unit)} {unit} inner bounds
            </p>
            <p>Perimeter · {(perimeter(pts) / 1000).toFixed(2)} m</p>
            <label className="spread">
              Outdoor floor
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
              <label className="spread">
                Ceiling color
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
              Flooring
              <select
                value={r.floor}
                onChange={(e) =>
                  edit((p) => {
                    p.rooms.find((t) => t.id === id)!.floor = e.target.value
                  })
                }
              >
                {floorOptions.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
          </section>
          <section>
            <h3>Walls</h3>
            {p.walls
              .filter((w) => r.loop.includes(w.a) && r.loop.includes(w.b))
              .map((w, j) => (
                <button key={w.id} className="action" onClick={() => select(w.id)}>
                  Wall {j + 1} · {inUnit(Math.round(line(p, w).len), unit)} {unit}
                </button>
              ))}
          </section>
        </>
      ) : (
        <>
          <InspectorTitle name="Apartment" />
          <section>
            <h3>Net floor area</h3>
            <strong>{p.rooms.reduce((s, r) => s + net(p, r), 0).toFixed(2)} m²</strong>
            <p>
              {p.rooms.length} rooms · {p.items.length} objects
            </p>
          </section>
        </>
      )}
      <section>
        <h3>Furniture subtotal</h3>
        <b>
          {p.items.reduce((s, i) => s + (i.price ?? 0) * (i.quantity ?? 1), 0).toLocaleString('en-US')}{' '}
          EGP
        </b>
        {p.items.some((i) => i.price === null) && (
          <p>{p.items.filter((i) => i.price === null).length} items without prices</p>
        )}
      </section>
      <section>
        <h3>Project objects</h3>
        {[...p.rooms, ...p.openings, ...p.items].map((t) => (
          <button key={t.id} className="action" onClick={() => select(t.id)}>
            {'name' in t ? t.name : t.kind + ' · ' + t.w + ' mm'}
          </button>
        ))}
      </section>
    </aside>
  )
}
