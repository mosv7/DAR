import {useState} from 'react'
import {Armchair,Bath,BrickWall,ChevronDown,DoorOpen,Flower2,Frame,Heart,History,LampDesk,MousePointer2,PanelTop,Refrigerator,Search,SlidersHorizontal,Sofa,SquareDashed} from 'lucide-react'
import {catalog} from '@dar/furniture'
import {bounds} from '@dar/geometry'
import {changeMode,createRoom,place,set,useStudio,type Tool} from '@dar/editor-core'
import {Field,Menu,Action} from './Controls'
const categories=[['Furniture',Sofa],['Architecture',BrickWall],['Kitchen',Refrigerator],['Bathroom',Bath],['Lighting',LampDesk],['Decoration',Frame],['Plants',Flower2],['Favorites',Heart],['Recent',History]] as const
const tools=[['Select',MousePointer2],['Room',SquareDashed],['Door',DoorOpen],['Window',PanelTop]] as const
function Architecture(){
 const {p,tool}=useStudio()
 const [w,width]=useState(4000),[d,depth]=useState(5000)
 const box=bounds(p.vertices)
 function choose(t:Tool){changeMode('Plan');set({tool:t})}
 return <>
 <div className="tools">{tools.map(([name,Icon])=><button key={name} aria-pressed={name===tool} onClick={()=>choose(name)}><Icon/>{name}</button>)}</div>
 <section><h3>Room interior</h3><div className="row"><Field label="Room width" short="Width" value={w} change={width}/><Field label="Room depth" short="Depth" value={d} change={depth}/></div>
 <button className="primary wide" onClick={()=>{changeMode('Plan');createRoom(p.rooms.length?box.x+box.w:0,box.y,w,d)}}>Add room</button></section>
 <section><h3>Plan controls</h3><p>Drag between opposite interior corners. Hold Alt to bypass the 5 cm grid.</p><p>Scroll to zoom. Drag empty space or use the middle mouse button to pan.</p><p>Select a wall to add a centered opening or adjust its finish.</p></section></>
}
function list(key:string):string[]{try{return JSON.parse(localStorage.getItem(key)??'[]')}catch{return []}}
export function Library(){
 const {category,panel}=useStudio()
 const [search,query]=useState(''),[favorites,fav]=useState(()=>list('favorites')),[all,showAll]=useState(false)
 const [recent,update]=useState(()=>list('recent'))
 function used(id:string){const next=[id,...recent.filter(v=>v!==id)].slice(0,16);update(next);localStorage.setItem('recent',JSON.stringify(next))}
 const matches=catalog.filter(d=>(all||search||d.category===category||category==='Favorites'&&favorites.includes(d.id)||category==='Recent'&&recent.includes(d.id))&&d.name.toLowerCase().includes(search.toLowerCase()))
 if(category==='Recent')matches.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id))
 return <>
 <nav>{categories.map(([name,Icon])=><button key={name} title={name} aria-label={name} aria-pressed={panel&&name===category} onClick={()=>{
 set({category:name,panel:name===category?!panel:true,tool:'Select'})
 if(name==='Architecture')changeMode('Plan')
 query('');showAll(false)
 }}><Icon/></button>)}</nav>
 {panel&&<aside className="library">
 <h2>{all?'All assets':category}</h2>
 {category==='Architecture'?<Architecture/>:<>
 <div className="search"><div><Search/><input aria-label="Search furniture" type="search" placeholder="Search furniture…" value={search} onChange={e=>query(e.target.value)}/></div>
 <Menu label="Filter catalog" trigger={<SlidersHorizontal/>}><Action run={()=>showAll(true)}><Armchair/> All assets</Action><Action run={()=>showAll(false)}><ChevronDown/> {category} only</Action></Menu></div>
 <div className="catalog">{matches.map(item=><div className="tile" key={item.id}>
 <button title={item.name} aria-label={item.name} draggable onDragStart={e=>{e.dataTransfer.setData('dar',item.id);used(item.id)}} onClick={()=>{place(item.id);used(item.id)}}>
 <img draggable={false} src={'./models/'+item.id+'.webp'} alt=""/></button>
 <button className={'heart '+(favorites.includes(item.id)?'liked':'')} aria-label={'Favorite '+item.name} onClick={()=>{
 const next=favorites.includes(item.id)?favorites.filter(v=>v!==item.id):[...favorites,item.id];fav(next);localStorage.setItem('favorites',JSON.stringify(next))
 }}><Heart/></button></div>)}</div>
 {!matches.length&&<p>{category==='Favorites'?'Use the heart on a model to save it here.':category==='Recent'?'Placed models will appear here.':'No matching models.'}</p>}
 </>}
 </aside>}
 </>
}
