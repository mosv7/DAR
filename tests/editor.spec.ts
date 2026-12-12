import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {unpack} from '@dar/persistence'
import {net,blocks} from '@dar/geometry'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const click=(page:Page,name:string)=>button(page,name).first().click()
async function enter(page:Page,name:string,value:string){
 const field=page.getByLabel(name,{exact:true}).first()
 await field.fill(value);await field.press('Enter')
}
function monitor(page:Page){
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!m.text().includes('ReadPixels'))errors.push(m.text())})
 return errors
}
async function ready(page:Page){
 await page.goto('/');await expect(page).toHaveTitle('DAR / Studio')
 await expect(page.locator('header')).toContainText('DAR / Studio')
 await expect(page.locator('vite-error-overlay')).toHaveCount(0)
 await expect(page.locator('.measure')).toBeVisible({timeout:15000})
}
test('editable cutaway at two desktop sizes',async({page})=>{
 const errors=monitor(page)
 await ready(page)
 for(const [width,height] of [[1366,768],[1920,1080]]){
 await page.setViewportSize({width,height})
 await expect(page.locator('canvas')).toBeVisible()
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(650)
 await page.screenshot({path:process.env.TEMP+'/dar-'+width+'.png'})
 }
 await click(page,'Plan')
 await expect(page.getByText('Plan grid')).toHaveCount(0)
 await expect(page.locator('.konvajs-content')).toBeVisible()
 expect(errors).toEqual([])
})
test('measured room to restored portable design',async({page,browser})=>{
 const errors=monitor(page)
 await ready(page)
 await click(page,'File menu');await click(page,'New project')
 await enter(page,'Room width','400');await enter(page,'Room depth','500')
 await click(page,'Add room')
 await expect(page.locator('.inspector strong')).toHaveText('20.00 m²')
 await click(page,'Wall 1 · 416 cm');await click(page,'Add door')
 await expect(page.getByLabel('Opening width')).toHaveValue('90')
 await click(page,'Room 1');await click(page,'Wall 2 · 516 cm');await click(page,'Add window')
 await expect(page.getByLabel('Opening width')).toHaveValue('150')
 await page.screenshot({path:process.env.TEMP+'/dar-plan.png'})
 await click(page,'3D')
 await expect(page.locator('canvas[data-engine]')).toBeVisible()
 await expect(button(page,'door · 900 mm')).toBeAttached()
 await expect(button(page,'window · 1500 mm')).toBeAttached()
 await click(page,'Furniture');await click(page,'Linen sofa')
 await click(page,'Rotate clockwise');await click(page,'Terracotta')
 await enter(page,'Price','17500')
 await click(page,'Save');await expect(page.locator('.save')).toHaveText('Saved')
 await page.reload()
 async function verify(p:Page){
 await expect(p.locator('.measure')).toHaveText('240 cm',{timeout:15000})
 await expect(p.getByLabel('Rotation',{exact:true})).toHaveValue('90')
 await expect(button(p,'Terracotta')).toHaveAttribute('aria-pressed','true')
 await expect(p.locator('.inspector b')).toHaveText('17,500 EGP')
 await expect(button(p,'door · 900 mm')).toBeAttached()
 await expect(button(p,'window · 1500 mm')).toBeAttached()
 }
 await verify(page)
 await page.screenshot({path:process.env.TEMP+'/dar-room.png'})
 await click(page,'Rotate clockwise');await click(page,'Undo');await verify(page)
 await click(page,'Redo');await expect(page.getByLabel('Rotation',{exact:true})).toHaveValue('180')
 await click(page,'Undo')
 await click(page,'Export')
 const download=page.waitForEvent('download')
 await click(page,'Portable project (.dar)')
 const path=await (await download).path()
 const project=unpack(await readFile(path))
 expect(net(project,project.rooms[0])).toBe(20)
 expect(blocks(project,project.walls[0])).toHaveLength(3)
 expect(blocks(project,project.walls[1])).toHaveLength(4)
 expect(project.items[0]).toMatchObject({price:17500,angle:90,finish:'#ae633d'})
 const clean=await browser.newPage()
 const other=monitor(clean)
 await ready(clean)
 await clean.getByLabel('Import project').setInputFiles({name:'invalid.dar',mimeType:'application/octet-stream',buffer:Buffer.from('invalid')})
 await expect(clean.getByRole('alert')).toContainText('Invalid')
 await expect(button(clean,'File menu')).toContainText('Garden Apartment')
 await clean.getByLabel('Import project').setInputFiles(path)
 await expect(button(clean,'File menu')).toContainText('Untitled apartment')
 await verify(clean)
 await click(clean,'Room 1')
 await expect(clean.locator('.inspector strong')).toHaveText('20.00 m²')
 await clean.close()
 expect(errors.concat(other)).toEqual([])
})
test('freehand rectangle and one command per furniture drag',async({page})=>{
 await ready(page)
 await click(page,'File menu');await click(page,'New project')
 const box=await page.locator('.konvajs-content').boundingBox()
 const x=box!.x+150,y=box!.y+120
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+345,y+360,{steps:4});await page.mouse.up()
 await expect(page.locator('.inspector h2')).toHaveText('Room 1')
 await click(page,'Furniture');await click(page,'Writing desk')
 const before=await page.getByLabel('X',{exact:true}).inputValue()
 const cx=box!.x+box!.width/2,cy=box!.y+box!.height/2-15
 await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+60,cy+40,{steps:8});await page.mouse.up()
 await expect(page.getByLabel('X',{exact:true})).not.toHaveValue(before)
 await click(page,'Undo')
 await expect(page.getByLabel('X',{exact:true})).toHaveValue(before)
})
