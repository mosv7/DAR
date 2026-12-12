import * as T from 'three'
import { buildModel, surface } from '@dar/furniture/models'
import { catalog } from '@dar/furniture'
import { pattern } from '@dar/materials'
let renderer: T.WebGLRenderer
export function renderCatalog(selected?: {
  model: string
  finish: string
  w: number
  d: number
  h: number
  cabinet?: import('@dar/domain').Item['cabinet']
  mapping?: import('@dar/domain').Item['mapping']
  opacity?: number
  texture?: string
  textureScale?: number
  roughness?: number
  metalness?: number
}) {
  const images: Record<string, string> = {}
  renderer ??= new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(512, 512)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  for (const d of selected
    ? [{ ...selected, id: selected.model }]
    : catalog.filter((d) => d.category !== 'Imported')) {
    const s = new T.Scene()
    const model = new T.Mesh(
      buildModel(d.id, d.finish, selected?.cabinet),
      surface(
        selected?.roughness,
        selected?.metalness,
        selected?.texture,
        selected?.textureScale,
        selected?.mapping,
        selected?.opacity,
      ),
    )
    model.scale.set(d.w, d.h, d.d).divideScalar(Math.max(d.w, d.h, d.d))
    model.castShadow = model.receiveShadow = true
    const camera = new T.OrthographicCamera(-0.63, 0.63, 0.63, -0.63, 0.01, 15)
    camera.position.set(1.57, 1.12, 4)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    const a = model.scale
    const size = new T.Box3().setFromObject(model)
    const center = size.getCenter(new T.Vector3())
    camera.position.add(center)
    camera.updateMatrixWorld()
    const projected = size.clone().applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3())
    camera.zoom = 1.145 / Math.max(projected.x, projected.y)
    camera.updateProjectionMatrix()
    const sun = new T.DirectionalLight(0xfff2de, 2.44)
    sun.position.set(-2, 4, 2)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 10 })
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.003
    sun.shadow.radius = 4
    const floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: 0.13 }))
    floor.rotateX(-Math.PI / 2)
    floor.receiveShadow = true
    const shadow = new T.Mesh(
      new T.PlaneGeometry(a.x * 1.65, a.z * 1.74),
      new T.MeshBasicMaterial({
        map: pattern('shadow'),
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    )
    shadow.rotateX(-Math.PI / 2)
    shadow.position.y = 0.002
    s.add(model, sun, new T.HemisphereLight(0xfffcf6, 0xe5d1be, 1.94), floor, shadow)
    renderer.render(s, camera)
    images[d.id] = renderer.domElement.toDataURL('image/webp', 0.94)
    sun.shadow.dispose()
    shadow.geometry.dispose()
    shadow.material.dispose()
    floor.geometry.dispose()
    floor.material.dispose()
  }
  renderer.renderLists.dispose()
  return images
}
