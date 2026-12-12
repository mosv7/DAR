import {memo,useMemo} from 'react'
import * as T from 'three'
import {meters as m,type Project,type Wall,type Room,type Opening} from '@dar/domain'
import {blocks,corners,holes,line} from '@dar/geometry'
import {pattern} from '@dar/materials'
import {select} from '@dar/editor-core'
type Props={p:Project;selected:string;cut:boolean}
const trim='#9c724e'
function Block({x=0,y=0,z=0,w,h,d,color,faces}:{x?:number;y?:number;z?:number;w:number;h:number;d:number;color:string;faces?:[string,string]}){
 return <mesh castShadow receiveShadow position={[x,y,z]}><boxGeometry args={[w,h,d]}/>{faces?[color,color,'#504942',color,faces[0],faces[1]].map((c,i)=><meshStandardMaterial key={i} attach={'material-'+i} color={c}/>):<meshStandardMaterial color={color}/>}</mesh>
}
function Frame({o,t,active,limit}:{o:Opening;t:number;active:boolean;limit:number}){
 const w=m(o.w),h=m(Math.min(o.h,limit-o.sill)),c=active?'#009996':o.kind==='door'?trim:'#504738'
 if(h<=0||o.kind==='passage')return null
 return <group name={o.kind} position={[m(o.at),m(o.sill),0]} onClick={e=>{e.stopPropagation();select(o.id)}}>
 {[-1,1].map(s=><Block key={s} x={s*(w/2-.022)} y={h/2} w={.044} h={h} d={t+.035} color={c}/>)}
 {limit>=o.sill+o.h&&<Block y={h-.025} w={w} h={.05} d={t+.035} color={c}/>}
 {o.kind==='window'?<>
 <Block y={.02} w={w+.035} h={.04} d={t+.115} color="#f4ecdd"/>
 <Block y={h/2} h={h} w={.032} d={.056} color={c}/>
 <mesh position={[0,h/2,0]}><boxGeometry args={[w,h,.01]}/><meshStandardMaterial transparent opacity={.16} depthWrite={false} color="#94bcc5"/></mesh>
 </>:<group position={[(o.hingeEnd?1:-1)*(w/2-.04),0,0]} rotation-y={o.open?(o.flip?1:-1)*Math.PI/2:o.hingeEnd?Math.PI:0}>
 <Block x={(w-.08)/2} y={h/2} h={h-.05} w={w-.08} d={.048} color={c}/>
 {h>1&&<Block x={w-.174} y={1} h={.035} w={.12} d={.145} color="#c3965a"/>}
 </group>}
 </group>
}
function Structure({p,w,selected,low}:{p:Project;w:Wall;selected:string;low:boolean}){
 const {a,angle,len}=line(p,w),t=m(w.t),height=low?Math.min(w.h,660):w.h
 const active=selected===w.id
 return <group position={[m(a.x),m(w.e),m(a.y)]} rotation-y={-angle} onClick={e=>{e.stopPropagation();select(w.id)}}>
 {blocks(p,w,height).map(({start,end,top,bottom},i)=>{
 const x=m((end+start)/2),width=m(end-start)
 return <group key={i}>
 <Block x={x} y={m((top+bottom)/2)} w={width} h={m(top-bottom)} d={t} color={active?'#329994':w.left} faces={active?['#44a9a5','#44a9a5']:[w.right,w.left]}/>
 {!bottom&&[-1,1].filter(s=>p.rooms.some(r=>r.loop.some((id,j)=>id===(s===1?w.a:w.b)&&r.loop[(j+1)%r.loop.length]===(s===1?w.b:w.a)))).map(s=><mesh key={s} position={[x,.004,s*(t/2+.205)]} rotation={[-Math.PI/2,0,s===1?0:Math.PI]} raycast={()=>null}>
 <planeGeometry args={[width,.41]}/><meshBasicMaterial transparent map={pattern('edge')} depthWrite={false}/>
 </mesh>)}
 {!bottom&&<Block x={x} y={.052} w={width} h={.104} d={t+.026} color="#d3bfa4"/>}
 </group>})}
 {holes(p,w).map(o=><Frame key={o.id} o={o} t={t} active={o.id===selected} limit={height}/>)}
 <Block x={m(len)/2} y={-.106} h={.21} w={m(len)+t} d={t} color="#c5b199"/>
 </group>
}
function Floor({p,r,active}:{p:Project;r:Room;active:boolean}){
 const shape=useMemo(()=>new T.Shape(corners(p,r).map(q=>new T.Vector2(m(q.x),-m(q.y)))),[p,r])

 return <group><mesh name={r.name} receiveShadow rotation-x={-Math.PI/2} position-y={-.19} onClick={e=>{e.stopPropagation();select(r.id)}}>
 <extrudeGeometry args={[shape,{depth:.19,bevelEnabled:false}]}/>
 <meshStandardMaterial map={pattern(r.floor)} color={active?'#b3e2df':'white'} roughness={.8}/>
 </mesh>
 </group>
}
export const Architecture=memo(function Architecture({p,selected,cut}:Props){
 const back=Math.min(...p.vertices.map(v=>v.y)),front=Math.max(...p.vertices.map(v=>v.y))-back
 function low(w:Wall){
 const {a,b}=line(p,w)
 return cut&&((Math.min(a.y,b.y)-back>front*.44&&Math.abs(a.x-b.x)>Math.abs(a.y-b.y))||Math.min(a.y,b.y)-back>front*.77)
 }
 return <group>
 {p.rooms.map(r=><Floor key={r.id} p={p} r={r} active={selected===r.id}/>)}
 {p.walls.map(w=><Structure key={w.id} p={p} w={w} selected={selected} low={low(w)}/>)}
 {p.vertices.map(v=>{
 const walls=p.walls.filter(w=>w.a===v.id||w.b===v.id)
 if(!walls.length)return null
 const h=m(Math.max(...walls.map(w=>low(w)?Math.min(660,w.h):w.h))),t=m(Math.max(...walls.map(w=>w.t)))
 return <group key={v.id} position={[m(v.x),0,m(v.y)]} onClick={e=>{e.stopPropagation();select(walls[0].id)}}><Block y={h/2-.001} h={h} w={t+.001} d={t+.001} color={walls[0].left}/><Block y={h} h={.005} w={t+.002} d={t+.002} color="#504942"/></group>
 })}
 </group>
},(a,b)=>a.p.vertices===b.p.vertices&&a.p.walls===b.p.walls&&a.p.rooms===b.p.rooms&&a.p.openings===b.p.openings&&a.selected===b.selected&&a.cut===b.cut)
