import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { tr } from '@dar/i18n'
import { sun, temperature } from '@dar/lighting'
import { uid } from '@dar/domain'
import { sceneAPI } from './bridge'
import { inside } from '@dar/geometry/network'
import { corners } from '@dar/geometry'
import {
  useMemo,
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'
import { Canvas, useThree, type ThreeEvent, useFrame } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as T from 'three'
import { meters as m, rad, inUnit, type Point, type Item } from '@dar/domain'
import { bounds } from '@dar/geometry'
import { make } from '@dar/furniture'
import { surfaceHeight } from '@dar/spatial-analysis/footprints'
import { buildModel, modelSurface } from '@dar/furniture/models'
import { pattern } from '@dar/materials'
import { edit, get, place, select, set, useStudio } from '@dar/editor-core'
import { transform } from '@dar/editor-core'
import { Walk } from './Walk'
import { Architecture } from './Architecture'
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
function project(ray: T.Ray) {
  return ray.intersectPlane(ground, new T.Vector3())
}
type Controls = { enabled: boolean; target: T.Vector3; update: () => void }
type Orbit = MutableRefObject<Controls | null>
function StudioReflections({ strength }: { strength: number }) {
  const { scene, gl, invalidate } = useThree()
  useEffect(() => {
    const generator = new T.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const map = generator.fromScene(room, 0.045)
    const prev = scene.environment
    scene.environment = map.texture
    room.dispose()
    generator.dispose()
    invalidate()
    return () => {
      scene.environment = prev
      map.dispose()
      invalidate()
    }
  }, [gl, scene, invalidate])
  useEffect(() => {
    const prev = scene.environmentIntensity
    scene.environmentIntensity = strength
    invalidate()
    return () => {
      scene.environmentIntensity = prev
    }
  }, [strength, scene, invalidate])
  return null
}
function Fixture({ i, h, w }: { i: Item; h: number; w: number }) {
  const target = useMemo(() => new T.Object3D(), [])
  if (!i.light) return null
  const intensity = i.light.lumens / 100,
    color = temperature(i.light.kelvin),
    y = i.e > 1800 ? -0.06 : h + 0.06
  if (i.model === 'spot')
    return (
      <>
        <primitive object={target} position-y={y - 1} />
        <spotLight
          target={target}
          position-y={y}
          color={color}
          angle={0.5}
          penumbra={0.65}
          intensity={intensity * 2}
          distance={7}
        />
      </>
    )
  if (i.model === 'led')
    return (
      <>
        {[-1, 0, 1].map((k) => (
          <pointLight
            key={k}
            position={[w * k * 0.35, y, 0]}
            color={color}
            intensity={intensity / 3}
            distance={4}
          />
        ))}
      </>
    )
  return <pointLight color={color} intensity={intensity} distance={7} position-y={y} />
}
const Furniture = memo(function Furniture({
  item: i,
  selected,
  orbit,
}: {
  item: Item
  selected: boolean
  orbit: Orbit
}) {
  const unit = useStudio((s) => s.unit)
  const w = m(i.w),
    d = m(i.d),
    h = m(i.h)
  const root = useRef<T.Group>(null!),
    drag = useRef<T.Vector3 | null>(null)
  const { invalidate, gl } = useThree()
  function down(e: ThreeEvent<PointerEvent>) {
    if (e.button !== 0 || get().mode === 'Walk') return
    e.stopPropagation()
    select(i.id, e.ctrlKey || e.metaKey, true)
    if (e.ctrlKey || e.metaKey) return
    if (i.locked) return
    const q = project(e.ray)
    if (!q) return
    drag.current = q.sub(root.current.position)
    if (orbit.current) orbit.current.enabled = false
    ;(e.target as Element)?.setPointerCapture(e.pointerId)
  }
  function move(e: ThreeEvent<PointerEvent>) {
    if (!drag.current) return
    const q = project(e.ray)?.sub(drag.current)
    if (!q) return
    const snap = e.altKey ? 1000 : 20
    root.current.position.x = m(i.x)
    root.current.position.z = m(i.y)
    if (!e.shiftKey || Math.abs(q.x - m(i.x)) > Math.abs(q.z - m(i.y)))
      root.current.position.x = Math.round(q.x * snap) / snap
    if (!e.shiftKey || Math.abs(q.z - m(i.y)) >= Math.abs(q.x - m(i.x)))
      root.current.position.z = Math.round(q.z * snap) / snap
    gl.shadowMap.needsUpdate = true
    invalidate()
  }
  function up(e: ThreeEvent<PointerEvent>) {
    if (!drag.current) return
    drag.current = null
    if (orbit.current) orbit.current.enabled = true
    ;(e.target as Element)?.releasePointerCapture(e.pointerId)
    const pos = root.current.position,
      x = Math.round(pos.x * 1000),
      y = Math.round(pos.z * 1000)
    gl.shadowMap.needsUpdate = true
    if ((x !== i.x || y !== i.y) && !edit((p) => transform(p, i.id, { x, y }, true)))
      pos.set(m(i.x), m(i.e), m(i.y))
    invalidate()
  }
  return (
    <group position={[m(i.x), m(i.e), m(i.y)]} rotation-y={-rad(i.angle)} ref={root}>
      <mesh
        geometry={buildModel(i.model, i.finish, i.cabinet)}
        material={modelSurface(i.model, i)}
        scale={[w, h, d]}
        castShadow
        receiveShadow
        dispose={null}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onClick={(e) => e.stopPropagation()}
      />
      {i.light && i.light.lumens > 0 && <Fixture i={i} h={h} w={w} />}
      {i.model !== 'rug' && i.e < 100 && (
        <mesh position-y={0.022} rotation-x={-Math.PI / 2} raycast={() => null}>
          <planeGeometry args={[w * 1.72, d * 1.75]} />
          <meshBasicMaterial transparent depthWrite={false} map={pattern('shadow')} opacity={0.54} />
        </mesh>
      )}
      {selected && (
        <>
          <lineSegments name="Selection" position-y={h / 2} raycast={() => null}>
            <edgesGeometry args={[new T.BoxGeometry(w + 0.02, h + 0.02, d + 0.02)]} />
            <lineBasicMaterial color="#10b7ae" depthTest={false} transparent opacity={0.88} />
          </lineSegments>
          <group name="Selection" position={[0, h + 0.16, -d / 2]}>
            <mesh>
              <boxGeometry args={[w, 0.021, 0.021]} />
              <meshBasicMaterial color="#302c25" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position-x={(s * w) / 2}>
                <boxGeometry args={[0.021, 0.18, 0.021]} />
                <meshBasicMaterial color="#302c25" />
              </mesh>
            ))}
            <Html center style={{ pointerEvents: 'none' }} zIndexRange={[4, 1]}>
              <span className="measure">
                {inUnit(i.w, unit)} {tr(unit)}
              </span>
            </Html>
          </group>
        </>
      )}
    </group>
  )
})
function Metrics() {
  const ref = useRef<HTMLDivElement>(null),
    last = useRef(0)
  useFrame(({ gl, clock }) => {
    const now = clock.elapsedTime,
      dt = now - last.current
    last.current = now
    if (ref.current)
      ref.current.textContent =
        Math.round(1 / dt) +
        ' fps · ' +
        (dt * 1000).toFixed(1) +
        ' ms · ' +
        gl.info.render.calls +
        ' calls · ' +
        gl.info.render.triangles +
        ' triangles · ' +
        gl.info.memory.geometries +
        ' geometries · ' +
        gl.info.memory.textures +
        ' textures'
  })
  return (
    <Html fullscreen zIndexRange={[5, 4]} style={{ pointerEvents: 'none' }}>
      <div className="metrics" ref={ref} />
    </Html>
  )
}
function Scene({
  mapping,
}: {
  mapping: MutableRefObject<((x: number, y: number) => Point | undefined) | null>
}) {
  const {
    p: all,
    fit,
    selected,
    extra,
    cut,
    quality,
    stats,
    exposure,
    mode,
    section,
    roof,
    isolate,
    cameraId,
    adaptive,
    fov,
  } = useStudio()
  const [heading, turn] = useState(0)
  const p = useMemo(() => {
    const room = all.rooms.find((r) => r.id === isolate)
    if (!room) return all
    const vertices = corners(all, room)
    const walls = all.walls.filter((w) =>
      room.loop.some((a, i) => {
        const b = room.loop[(i + 1) % room.loop.length]
        return (w.a === a && w.b === b) || (w.b === a && w.a === b)
      }),
    )
    return {
      ...all,
      vertices,
      walls,
      rooms: [room],
      openings: all.openings.filter((o) => walls.some((w) => w.id === o.wall)),
      items: all.items.filter((i) => inside(vertices, i)),
    }
  }, [all, isolate])
  const solar = p.daylight ? sun(p.daylight) : null
  const view = p.cameras?.find((v) => v.id === cameraId)
  const direction = () =>
    turn(
      (Math.round(
        Math.atan2(
          camera.position.x - (orbit.current?.target.x ?? cx),
          camera.position.z - (orbit.current?.target.z ?? cz),
        ) /
          (Math.PI / 4),
      ) *
        Math.PI) /
        4,
    )
  const walk = mode === 'Walk'
  const { camera, scene, size, gl, invalidate, setDpr } = useThree(),
    orbit = useRef<Controls | null>(null)
  const { x, y, w, d } = bounds(p.vertices),
    cx = m(x + w / 2),
    cz = m(y + d / 2)
  useLayoutEffect(() => {
    if (walk) return
    const c = camera
    const target = new T.Vector3(cx, 0.65, cz)
    if (view) {
      c.position.fromArray(view.eye)
      target.fromArray(view.target)
      c.zoom = view.zoom
    } else if (c instanceof T.PerspectiveCamera) {
      const length = Math.max(5, m(w) / c.aspect, m(d)) * 1.2
      c.position.set(cx + 0.22 * length, length * 0.76, cz + length * 0.9)
      c.zoom = 1
    } else {
      c.position.set(cx + 3.2, 20, cz + 14.3)
      c.zoom =
        Math.min(
          size.width / (m(w) + m(d) * 0.165 + 0.48),
          size.height / (m(d) * 0.83 + m(w) * 0.143 + 2.68),
        ) * 0.94
    }
    c.updateProjectionMatrix()
    orbit.current?.target.copy(target)
    orbit.current?.update()
    c.lookAt(target)
    direction()
    invalidate()
  }, [camera, fit, size, cx, cz, w, d, invalidate, view, walk])
  useLayoutEffect(() => {
    if (camera instanceof T.PerspectiveCamera && !walk) {
      camera.fov = fov
      camera.updateProjectionMatrix()
      invalidate()
    }
  }, [camera, walk, fov, invalidate])
  useEffect(() => {
    sceneAPI.capture = (name) => ({
      id: uid(),
      name,
      eye: camera.position.toArray(),
      target: (orbit.current?.target ?? new T.Vector3()).toArray(),
      fov,
      zoom: camera.zoom,
      perspective: mode === 'Camera',
    })
    sceneAPI.png = () =>
      new Promise((resolve, reject) => {
        const helpers: T.Object3D[] = []
        scene.traverseVisible((o) => {
          if (o.name === 'Selection') helpers.push(o)
        })
        helpers.forEach((o) => (o.visible = false))
        try {
          gl.render(scene, camera)
          gl.domElement.toBlob(
            (blob) => (blob ? resolve(blob) : reject(Error('Image export failed'))),
            'image/png',
          )
        } finally {
          helpers.forEach((o) => (o.visible = true))
          invalidate()
        }
      })
    sceneAPI.export = async () => {
      const { glb } = await import('./export')
      return glb(scene, camera)
    }
    return () => {
      delete sceneAPI.png
      delete sceneAPI.capture
      delete sceneAPI.export
    }
  }, [camera, scene, mode, fov])
  const original = useRef(0)
  useLayoutEffect(() => {
    gl.clippingPlanes = section && !walk ? [new T.Plane(new T.Vector3(0, -1, 0), section / 1000)] : []
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [gl, p, heading, cut, roof, section, quality, walk, invalidate])
  useEffect(() => {
    gl.toneMappingExposure = exposure
    invalidate()
  }, [exposure, gl, invalidate])
  useEffect(() => {
    const el = gl.domElement
    mapping.current = (x, y) => {
      const r = el.getBoundingClientRect(),
        caster = new T.Raycaster()
      caster.setFromCamera(
        new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
        camera,
      )
      const q = project(caster.ray)
      if (q) return { x: q.x * 1000, y: q.z * 1000 }
    }
    function zoom(e: Event) {
      const c = camera as T.OrthographicCamera
      c.zoom *= (e as CustomEvent<number>).detail
      c.updateProjectionMatrix()
      invalidate()
    }
    window.addEventListener('darzoom', zoom)
    return () => window.removeEventListener('darzoom', zoom)
  }, [camera, gl, invalidate, mapping])
  const resolution = quality === 'Performance' ? 512 : quality === 'Balanced' ? 2048 : 4096
  const archSelected = p.items.some((i) => i.id === selected) ? '' : selected
  return (
    <>
      {walk ? (
        <Walk />
      ) : (
        <OrbitControls
          ref={(c) => {
            orbit.current = c
          }}
          makeDefault
          enableDamping={false}
          maxPolarAngle={Math.PI * 0.49}
          onStart={() => {
            if (adaptive && !original.current) {
              original.current = gl.getPixelRatio()
              setDpr(Math.max(0.6, original.current * 0.75))
            }
          }}
          onEnd={() => {
            direction()
            if (original.current) {
              setDpr(original.current)
              original.current = 0
            }
            invalidate()
          }}
          minZoom={0.1}
          maxZoom={1200}
        />
      )}
      {resolution === 4096 && (
        <StudioReflections strength={solar ? 0.045 + Math.max(0, solar.y) * 0.21 : 0.24} />
      )}
      <hemisphereLight
        intensity={solar ? 0.14 + Math.max(0, solar.y) * 1.8 : 1.67}
        color="#fff7ea"
        groundColor="#e9d4c6"
      />
      <directionalLight
        key={resolution}
        position={solar ? [cx + solar.x * 15, solar.y * 15, cz + solar.z * 15] : [cx - 5.5, 11, cz + 6]}
        onUpdate={(l) => {
          l.target.position.set(cx, 0, cz)
          l.target.updateMatrixWorld()
        }}
        intensity={solar ? Math.min(2.6, Math.max(0, solar.y * 8)) : 2.32}
        color={solar ? temperature(2500 + Math.max(0, solar.y) * 4000) : '#ffe4c1'}
        castShadow={quality !== 'Performance'}
        shadow-mapSize={[resolution, resolution]}
        shadow-normalBias={0.014}
        shadow-bias={-0.00012}
        shadow-radius={4}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <Architecture
        heading={heading}
        roof={walk || roof}
        p={p}
        selected={walk ? '' : archSelected}
        cut={!walk && cut}
      />
      {p.items.map((item) => (
        <Furniture
          key={item.id}
          item={item}
          selected={!walk && (item.id === selected || extra.includes(item.id))}
          orbit={orbit}
        />
      ))}
      {stats && <Metrics />}
    </>
  )
}
export default function View() {
  const mapping = useRef<((x: number, y: number) => Point | undefined) | null>(null)
  const { quality, stats, mode, dragModel, p } = useStudio()
  const [ghost, hover] = useState<Point>()
  const item = ghost && dragModel ? make(dragModel, Math.round(ghost.x), Math.round(ghost.y)) : null
  const walk = mode === 'Walk'
  const [supported] = useState(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  if (!supported)
    return (
      <div className="hint" style={{ pointerEvents: 'auto' }}>
        {tr('WebGL2 unavailable.')}{' '}
        <button onClick={() => set({ mode: 'Plan' })}>{tr('Open Plan')}</button>
      </div>
    )
  return (
    <div
      className="viewport"
      onDragOver={(e) => {
        e.preventDefault()
        hover(mapping.current?.(e.clientX, e.clientY))
      }}
      onDragLeave={() => hover(undefined)}
      onDrop={(e) => {
        e.preventDefault()
        hover(undefined)
        const id = e.dataTransfer.getData('dar')
        if (id) place(id, mapping.current?.(e.clientX, e.clientY))
      }}
    >
      <Canvas
        key={mode}
        orthographic={mode === '3D'}
        frameloop={stats || walk ? 'always' : 'demand'}
        shadows="soft"
        gl={{ antialias: true, toneMapping: T.ACESFilmicToneMapping }}
        dpr={
          quality === 'Performance'
            ? 0.8
            : quality === 'Balanced'
              ? 1
              : quality === 'High'
                ? 1.3
                : quality === 'Ultra'
                  ? 1.6
                  : 2
        }
        camera={{ near: 0.01, far: 200 }}
        onPointerMissed={() => {
          if (!walk && get().selected) select('')
        }}
      >
        <Scene mapping={mapping} />
        {item && !walk && (
          <mesh
            geometry={buildModel(item.model, item.finish)}
            dispose={null}
            scale={[m(item.w), m(item.h), m(item.d)]}
            position={[m(item.x), m(surfaceHeight(item, p.items)), m(item.y)]}
          >
            <meshBasicMaterial transparent vertexColors opacity={0.55} depthWrite={false} />
          </mesh>
        )}
      </Canvas>
    </div>
  )
}
