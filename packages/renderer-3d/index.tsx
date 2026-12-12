import {memo,useEffect,useLayoutEffect,useRef,useState,type MutableRefObject} from 'react'
import {Canvas,useThree,type ThreeEvent,useFrame} from '@react-three/fiber'
import {Html,OrbitControls} from '@react-three/drei'
import * as T from 'three'
import {meters as m,rad,inUnit,type Point,type Item} from '@dar/domain'
import {bounds} from '@dar/geometry'
import {buildModel,surface} from '@dar/furniture/models'
import {pattern} from '@dar/materials'
import {edit,get,place,select,set,useStudio} from '@dar/editor-core'
import {Architecture} from './Architecture'
const ground=new T.Plane(new T.Vector3(0,1,0),0)
function project(ray:T.Ray){return ray.intersectPlane(ground,new T.Vector3())}
type Controls={enabled:boolean;target:T.Vector3;update:()=>void}
type Orbit=MutableRefObject<Controls|null>
const Furniture=memo(function Furniture({item:i,selected,orbit}:{item:Item;selected:boolean;orbit:Orbit}){
 const unit=useStudio(s=>s.unit)
 const w=m(i.w),d=m(i.d),h=m(i.h)
 const root=useRef<T.Group>(null!),drag=useRef<T.Vector3|null>(null)
 const invalidate=useThree(s=>s.invalidate)
 function down(e:ThreeEvent<PointerEvent>){
 if(e.button!==0)return
 e.stopPropagation();select(i.id)
 if(i.locked)return
 const q=project(e.ray)
 if(!q)return
 drag.current=q.sub(root.current.position)
 if(orbit.current)orbit.current.enabled=false
 ;(e.target as Element)?.setPointerCapture(e.pointerId)
 }
 function move(e:ThreeEvent<PointerEvent>){
 if(!drag.current)return
 const q=project(e.ray)?.sub(drag.current)
 if(!q)return
 const snap=e.altKey?1000:20
 if(!e.shiftKey||Math.abs(q.x-m(i.x))>Math.abs(q.z-m(i.y)))root.current.position.x=Math.round(q.x*snap)/snap
 if(!e.shiftKey||Math.abs(q.z-m(i.y))>=Math.abs(q.x-m(i.x)))root.current.position.z=Math.round(q.z*snap)/snap
 invalidate()
 }
 function up(e:ThreeEvent<PointerEvent>){
 if(!drag.current)return
 drag.current=null
 if(orbit.current)orbit.current.enabled=true
 ;(e.target as Element)?.releasePointerCapture(e.pointerId)
 const pos=root.current.position,x=Math.round(pos.x*1000),y=Math.round(pos.z*1000)
 if(!edit(p=>{const target=p.items.find(t=>t.id===i.id);if(target){target.x=x;target.y=y}}))pos.set(m(i.x),m(i.e),m(i.y))
 invalidate()
 }
 return <group position={[m(i.x),m(i.e),m(i.y)]} rotation-y={-rad(i.angle)} ref={root}>
 <mesh geometry={buildModel(i.model,i.finish)} material={surface()} scale={[w,h,d]} castShadow receiveShadow dispose={null} onPointerDown={down} onPointerMove={move} onPointerUp={up} onClick={e=>e.stopPropagation()}/>
 {i.model!=='rug'&&i.e<100&&<mesh position-y={.022} rotation-x={-Math.PI/2} raycast={()=>null}>
 <planeGeometry args={[w*1.72,d*1.75]}/><meshBasicMaterial transparent depthWrite={false} map={pattern('shadow')} opacity={.54}/>
 </mesh>}
 {selected&&<>
 <lineSegments position-y={h/2} raycast={()=>null}><edgesGeometry args={[new T.BoxGeometry(w+.02,h+.02,d+.02)]}/><lineBasicMaterial color="#10b7ae" depthTest={false} transparent opacity={.88}/></lineSegments>
 <group position={[0,h+.16,-d/2]}><mesh><boxGeometry args={[w,.021,.021]}/><meshBasicMaterial color="#302c25"/></mesh>
 {[-1,1].map(s=><mesh key={s} position-x={s*w/2}><boxGeometry args={[.021,.18,.021]}/><meshBasicMaterial color="#302c25"/></mesh>)}
 <Html center style={{pointerEvents:'none'}} zIndexRange={[4,1]}><span className="measure">{inUnit(i.w,unit)} {unit}</span></Html></group>
 </>}
 </group>
})
function Metrics(){
 const ref=useRef<HTMLDivElement>(null),last=useRef(0)
 useFrame(({gl,clock})=>{const now=clock.elapsedTime,dt=now-last.current;last.current=now
 if(ref.current)ref.current.textContent=Math.round(1/dt)+' fps · '+(dt*1000).toFixed(1)+' ms · '+gl.info.render.calls+' calls · '+gl.info.render.triangles+' triangles · '+gl.info.memory.geometries+' geometries · '+gl.info.memory.textures+' textures'})
 return <Html fullscreen zIndexRange={[5,4]} style={{pointerEvents:'none'}}><div className="metrics" ref={ref}/></Html>
}
function Scene({mapping}:{mapping:MutableRefObject<((x:number,y:number)=>Point|undefined)|null>}){
 const {p,fit,selected,cut,quality,stats,exposure}=useStudio()
 const {camera,size,gl,invalidate}=useThree(),orbit=useRef<Controls|null>(null)
 const {x,y,w,d}=bounds(p.vertices),cx=m(x+w/2),cz=m(y+d/2)
 useLayoutEffect(()=>{
 const c=camera as T.OrthographicCamera
 c.position.set(cx+3.2,20,cz+14.3)
 c.zoom=Math.min(size.width/(m(w)+m(d)*.165+.48),size.height/(m(d)*.83+m(w)*.143+2.68))*.94
 c.updateProjectionMatrix()
 orbit.current?.target.set(cx,.65,cz);orbit.current?.update()
 c.lookAt(cx,.65,cz);invalidate()
 },[camera,fit,size,cx,cz,w,d,invalidate])
 useEffect(()=>{gl.toneMappingExposure=exposure;invalidate()},[exposure,gl,invalidate])
 useEffect(()=>{
 const el=gl.domElement
 mapping.current=(x,y)=>{
 const r=el.getBoundingClientRect(),caster=new T.Raycaster()
 caster.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera)
 const q=project(caster.ray)
 if(q)return {x:q.x*1000,y:q.z*1000}
 }
 function zoom(e:Event){const c=camera as T.OrthographicCamera;c.zoom*= (e as CustomEvent<number>).detail;c.updateProjectionMatrix();invalidate()}
 window.addEventListener('darzoom',zoom)
 return ()=>window.removeEventListener('darzoom',zoom)
 },[camera,gl,invalidate,mapping])
 const resolution=quality==='Performance'?512:quality==='Balanced'?2048:4096
 const archSelected=p.items.some(i=>i.id===selected)?'':selected
 return <>
 <OrbitControls ref={c=>{orbit.current=c}} makeDefault enableDamping={false} maxPolarAngle={Math.PI*.49} minZoom={2} maxZoom={1200}/>
 <hemisphereLight intensity={1.67} color="#fff7ea" groundColor="#e9d4c6"/>
 <directionalLight key={resolution} position={[cx-5.5,11,cz+6]} onUpdate={l=>{l.target.position.set(cx,0,cz);l.target.updateMatrixWorld()}} intensity={2.32} color="#ffe4c1" castShadow={quality!=='Performance'} shadow-mapSize={[resolution,resolution]} shadow-normalBias={.014} shadow-bias={-.00012} shadow-radius={4} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10}/>
 <Architecture p={p} selected={archSelected} cut={cut}/>
 {p.items.map(item=><Furniture key={item.id} item={item} selected={item.id===selected} orbit={orbit}/>)}
 {stats&&<Metrics/>}
 </>
}
export default function View(){
 const mapping=useRef<((x:number,y:number)=>Point|undefined)|null>(null)
 const {quality,stats}=useStudio()
 const [supported]=useState(()=>{const gl=document.createElement('canvas').getContext('webgl2');gl?.getExtension('WEBGL_lose_context')?.loseContext();return !!gl})
 if(!supported)return <div className="hint">WebGL2 unavailable. <button onClick={()=>set({mode:'Plan'})}>Open Plan</button></div>
 return <div className="viewport" onDragOver={e=>e.preventDefault()} onDrop={e=>{
 e.preventDefault();const id=e.dataTransfer.getData('dar');if(id)place(id,mapping.current?.(e.clientX,e.clientY))
 }}>
 <Canvas orthographic frameloop={stats?'always':'demand'} shadows="soft" gl={{antialias:true,toneMapping:T.ACESFilmicToneMapping}} dpr={quality==='Performance'?.8:quality==='Balanced'?1:quality==='High'?1.3:quality==='Ultra'?1.6:2} camera={{near:.01,far:200}} onPointerMissed={()=>{if(get().selected)select('')}}>
 <Scene mapping={mapping}/>
 </Canvas>
 </div>
}
