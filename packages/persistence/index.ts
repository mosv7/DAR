import Dexie,{type Table} from 'dexie'
import {strFromU8,strToU8,zipSync} from 'fflate'
import {schema,type Project} from '@dar/domain'
import {catalog} from '@dar/furniture'
import {validate} from '@dar/geometry'
export function restore(input:unknown){
 const v=input as {version?:number}
 const parsed=schema.safeParse(v?.version===0?{...v,version:1}:v)
 if(!parsed.success)throw Error('Unsupported or damaged project. Original data kept.')
 const p=validate(parsed.data)
 for(const i of p.items)if(!catalog.some(d=>d.id===i.model))throw Error('Unknown furniture asset')
 if(p.rooms.some(r=>!['Oak','Walnut','Tile','Stone'].includes(r.floor)))throw Error('Unknown floor finish')
 return p
}
export interface StoragePort{save:(p:Project)=>Promise<void>;load:(id:string)=>Promise<Project>;recent:()=>Promise<{id:string;name:string}[]>}
class Library extends Dexie implements StoragePort{
 designs!:Table<{id:string;name:string;time:number;project:Project},string>
 constructor(){super('DARStudio');this.version(1).stores({designs:'id,time'})}
 async save(p:Project){await this.designs.put({id:p.id,name:p.name,time:Date.now(),project:p})}
 async load(id:string){return restore((await this.designs.get(id))?.project)}
 async recent(){return (await this.designs.orderBy('time').reverse().toArray()).map(({id,name})=>({id,name}))}
}
export const library=new Library()
export function pack(p:Project){
 const manifest=[...new Set(p.items.map(i=>i.model))]
 return zipSync({'project.json':strToU8(JSON.stringify(p)),'assets.json':strToU8(JSON.stringify(manifest))},{level:0})
}
// This version only accepts two stored ZIP entries. Never inflate untrusted input.
export function unpack(bytes:Uint8Array){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
 const bad=()=>{throw Error('Invalid or unsupported DAR archive')}
 if(bytes.length>8_000_000||bytes.length<100)bad()
 const values:unknown[]=[]
 let pos=0
 for(const file of ['project.json','assets.json']){
 if(view.getUint32(pos,true)!==0x04034b50||view.getUint16(pos+8,true)!==0||view.getUint16(pos+6,true)!==0)bad()
 const len=view.getUint32(pos+18,true),n=view.getUint16(pos+26,true)
 if(len!==view.getUint32(pos+22,true)||view.getUint16(pos+28,true)||strFromU8(bytes.subarray(pos+30,pos+30+n))!==file)bad()
 pos+=30+n
 if(pos+len>bytes.length)bad()
 values.push(JSON.parse(strFromU8(bytes.subarray(pos,pos+len))))
 pos+=len
 }
 const p=restore(values[0])
 const canonical=pack(values[0] as Project)
 // Compare content, CRCs and directory, ignoring ZIP timestamps only.
 if(canonical.length!==bytes.length)bad()
 let local=0,central=pos
 for(let i=0;i<2;i++){
 canonical.set(bytes.subarray(local+10,local+14),local+10)
 canonical.set(bytes.subarray(central+12,central+16),central+12)
 local+=30+view.getUint16(local+26,true)+view.getUint32(local+18,true)
 central+=46+view.getUint16(central+28,true)
 }
 if(!canonical.every((v,i)=>v===bytes[i]))bad()
 return p
}
