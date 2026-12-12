import { memo, useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { get } from '@dar/editor-core'

import * as T from 'three'
import { meters as m, type Project, type Wall, type Room, type Opening } from '@dar/domain'
import { junction } from '@dar/geometry/joins'
import { ceilingPlane, blocks, corners, holes, line } from '@dar/geometry'
import { pattern } from '@dar/materials'
import { select } from '@dar/editor-core'
type Props = { p: Project; selected: string; cut: boolean; roof: boolean; heading: number }
const trim = '#9c724e'
function Block({
  x = 0,
  y = 0,
  z = 0,
  w,
  h,
  d,
  color,
  faces,
}: {
  x?: number
  y?: number
  z?: number
  w: number
  h: number
  d: number
  color: string
  faces?: [string, string]
}) {
  // BoxGeometry has four distinct vertices per face. One vertex-color draw
  // retains independent finishes without six material submissions per block.
  const positive = faces?.[0],
    negative = faces?.[1]
  const geometry = useMemo(() => {
    const box = new T.BoxGeometry(w, h, d)
    if (positive && negative) {
      const colors = [color, color, '#504942', color, positive, negative].flatMap((hex) => {
        const rgb = new T.Color(hex).toArray()
        return [...rgb, ...rgb, ...rgb, ...rgb]
      })
      box.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      box.clearGroups()
    }
    return box
  }, [w, h, d, color, positive, negative])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh castShadow receiveShadow position={[x, y, z]}>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial color={faces ? 'white' : color} vertexColors={!!faces} />
    </mesh>
  )
}
function Frame({ o, t, active, limit }: { o: Opening; t: number; active: boolean; limit: number }) {
  const w = m(o.w),
    h = m(Math.min(o.h, limit - o.sill)),
    c = active ? '#009996' : o.kind === 'door' ? trim : '#504738'
  const leaf = useRef<T.Group>(null)
  const target = o.open ? ((o.flip ? 1 : -1) * Math.PI) / 2 : o.hingeEnd ? Math.PI : 0
  const initial = useRef(target)
  useFrame(({ invalidate, gl }, dt) => {
    if (!leaf.current) return
    const diff = target - leaf.current.rotation.y
    const delta = Math.atan2(Math.sin(diff), Math.cos(diff))
    if (Math.abs(delta) < 0.0001) return
    gl.shadowMap.needsUpdate = true
    leaf.current.rotation.y += Math.sign(delta) * Math.min(Math.abs(delta), Math.min(0.06, dt) * 3.6)
    invalidate()
  })
  if (h <= 0 || o.kind === 'passage') return null
  return (
    <group
      name={o.kind}
      position={[m(o.at), m(o.sill), 0]}
      onClick={(e) => {
        e.stopPropagation()
        if (get().mode !== 'Walk') select(o.id)
      }}
    >
      {[-1, 1].map((s) => (
        <Block key={s} x={s * (w / 2 - 0.022)} y={h / 2} w={0.044} h={h} d={t + 0.035} color={c} />
      ))}
      {limit >= o.sill + o.h && <Block y={h - 0.025} w={w} h={0.05} d={t + 0.035} color={c} />}
      {o.kind === 'window' ? (
        <>
          <Block y={0.02} w={w + 0.035} h={0.04} d={t + 0.115} color="#f4ecdd" />
          <Block y={h / 2} h={h} w={0.032} d={0.056} color={c} />
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, 0.01]} />
            <meshStandardMaterial transparent opacity={0.16} depthWrite={false} color="#94bcc5" />
          </mesh>
        </>
      ) : (
        <group
          position={[(o.hingeEnd ? 1 : -1) * (w / 2 - 0.04), 0, 0]}
          ref={leaf}
          rotation-y={initial.current}
        >
          <Block x={(w - 0.08) / 2} y={h / 2} h={h - 0.05} w={w - 0.08} d={0.048} color={c} />
          {h > 1 && <Block x={w - 0.174} y={1} h={0.035} w={0.12} d={0.145} color="#c3965a" />}
        </group>
      )}
    </group>
  )
}
function Structure({ p, w, selected, low }: { p: Project; w: Wall; selected: string; low: boolean }) {
  const { a, angle, len } = line(p, w),
    t = m(w.t),
    height = low ? Math.min(w.h, 660) : w.h
  const active = selected === w.id
  return (
    <group
      position={[m(a.x), m(w.e), m(a.y)]}
      rotation-y={-angle}
      onClick={(e) => {
        e.stopPropagation()
        if (get().mode !== 'Walk') select(w.id)
      }}
    >
      {blocks(p, w, height).map(({ start, end, top, bottom }, i) => {
        const x = m((end + start) / 2),
          width = m(end - start)
        return (
          <group key={i}>
            <Block
              x={x}
              y={m((top + bottom) / 2)}
              w={width}
              h={m(top - bottom)}
              d={t}
              color={active ? '#329994' : w.left}
              faces={active ? ['#44a9a5', '#44a9a5'] : [w.right, w.left]}
            />
            {!bottom &&
              [-1, 1]
                .filter((s) =>
                  p.rooms.some((r) =>
                    r.loop.some(
                      (id, j) =>
                        id === (s === 1 ? w.a : w.b) &&
                        r.loop[(j + 1) % r.loop.length] === (s === 1 ? w.b : w.a),
                    ),
                  ),
                )
                .map((s) => (
                  <mesh
                    key={s}
                    position={[x, 0.004, s * (t / 2 + 0.205)]}
                    rotation={[-Math.PI / 2, 0, s === 1 ? 0 : Math.PI]}
                    raycast={() => null}
                  >
                    <planeGeometry args={[width, 0.41]} />
                    <meshBasicMaterial transparent map={pattern('edge')} depthWrite={false} />
                  </mesh>
                ))}
            {!bottom && <Block x={x} y={0.052} w={width} h={0.104} d={t + 0.026} color="#d3bfa4" />}
          </group>
        )
      })}
      {holes(p, w).map((o) => (
        <Frame key={o.id} o={o} t={t} active={o.id === selected} limit={height} />
      ))}
      <Block x={m(len) / 2} y={-0.106} h={0.21} w={m(len) + t} d={t} color="#c5b199" />
    </group>
  )
}
function Floor({ p, r, active, roof }: { p: Project; r: Room; active: boolean; roof: boolean }) {
  const shape = useMemo(
    () => new T.Shape(corners(p, r).map((q) => new T.Vector2(m(q.x), -m(q.y)))),
    [p, r],
  )

  const floor = useMemo(() => {
    const t = pattern(r.floor).clone()
    t.repeat.multiplyScalar(1 / (r.repeat ?? 1))
    t.rotation = ((r.rotation ?? 0) * Math.PI) / 180
    t.needsUpdate = true
    return t
  }, [r.floor, r.repeat, r.rotation])
  useEffect(() => () => floor.dispose(), [floor])
  const ceiling = useMemo(() => {
    if (!roof || r.outdoor) return null
    const g = new T.ShapeGeometry(shape),
      pos = g.attributes.position,
      plane = ceilingPlane(p, r)
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, m(plane.at({ x: pos.getX(i) * 1000, y: -pos.getY(i) * 1000 })))
    g.computeVertexNormals()
    return g
  }, [p, r, roof, shape])
  useEffect(() => () => ceiling?.dispose(), [ceiling])
  return (
    <group>
      {ceiling && (
        <mesh geometry={ceiling} rotation-x={-Math.PI / 2}>
          <meshStandardMaterial side={T.DoubleSide} color={r.ceiling} />
        </mesh>
      )}
      <mesh
        name={r.name}
        receiveShadow
        rotation-x={-Math.PI / 2}
        position-y={-0.19}
        onClick={(e) => {
          e.stopPropagation()
          if (get().mode !== 'Walk') select(r.id)
        }}
      >
        <extrudeGeometry args={[shape, { depth: 0.19, bevelEnabled: false }]} />
        <meshStandardMaterial map={floor} color={active ? '#b3e2df' : 'white'} roughness={0.8} />
      </mesh>
    </group>
  )
}
export const Architecture = memo(
  function Architecture({ p, selected, cut, roof, heading }: Props) {
    const depth = (v: { x: number; y: number }) => v.x * Math.sin(heading) + v.y * Math.cos(heading)
    const back = Math.min(...p.vertices.map(depth)),
      front = Math.max(...p.vertices.map(depth)) - back
    function low(w: Wall) {
      const { a, b } = line(p, w)
      return (
        cut &&
        ((Math.min(depth(a), depth(b)) - back > front * 0.44 &&
          Math.abs(depth(a) - depth(b)) < Math.hypot(a.x - b.x, a.y - b.y) * 0.71) ||
          Math.min(depth(a), depth(b)) - back > front * 0.77)
      )
    }
    return (
      <group>
        {p.rooms.map((r) => (
          <Floor roof={roof} key={r.id} p={p} r={r} active={selected === r.id} />
        ))}
        {p.walls.map((w) => (
          <Structure key={w.id} p={p} w={w} selected={selected} low={low(w)} />
        ))}
        {p.vertices.map((v) => {
          const walls = p.walls.filter((w) => w.a === v.id || w.b === v.id)
          if (!walls.length) return null
          const points = junction(p, v, walls)
          if (!points.length) return null
          const h = m(Math.min(...walls.map((w) => w.e + (low(w) ? Math.min(660, w.h) : w.h)))),
            bottom = m(Math.max(...walls.map((w) => w.e)))
          if (bottom >= h) return null
          const shape = new T.Shape(points.map((q) => new T.Vector2(m(q.x - v.x), -m(q.y - v.y))))
          return (
            <group
              key={v.id}
              position={[m(v.x), 0, m(v.y)]}
              onClick={(e) => {
                e.stopPropagation()
                if (get().mode !== 'Walk') select(walls[0].id)
              }}
            >
              <mesh castShadow receiveShadow position-y={bottom} rotation-x={-Math.PI / 2}>
                <extrudeGeometry args={[shape, { depth: h - bottom, bevelEnabled: false }]} />
                <meshStandardMaterial color={walls[0].left} />
              </mesh>
              <mesh position-y={h + 0.003} rotation-x={-Math.PI / 2}>
                <shapeGeometry args={[shape]} />
                <meshStandardMaterial color="#504942" />
              </mesh>
            </group>
          )
        })}
      </group>
    )
  },
  (a, b) =>
    a.p.vertices === b.p.vertices &&
    a.p.walls === b.p.walls &&
    a.p.rooms === b.p.rooms &&
    a.p.openings === b.p.openings &&
    a.selected === b.selected &&
    a.heading === b.heading &&
    a.cut === b.cut &&
    a.roof === b.roof,
)
