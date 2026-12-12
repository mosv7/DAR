import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
export async function glb(scene: T.Scene, camera: T.Camera) {
  const out = new T.Scene()
  scene.updateMatrixWorld(true)
  camera.updateMatrixWorld()
  scene.traverseVisible((obj) => {
    if (obj instanceof T.Mesh && !obj.material.isMeshBasicMaterial) {
      const mesh = new T.Mesh(obj.geometry, obj.material)
      obj.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
      mesh.name = obj.name
      out.add(mesh)
    } else if (
      obj instanceof T.DirectionalLight ||
      obj instanceof T.PointLight ||
      obj instanceof T.SpotLight
    ) {
      const light = obj.clone()
      obj.matrixWorld.decompose(light.position, light.quaternion, light.scale)
      if (obj instanceof T.DirectionalLight || obj instanceof T.SpotLight)
        light.lookAt(obj.target.getWorldPosition(new T.Vector3()))
      out.add(light)
    }
  })
  const c = camera.clone() as T.OrthographicCamera | T.PerspectiveCamera
  if (c instanceof T.OrthographicCamera) {
    // Three r182 doubles right/top for glTF. The format stores half extents.
    const factor = 2 * c.zoom
    c.left /= factor
    c.right /= factor
    c.top /= factor
    c.bottom /= factor
    c.zoom = 1
    c.updateProjectionMatrix()
  }
  if (c instanceof T.PerspectiveCamera) {
    c.fov = c.getEffectiveFOV()
    c.zoom = 1
  }
  c.name = 'DAR Camera'
  out.add(c)
  const data = await new GLTFExporter().parseAsync(out, {
    binary: true,
    maxTextureSize: 1024,
    onlyVisible: true,
  })
  if (!(data instanceof ArrayBuffer)) throw Error('Binary scene export failed')
  return new Blob([data], { type: 'model/gltf-binary' })
}
