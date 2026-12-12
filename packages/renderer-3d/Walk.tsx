import { useEffect, useRef, useMemo, useLayoutEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { get, set, edit, report, useStudio } from '@dar/editor-core'
import { distance, line } from '@dar/geometry'
import { navigation, swingObstruction } from '@dar/spatial-analysis/walking'
import { meters } from '@dar/domain'
import type { PerspectiveCamera } from 'three'

export function Walk() {
  const { camera, gl } = useThree(),
    { p, speed, eye, fov } = useStudio()
  const keys = useRef(new Set<string>()),
    yaw = useRef(0),
    pitch = useRef(-0.24)
  const world = useMemo(() => navigation(p), [p])
  const lastProject = useRef('')
  useLayoutEffect(() => {
    if (
      lastProject.current === p.id &&
      world.free({ x: camera.position.x * 1000, y: camera.position.z * 1000 })
    )
      return
    const q = world.spawn(get().selected)
    if (!q) {
      report('No clear starting position. Check the room and furniture.')
      set({ mode: '3D' })
      return
    }
    camera.position.set(meters(q.x), meters(eye), meters(q.y))
    lastProject.current = p.id
  }, [world, camera, p.id, eye])
  useEffect(() => {
    const c = camera as PerspectiveCamera
    c.fov = fov
    c.updateProjectionMatrix()
    const el = gl.domElement
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.closest('input,select,textarea,dialog,[role=dialog]')) return
      if (e.type === 'keyup') {
        keys.current.delete(e.code)
        return
      }
      keys.current.add(e.code)
      if (e.code === 'KeyE' && !e.repeat) {
        const q = { x: camera.position.x * 1000, y: camera.position.z * 1000 }
        const doors = p.openings
          .filter((o) => o.kind === 'door')
          .map((o) => {
            const wall = p.walls.find((w) => w.id === o.wall)!
            return { o, wall, dist: distance(q, line(p, wall).point(o.at)) }
          })
          .sort((a, b) => a.dist - b.dist)
        const door = doors[0]
        if (!door || door.dist > 1700) {
          report('Move closer to a door')
          return
        }
        if (swingObstruction(p, door.wall, door.o).size) {
          report('Furniture obstructs the door swing')
          return
        }
        edit((draft) => {
          const o = draft.openings.find((o) => o.id === door.o.id)!
          o.open = !o.open
          if (!navigation(draft).free(q)) throw Error('Step back from the doorway')
        })
      }
    }
    function release() {
      keys.current.clear()
    }
    function look(e: MouseEvent) {
      if (document.pointerLockElement !== el && !(e.buttons & 1)) return
      yaw.current -= e.movementX * 0.0026
      pitch.current = Math.min(1.35, Math.max(-1.35, pitch.current - e.movementY * 0.0026))
    }
    function capture() {
      if (!document.pointerLockElement)
        el.requestPointerLock()?.catch(() => report('Drag to look around'))
    }
    function unlock() {
      if (!document.pointerLockElement) set({ mode: '3D' })
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', release)
    el.addEventListener('mousemove', look)
    el.addEventListener('click', capture)
    document.addEventListener('pointerlockchange', unlock)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', release)
      el.removeEventListener('mousemove', look)
      el.removeEventListener('click', capture)
      document.removeEventListener('pointerlockchange', unlock)
    }
  }, [camera, gl, p, fov])
  useEffect(
    () => () => {
      if (document.pointerLockElement === gl.domElement) document.exitPointerLock()
    },
    [gl],
  )
  useFrame((_, dt) => {
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')
    camera.position.y = meters(eye)
    const k = keys.current,
      x = Number(k.has('KeyD')) - Number(k.has('KeyA')),
      z = Number(k.has('KeyS')) - Number(k.has('KeyW'))
    if (!x && !z) return
    const a = yaw.current,
      travel = (Math.min(dt, 0.35) * speed) / Math.hypot(x, z)
    const steps = Math.ceil(travel / 0.04)
    const dx = ((x * Math.cos(a) + z * Math.sin(a)) * travel) / steps,
      dz = ((z * Math.cos(a) - x * Math.sin(a)) * travel) / steps
    const pos = camera.position
    for (let i = 0; i < steps; i++) {
      if (world.free({ x: (pos.x + dx) * 1000, y: pos.z * 1000 })) pos.x += dx
      if (world.free({ x: pos.x * 1000, y: (pos.z + dz) * 1000 })) pos.z += dz
    }
    const el = document.getElementById('walk-position')
    if (el) el.textContent = pos.x.toFixed(2) + ' × ' + pos.z.toFixed(2) + ' m'
  })
  return null
}
