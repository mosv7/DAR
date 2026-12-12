import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {pattern} from '@dar/materials'
import {catalog} from './index'
const black='#302b25',cream='#ede1cb',ivory='#fbf2e5',wood='#92603c',brass='#bd9052'
const geometryCache=new Map<string,T.BufferGeometry>()
export function buildModel(id:string,finish:string){
 const key=id+finish
 if(geometryCache.has(key))return geometryCache.get(key)!
 const entry=catalog.find(d=>d.id===id)!
 const w=entry.w/1000,h=entry.h/1000,d=entry.d/1000
 const parts:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,c:string,x:number,y:number,z:number,rx=0,ry=0,rz=0){
 const geo=g.index?g.toNonIndexed():g,pos=geo.getAttribute('position'),col=new T.Color(c),colors=[],uv=[]
 geo.computeBoundingBox()
 const b=geo.boundingBox!
 for(let i=0;i<pos.count;i++){
 const t=(pos.getY(i)-b.min.y)/(b.max.y-b.min.y||1),shade=.68+.32*Math.min(1,t*2)
 colors.push(col.r*shade,col.g*shade,col.b*shade)
 uv.push((pos.getX(i)+pos.getZ(i)*.45)*2,(pos.getY(i)+pos.getZ(i)*.82)*2)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.rotateX(rx);geo.rotateZ(rz);geo.rotateY(ry);geo.translate(x,y,z)
 parts.push(geo)
 }
 function box(c:string,x:number,y:number,z:number,width:number,height:number,depth:number,r=.01,rx=0,ry=0,rz=0){
 add(r?new RoundedBoxGeometry(width,height,depth,r>.05?3:1,r):new T.BoxGeometry(width,height,depth),c,x,y,z,rx,ry,rz)
 }
 function cyl(c:string,x:number,y:number,z:number,r:number,height:number,bottom=r,rz=0){
 add(new T.CylinderGeometry(r,bottom,height,24),c,x,y,z,0,0,rz)
 }
 function ball(c:string,x:number,y:number,z:number,a:number,b:number,f:number,rx=0,ry=0,rz=0){
 add(new T.SphereGeometry(1,14,10).scale(a,b,f),c,x,y,z,rx,ry,rz)
 }
 function legs(height:number,margin=.07,r=.028,c=wood){
 for(const side of [-1,1])for(const front of [-1,1])cyl(c,side*(w/2-margin),height/2,front*(d/2-margin),r,height,r*.7,side*.055)
 }
 const f=finish
 switch(id){
 case 'column':case 'beam':box(f,0,h/2,0,w,h,d,.002);break
 case 'sofa':
 for(const s of [-1,1]){cyl(black,s*1.04,.056,-.643,.035,.112);cyl(black,s*1.04,.056,s===1?.611:.083,.035,.112)}
 box(f,0,.205,-.285,2.36,.26,.94,.055)
 box(f,.79,.205,.32,.77,.26,.87,.05)
 box(f,0,.49,-.666,2.36,.57,.21,.06)
 for(const s of [-1,1]){
 box(f,s*1.096,.39,-.22,.208,.55,1.08,.068)
 box(f,s*1.096,.39,-.22,.213,.018,1.08,.008)
 }
 for(let i=-1;i<=1;i++){
 const z=i===1?.11:-.205,l=i===1?1.32:.69
 box(f,i*.662,.371,z,.656,.202,l,.064)
 box(f,i*.662,.381,z,.66,.012,l+.002,.005)
 box(f,i*.661,.597,-.475,.665,.466,.238,.087,-.17)
 }
 for(const s of [-1,1])box(s===1?'#d2bda4':'#e0cdb1',s*.775,.646,-.208,.423,.433,.198,.088,-.24,-s*.38,s*.39)
 break
 case 'chair':case 'pouf':
 legs(.1,.13,.04)
 box(f,0,.235,0,w,.36,d,.145)
 if(id==='chair'){
 box(f,0,.516,-.267,w,.565,.325,.155,-.09)
 for(const s of [-1,1])box(f,s*.33,.42,.006,.19,.48,.823,.094)
 box(f,0,.399,.089,.56,.176,.645,.079)
 }else box(f,0,.362,0,w+.002,.012,d+.002,.005)
 break
 case 'coffee':
 for(const x of [-.32,.32])cyl(f,x,.173,0,.128,.346)
 add(new T.CylinderGeometry(1,1,.066,48).scale(.55,1,.375),f,0,.362,0)
 break
 case 'dining':case 'side':
 cyl(f,0,h-.04,0,w/2,.08)
 cyl(f,0,h*.45,0,w*.147,h*.89,w*.21)
 for(let i=0;i<28;i++){const a=i*Math.PI/14;cyl(f,Math.cos(a)*w*.17,h*.45,Math.sin(a)*w*.17,w*.014,h*.86)}
 cyl(wood,0,.026,0,w*.215,.052)
 break
 case 'seat':
 legs(.45,.051,.024,f)
 box('#c19a69',0,.45,0,w,.065,d,.032)
 for(const s of [-1,1])cyl(f,s*.208,.622,-.217,.018,.46)
 box(f,0,.842,-.21,.472,.046,.05,.02)
 box('#d3ac77',0,.702,-.208,.402,.22,.022)
 for(let i=-8;i<=8;i++)cyl(f,i*.022,.701,-.19,.003,.22)
 break
 case 'desk':
 legs(.72,.089,.042,f)
 box(f,0,.728,0,w,.084,d,.025)
 box(f,0,.622,0,w-.185,.138,.59)
 for(const x of [-.33,.33])box(brass,x,.625,.31,.162,.015,.031)
 break
 case 'bed':
 box(f,0,.239,0,w,.382,d,.078)
 box(f,0,.61,-.984,w,1,.18,.083)
 box(ivory,0,.511,.047,1.74,.256,1.98,.104)
 box(cream,0,.638,.307,1.787,.176,1.51,.081)
 for(const x of [-.437,.437]){
 box(cream,x,.731,-.632,.818,.21,.521,.099,.22)
 box(ivory,x,.758,-.49,.75,.174,.396,.085,.28)
 }
 box('#928358',0,.818,-.323,.654,.209,.292,.089,.3)
 box('#b18365',0,.725,.622,1.803,.108,.445,.048)
 for(let i=0;i<7;i++)box('#c69879',0,.78,.463+i*.048,1.749,.009,.01,.003)
 break
 case 'rug':
 box(f,0,.007,0,w,.014,d,.006)
 for(const s of [-1,1])for(const m of [.06,.11,.14]){
 box(cream,0,.015,s*(d/2-m),w-m*2,.001,.011,0)
 box(cream,s*(w/2-m),.015,0,.011,.001,d-m*2,0)
 }
 break
 case 'lamp':
 cyl('#ba8c5f',0,.144,0,.071,.288,.081)
 cyl(brass,0,.293,0,.016,.102)
 add(new T.SphereGeometry(.175,24,12,0,Math.PI*2,0,Math.PI/2),f,0,.3,0)
 cyl('#ffefab',0,.299,0,.173,.008)
 break
 case 'tree':case 'plant':{
 const tree=id==='tree'
 cyl('#b38a64',0,.214,0,.215,.424,.144)
 cyl('#4c3423',0,.418,0,.198,.015)
 if(tree)cyl(wood,0,.951,0,.02,1.15,.036)
 for(let i=0;i<(tree?75:19);i++){
 const a=i*2.4,r=.13+.18*Math.sin(i*1.75)**2,x=Math.sin(a)*r,z=Math.cos(a)*r
 const y=tree?1.39+Math.cos(i*3.77)*.335:1.27-r*1.1+.18*Math.cos(i*3.13)
 const l=Math.hypot(r,y-.396)
 add(new T.CylinderGeometry(.006,.009,l,5),tree?wood:f,x/2,(y+.396)/2,z/2,Math.atan2(r,y-.396),a)
 ball(i%3===0?'#849250':i%3===1?f:'#39502b',x,y,z,tree?.086:.108,tree?.146:.32,tree?.073:.038,.45+r*1.35,a,.18)
 }
 break}
 case 'art':case 'tv':
 box(f,0,h/2,0,w,h,d,.017)
 box(id==='tv'?'#191b1d':cream,0,h/2,d/2,w-.047,h-.048,.006,0)
 if(id==='art'){
 box('#dcb994',0,.41,.034,1.05,.58,.004,0)
 ball('#ffe9b7',.24,.53,.039,.097,.097,.002)
 for(let i=0;i<16;i++){const a=.1+Math.sin(i*7)**2*.137;box(i%2?wood:'#ab7752',-.468+i*.062,.12+a/2,.041,.062,a,.003,0)}
 }
 break
 case 'bath':
 box(f,0,.29,0,w,.58,d,.148)
 box('#c1d2cc',0,.581,0,w-.17,.015,d-.17,.007)
 for(const s of [-1,1]){box(f,0,.569,s*.332,w,.082,.085,.04);box(f,s*.78,.569,0,.092,.082,.667,.038)}
 break
 case 'toilet':
 box(f,0,.496,-.257,.417,.568,.19,.054)
 cyl(f,0,.202,.036,.172,.4,.126)
 ball(f,0,.369,.048,.212,.116,.305)
 box(ivory,0,.469,.065,.41,.057,.559,.026)
 break
 default:{
 const fridge=id==='fridge',consoleUnit=id==='console',wardrobe=id==='wardrobe'
 const n=wardrobe?3:consoleUnit?4:2,offset=consoleUnit?.132:.052
 if(consoleUnit)legs(.169,.104,.023)
 else box(black,0,.039,0,w-.09,.074,d-.08,0)
 box(f,0,(h+offset)/2-.027,0,w,h-offset-.054,d-.05,.012)
 for(let i=0;i<n;i++){
 const x=(i+.5)*w/n-w/2
 box(f,x,(h+offset)/2-.028,d/2-.021,w/n-.009,h-offset-.07,.042,.007)
 if(!consoleUnit)box(fridge?black:brass,x,h*.643,d/2,.015,h*.21,.021)
 }
 box(consoleUnit||wardrobe||fridge?f:cream,0,h-.026,0,w,.052,d)
 if(id==='sink'||id==='basin'){
 box('#70695f',0,h+.001,0,w*.708,.021,d*.66)
 box('#c6bcb2',0,h+.012,0,w*.657,.009,d*.581)
 cyl(black,0,h+.109,-.227,.016,.224)
 box(black,0,h+.217,-.149,.032,.032,.18)
 }
 if(id==='hob'){
 box(black,0,h+.002,0,.674,.026,.493)
 for(const x of [-.164,.164])for(const z of [-.117,.117])cyl('#544f48',x,h+.018,z,.093,.01)
 }
 }}
 const merged=mergeGeometries(parts)
 merged.computeBoundingBox()
 const size=merged.boundingBox!.getSize(new T.Vector3())
 merged.center().scale(1/size.x,1/size.y,1/size.z).translate(0,.5,0)
 geometryCache.set(key,merged)
 return merged
}
let fabric:T.MeshStandardMaterial
export function surface(){return fabric??=new T.MeshStandardMaterial({vertexColors:true,map:pattern('grain'),roughness:.84})}
