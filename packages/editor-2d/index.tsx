import { drawingFont, tr } from '@dar/i18n'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Stage, Circle, Ellipse, Layer, Line, Rect, Text, Group, Arc } from 'react-konva'
import type Konva from 'konva'
import { junction } from '@dar/geometry/joins'
import { spatialIndex } from '@dar/geometry/snap'
import { moveVertex } from '@dar/geometry/network'
import { distance, bounds, corners, holes, line, addOpening, thickness } from '@dar/geometry'
import { stroke, createRoom, edit, place, select, set, useStudio } from '@dar/editor-core'
import { transform } from '@dar/editor-core'
import { catalog } from '@dar/furniture'
import { RoomLabels } from './RoomLabels'
import { Underlay } from './Underlay'
import { rad, inUnit, type Point, type Item, type Wall } from '@dar/domain'

const toPoints = (pts: Point[]) => pts.flatMap((q) => [q.x, q.y])
export default function Plan() {
  const [hover, setHover] = useState<Point>()
  const { p, fit, selected, extra, dragModel, unit, grid, tool, anchor, marks = [] } = useStudio()
  const snap = useMemo(() => spatialIndex(p), [p])
  const [cursor, mark] = useState<ReturnType<typeof snap>>()
  const ghost = catalog.find((i) => i.id === dragModel)
  const active = p.items.find((i) => i.id === selected)
  const wall = p.walls.find((w) => w.id === selected)
  const root = useRef<HTMLDivElement>(null)
  const [size, resize] = useState({ width: 0, height: 0 }),
    [view, update] = useState({ x: 0, y: 0, k: 0.08 })
  const [start, begin] = useState<Point>(),
    [end, preview] = useState<Point>(),
    pan = useRef<Point | null>(null)
  const { x, y, k } = view
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([r]) =>
      resize({ width: r.contentRect.width, height: r.contentRect.height }),
    )
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])
  const ref = p.reference
  const refPoints = ref
    ? [
        [0, 0],
        [ref.w, 0],
        [ref.w, ref.h],
        [0, ref.h],
      ].map(([x, y]) => ({
        x: ref.x + x * Math.cos(rad(ref.angle)) - y * Math.sin(rad(ref.angle)),
        y: ref.y + x * Math.sin(rad(ref.angle)) + y * Math.cos(rad(ref.angle)),
      }))
    : []
  const b = bounds([...p.vertices, ...refPoints])
  useLayoutEffect(() => {
    if (!size.width || (tool === 'Wall' && anchor)) return
    const k = Math.min((size.width - 105) / (b.w || 1), (size.height - 146) / (b.d || 1), 0.35)
    update({ k, x: size.width / 2 - (b.x + b.w / 2) * k, y: size.height / 2 - (b.y + b.d / 2) * k - 15 })
  }, [fit, size, b.x, b.y, b.d, b.w])
  useEffect(() => {
    begin(undefined)
    preview(undefined)
  }, [tool])
  function zoom(factor: number, center = { x: size.width / 2, y: size.height / 2 }) {
    const z = Math.max(0.002, Math.min(2, k * factor))
    update({ x: center.x - ((center.x - x) * z) / k, y: center.y - ((center.y - y) * z) / k, k: z })
  }
  useEffect(() => {
    function handle(e: Event) {
      zoom((e as CustomEvent<number>).detail)
    }
    window.addEventListener('darzoom', handle)
    return () => window.removeEventListener('darzoom', handle)
  })
  function point(a: Point, alt = false) {
    const step = alt ? 1 : 50
    return { x: Math.round((a.x - x) / k / step) * step, y: Math.round((a.y - y) / k / step) * step }
  }
  function pointer(e: Konva.KonvaEventObject<MouseEvent>) {
    return point(e.target.getStage()!.getPointerPosition()!, e.evt.altKey)
  }
  function snapPointer(e: Konva.KonvaEventObject<MouseEvent>) {
    const pos = e.target.getStage()!.getPointerPosition()!
    return snap(
      { x: (pos.x - x) / k, y: (pos.y - y) / k },
      Math.min(350, 10 / k),
      anchor,
      e.evt.altKey,
      e.evt.shiftKey,
    )
  }
  function wallClick(w: Wall, q: Point) {
    if (tool === 'Door' || tool === 'Window') {
      if (
        edit(
          (p) =>
            addOpening(p, w, tool === 'Door' ? 'door' : 'window', Math.round(line(p, w).project(q))).id,
        )
      )
        set({ tool: 'Select', inspector: true })
    } else if (tool === 'Select') select(w.id)
  }
  const step =
    [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find((v) => v * k >= 16) ?? 50000
  const gridlines = []
  for (const horizontal of [true, false]) {
    const from = horizontal ? y : x,
      to = horizontal ? size.height : size.width
    for (let i = Math.floor(-from / (k * step)); i <= (to - from) / (k * step); i++) {
      const a = i * step
      gridlines.push(
        <Line
          listening={false}
          key={String(horizontal) + i}
          stroke={i % 5 ? '#eae6df' : '#dcd6ce'}
          strokeWidth={1 / k}
          points={
            horizontal ? [-x / k, a, (size.width - x) / k, a] : [a, -y / k, a, (size.height - y) / k]
          }
        />,
      )
    }
  }
  const rect =
    start && end
      ? {
          x: Math.min(start.x, end.x),
          y: Math.min(start.y, end.y),
          w: Math.abs(end.x - start.x),
          d: Math.abs(end.y - start.y),
        }
      : null
  return (
    <div
      ref={root}
      className="viewport"
      style={{ cursor: tool === 'Select' ? 'default' : 'crosshair' }}
      onDragLeave={() => setHover(undefined)}
      onDragOver={(e) => {
        e.preventDefault()
        const a = e.currentTarget.getBoundingClientRect()
        setHover(point({ x: e.clientX - a.left, y: e.clientY - a.top }))
      }}
      onDrop={(e) => {
        e.preventDefault()
        setHover(undefined)
        const a = e.currentTarget.getBoundingClientRect(),
          model = e.dataTransfer.getData('dar')
        if (model) place(model, point({ x: e.clientX - a.left, y: e.clientY - a.top }))
      }}
    >
      {size.width > 0 && size.height > 0 && (
        <Stage
          {...size}
          x={x}
          y={y}
          scaleX={k}
          scaleY={k}
          onWheel={(e) => {
            e.evt.preventDefault()
            zoom(e.evt.deltaY < 0 ? 1.1 : 1 / 1.1, e.target.getStage()!.getPointerPosition()!)
          }}
          onMouseDown={(e) => {
            if (e.evt.button === 1 || (tool === 'Select' && e.target === e.target.getStage())) {
              pan.current = { x: e.evt.clientX - x, y: e.evt.clientY - y }
              select('')
              return
            }
            if (tool === 'Calibrate') {
              const point = e.target.getStage()!.getPointerPosition()!
              set({
                marks: [
                  ...(marks.length === 2 ? [] : marks),
                  { x: (point.x - x) / k, y: (point.y - y) / k },
                ],
              })
              return
            }
            if (tool === 'Wall') {
              stroke(snapPointer(e))
              return
            }
            if (tool === 'Room') {
              begin(pointer(e))
              preview(pointer(e))
            }
          }}
          onMouseMove={(e) => {
            if (tool === 'Wall' && !pan.current) mark(snapPointer(e))
            if (!e.evt.buttons) {
              pan.current = null
              return
            }
            if (pan.current)
              update({ ...view, x: e.evt.clientX - pan.current.x, y: e.evt.clientY - pan.current.y })
            if (start) preview(pointer(e))
          }}
          onMouseUp={() => {
            pan.current = null
            if (rect && rect.w && rect.d)
              createRoom(rect.x - thickness / 2, rect.y - thickness / 2, rect.w, rect.d)
            begin(undefined)
            preview(undefined)
          }}
        >
          <Layer>
            {grid && gridlines}
            {ref && <Underlay key={ref.id} r={ref} />}
            {p.rooms.map((r) => {
              return (
                <Group
                  key={r.id}
                  onClick={() => {
                    if (tool === 'Select') select(r.id)
                  }}
                >
                  <Line
                    closed
                    opacity={ref ? 0.55 : 1}
                    fill={r.id === selected ? '#dbe9df' : '#fffaf1'}
                    points={toPoints(corners(p, r))}
                  />
                </Group>
              )
            })}
            {p.vertices.map((v) => (
              <Line
                key={v.id}
                closed
                listening={false}
                points={toPoints(junction(p, v))}
                fill="#433f39"
              />
            ))}
            {p.walls.map((w) => {
              const { a, len, angle } = line(p, w)
              return (
                <Group key={w.id} x={a.x} y={a.y} rotation={(angle * 180) / Math.PI}>
                  <Rect
                    x={0}
                    y={-w.t / 2}
                    width={len}
                    height={w.t}
                    fill={selected === w.id ? '#00837c' : '#433f39'}
                    stroke="transparent"
                    strokeWidth={8 / k}
                    onClick={(e) => wallClick(w, pointer(e))}
                  />
                  {holes(p, w).map((o) => (
                    <Group
                      key={o.id}
                      x={o.at + ((o.hingeEnd ? 1 : -1) * o.w) / 2}
                      scaleX={o.hingeEnd ? -1 : 1}
                      onClick={() => select(o.id)}
                    >
                      <Rect
                        y={-w.t / 2 - 3}
                        width={o.w}
                        height={w.t + 6}
                        fill={selected === o.id ? '#76c8bb' : '#fffaf1'}
                      />
                      {o.kind === 'window' ? (
                        <Rect y={-28} width={o.w} height={56} stroke="#4b6460" strokeWidth={1.3 / k} />
                      ) : o.kind === 'door' ? (
                        <>
                          <Arc
                            innerRadius={o.w - 1}
                            outerRadius={o.w}
                            angle={90}
                            rotation={o.flip ? -90 : 0}
                            stroke="#918778"
                            strokeWidth={1 / k}
                          />
                          <Line
                            points={[0, 0, o.open ? 0 : o.w, o.open ? (o.flip ? -o.w : o.w) : 0]}
                            stroke={selected === o.id ? '#00837c' : '#876441'}
                            strokeWidth={42}
                          />
                        </>
                      ) : null}
                    </Group>
                  ))}
                </Group>
              )
            })}
            {[...p.items]
              .sort((a, b) => a.e + a.h - b.e - b.h)
              .map((i) => (
                <Group
                  key={i.id}
                  x={i.x}
                  y={i.y}
                  rotation={i.angle}
                  draggable={!i.locked && tool === 'Select'}
                  listening={tool === 'Select'}
                  onMouseDown={(e) => select(i.id, e.evt.ctrlKey || e.evt.metaKey, true)}
                  onDragEnd={(e) => {
                    const g = e.target,
                      step = e.evt.altKey ? 1 : 50
                    const q = { x: Math.round(g.x() / step) * step, y: Math.round(g.y() / step) * step }
                    if (e.evt.shiftKey) {
                      if (Math.abs(q.x - i.x) > Math.abs(q.y - i.y)) q.y = i.y
                      else q.x = i.x
                    }
                    g.position(q)
                    if (!edit((p) => transform(p, i.id, q, true))) g.position({ x: i.x, y: i.y })
                  }}
                >
                  <Footprint i={i} k={k} active={i.id === selected || extra.includes(i.id)} />
                  {i.model === 'bed' && (
                    <Group listening={false}>
                      {[-1, 1].map((s) => (
                        <Rect
                          key={s}
                          x={i.w * (s * 0.22 - 0.19)}
                          y={-i.d * 0.445}
                          width={i.w * 0.38}
                          height={i.d * 0.16}
                          fill="#f4ecdf"
                          stroke="#a59074"
                          strokeWidth={1 / k}
                          cornerRadius={45}
                        />
                      ))}
                      <Line
                        points={[-i.w / 2, -i.d * 0.18, i.w / 2, -i.d * 0.18]}
                        stroke="#806749"
                        strokeWidth={1 / k}
                      />
                    </Group>
                  )}
                  {i.model === 'sofa' && (
                    <Group listening={false}>
                      <Line
                        points={[-i.w * 0.48, -i.d * 0.33, i.w * 0.48, -i.d * 0.33]}
                        stroke="#4b473d"
                        strokeWidth={1 / k}
                      />
                      {[-1, 1].map((s) => (
                        <Line
                          key={s}
                          points={[(s * i.w) / 6, -i.d * 0.33, (s * i.w) / 6, i.d * 0.1]}
                          stroke="#4b473d"
                          strokeWidth={1 / k}
                        />
                      ))}
                    </Group>
                  )}
                  {i.w * k > 64 && i.d * k > 25 && (i.id === selected || k > 0.13) && (
                    <Text
                      fontFamily={drawingFont}
                      x={-i.w / 2}
                      y={-6 / k}
                      width={i.w}
                      text={tr(i.name)}
                      align="center"
                      fontSize={11 / k}
                      fill="#27241f"
                      ellipsis
                      wrap="none"
                    />
                  )}
                </Group>
              ))}
            <RoomLabels p={p} k={k} unit={unit} selected={selected} />
            {ghost && hover && (
              <Rect
                listening={false}
                x={hover.x - ghost.w / 2}
                y={hover.y - ghost.d / 2}
                width={ghost.w}
                height={ghost.d}
                opacity={0.58}
                stroke="#008179"
                strokeWidth={2 / k}
                fill={ghost.finish}
              />
            )}
            {active && !active.locked && tool === 'Select' && (
              <Group x={active.x} y={active.y} rotation={active.angle}>
                <Line
                  points={[0, -active.d / 2, 0, -active.d / 2 - 24 / k]}
                  stroke="#008179"
                  strokeWidth={1.5 / k}
                />
                <Circle
                  x={0}
                  y={-active.d / 2 - 24 / k}
                  radius={6 / k}
                  fill="#fff"
                  stroke="#008179"
                  strokeWidth={2 / k}
                  draggable
                  onDragEnd={(e) => {
                    const node = e.target,
                      step = e.evt.altKey ? 1 : 15
                    const delta = (Math.atan2(node.x(), -node.y()) * 180) / Math.PI
                    node.position({ x: 0, y: -active.d / 2 - 24 / k })
                    edit((p) =>
                      transform(p, active.id, {
                        angle: Math.round((active.angle + delta) / step) * step,
                      }),
                    )
                  }}
                />
              </Group>
            )}
            {tool === 'Calibrate' && (
              <Group listening={false}>
                <Line stroke="#a95328" strokeWidth={2 / k} points={toPoints(marks)} />
                {marks.map((q, i) => (
                  <Circle key={i} x={q.x} y={q.y} radius={5 / k} fill="#a95328" />
                ))}
              </Group>
            )}
            {tool === 'Select' &&
              wall &&
              p.vertices
                .filter((v) => v.id === wall.a || v.id === wall.b)
                .map((v) => (
                  <Circle
                    key={v.id}
                    x={v.x}
                    y={v.y}
                    radius={6 / k}
                    fill="#fffaf0"
                    stroke="#057574"
                    strokeWidth={2 / k}
                    draggable
                    onDragEnd={(e) => {
                      const target = e.target,
                        q = snap(target.position(), 10 / k, undefined, e.evt.altKey)
                      if (
                        edit((p) => {
                          moveVertex(p, v.id, q)
                        })
                      )
                        target.position({ x: q.x, y: q.y })
                      else target.position({ x: v.x, y: v.y })
                    }}
                  />
                ))}
            {tool === 'Wall' && cursor && (
              <Group listening={false}>
                {anchor && (
                  <Line
                    points={toPoints([anchor, cursor])}
                    stroke="#0b6964"
                    opacity={0.65}
                    strokeWidth={thickness}
                  />
                )}
                <Circle
                  x={cursor.x}
                  y={cursor.y}
                  radius={6 / k}
                  fill="#f6faf6"
                  stroke="#056762"
                  strokeWidth={2 / k}
                />
                <Text
                  fontFamily={drawingFont}
                  x={cursor.x + 9 / k}
                  y={cursor.y - 24 / k}
                  text={
                    cursor.kind +
                    (anchor
                      ? ' · ' + inUnit(Math.round(distance(anchor, cursor)), unit) + ' ' + unit
                      : '')
                  }
                  fontSize={13 / k}
                  fill="#075452"
                />
              </Group>
            )}
            {rect && (
              <>
                <Rect
                  x={rect.x}
                  y={rect.y}
                  width={rect.w}
                  height={rect.d}
                  fill="#00635b18"
                  stroke="#096a67"
                  strokeWidth={2 / k}
                />
                <Text
                  fontFamily={drawingFont}
                  x={rect.x}
                  y={rect.y - 23 / k}
                  fontSize={14 / k}
                  text={inUnit(rect.w, unit) + ' × ' + inUnit(rect.d, unit) + ' ' + unit}
                  fill="#054340"
                />
              </>
            )}
          </Layer>
        </Stage>
      )}
      {tool !== 'Select' && (
        <div className="hint">
          {tool === 'Calibrate'
            ? 'Mark two points of a known distance'
            : tool === 'Wall'
              ? 'Click to draw connected walls'
              : tool === 'Room'
                ? 'Drag the inside corners or enter dimensions'
                : 'Click a wall to place the ' + tool.toLowerCase()}{' '}
          {tr('· Esc to cancel')}{' '}
        </div>
      )}
    </div>
  )
}

function Footprint({ i, k, active }: { i: Item; k: number; active: boolean }) {
  const style = {
    stroke: active ? '#008179' : '#79654c',
    strokeWidth: (active ? 2 : 1) / k,
    fill: i.finish,
    opacity: 0.86,
  }
  const { w, d } = i
  if (i.model === 'sofa')
    return (
      <Line
        {...style}
        lineJoin="round"
        closed
        points={[
          -w / 2,
          -d / 2,
          w / 2,
          -d / 2,
          w / 2,
          d / 2,
          0.16 * w,
          d / 2,
          0.16 * w,
          0.21 * d,
          -w / 2,
          0.21 * d,
        ]}
      />
    )
  if (['coffee', 'dining', 'side', 'lamp', 'tree', 'plant'].includes(i.model))
    return <Ellipse {...style} radiusX={w / 2} radiusY={d / 2} />
  return <Rect {...style} x={-w / 2} y={-d / 2} width={w} height={d} cornerRadius={45} />
}
