import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unpack } from '@dar/persistence'
import { net, blocks } from '@dar/geometry'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const click = (page: Page, name: string) => button(page, name).first().click()
async function enter(page: Page, name: string, value: string) {
  const field = page.getByLabel(name, { exact: true }).first()
  await field.fill(value)
  await field.press('Enter')
}
function monitor(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || (m.type() === 'warning' && !m.text().includes('ReadPixels')))
      errors.push(m.text())
  })
  return errors
}
async function ready(page: Page) {
  await page.goto('/')
  await expect(page).toHaveTitle('DAR / Studio')
  await expect(page.locator('header')).toContainText('DAR / Studio')
  await expect(page.locator('vite-error-overlay')).toHaveCount(0)
  await expect(page.locator('.measure')).toBeVisible({ timeout: 15000 })
}
test('editable cutaway at two desktop sizes', async ({ page }) => {
  const errors = monitor(page)
  await ready(page)
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('canvas')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(650)
    await page.screenshot({ path: process.env.TEMP + '/dar-' + width + '.png' })
  }
  await click(page, 'Plan')
  await expect(page.getByText('Plan grid')).toHaveCount(0)
  await expect(page.locator('.konvajs-content')).toBeVisible()
  expect(errors).toEqual([])
})
test('measured room to restored portable design', async ({ page, browser }) => {
  const errors = monitor(page)
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  await enter(page, 'Room width', '400')
  await enter(page, 'Room depth', '500')
  await click(page, 'Add room')
  await expect(page.locator('.inspector strong')).toHaveText('20.00 m²')
  await click(page, 'Wall 1 · 416 cm')
  await click(page, 'Add door')
  await expect(page.getByLabel('Opening width')).toHaveValue('90')
  await click(page, 'Room 1')
  await click(page, 'Wall 2 · 516 cm')
  await click(page, 'Add window')
  await expect(page.getByLabel('Opening width')).toHaveValue('150')
  await page.screenshot({ path: process.env.TEMP + '/dar-plan.png' })
  await click(page, '3D')
  await expect(page.locator('canvas[data-engine]')).toBeVisible()
  await expect(button(page, 'door · 900 mm')).toBeAttached()
  await expect(button(page, 'window · 1500 mm')).toBeAttached()
  await click(page, 'Furniture')
  await click(page, 'Linen sofa')
  await click(page, 'Rotate clockwise')
  await click(page, 'Terracotta')
  await enter(page, 'Price', '17500')
  await click(page, 'Save')
  await expect(page.locator('.save')).toHaveText('Saved')
  await page.reload()
  async function verify(p: Page) {
    await expect(p.locator('.measure')).toHaveText('240 cm', { timeout: 15000 })
    await expect(p.getByLabel('Rotation', { exact: true })).toHaveValue('90')
    await expect(button(p, 'Terracotta')).toHaveAttribute('aria-pressed', 'true')
    await expect(p.locator('.inspector b')).toHaveText('17,500 EGP')
    await expect(button(p, 'door · 900 mm')).toBeAttached()
    await expect(button(p, 'window · 1500 mm')).toBeAttached()
  }
  await verify(page)
  await page.screenshot({ path: process.env.TEMP + '/dar-room.png' })
  await click(page, 'Rotate clockwise')
  await click(page, 'Undo')
  await verify(page)
  await click(page, 'Redo')
  await expect(page.getByLabel('Rotation', { exact: true })).toHaveValue('180')
  await click(page, 'Undo')
  await click(page, 'Export')
  const download = page.waitForEvent('download')
  await click(page, 'Portable project (.dar)')
  const path = await (await download).path()
  const project = unpack(await readFile(path))
  expect(net(project, project.rooms[0])).toBe(20)
  expect(blocks(project, project.walls[0])).toHaveLength(3)
  expect(blocks(project, project.walls[1])).toHaveLength(4)
  expect(project.items[0]).toMatchObject({ price: 17500, angle: 90, finish: '#ae633d' })
  const clean = await browser.newPage()
  const other = monitor(clean)
  await ready(clean)
  await clean.getByLabel('Import project').setInputFiles({
    name: 'invalid.dar',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('invalid'),
  })
  await expect(clean.getByRole('alert')).toContainText('Invalid')
  await expect(button(clean, 'File menu')).toContainText('Garden Apartment')
  await clean.getByLabel('Import project').setInputFiles(path)
  await expect(button(clean, 'File menu')).toContainText('Untitled apartment')
  await verify(clean)
  await click(clean, 'Room 1')
  await expect(clean.locator('.inspector strong')).toHaveText('20.00 m²')
  await clean.close()
  expect(errors.concat(other)).toEqual([])
})
test('freehand rectangle and one command per furniture drag', async ({ page }) => {
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  const box = await page.locator('.konvajs-content').boundingBox()
  const x = box!.x + 150,
    y = box!.y + 120
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 345, y + 360, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('.inspector h2')).toHaveText('Room 1')
  await click(page, 'Furniture')
  await click(page, 'Writing desk')
  const before = await page.getByLabel('X', { exact: true }).inputValue()
  const cx = box!.x + box!.width / 2,
    cy = box!.y + box!.height / 2 - 15
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 60, cy + 40, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByLabel('X', { exact: true })).not.toHaveValue(before)
  await click(page, 'Undo')
  await expect(page.getByLabel('X', { exact: true })).toHaveValue(before)
})

test('wall strokes close an L and survive a view switch', async ({ page }) => {
  const errors = monitor(page)
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  await click(page, 'Wall')
  const box = (await page.locator('.konvajs-content').boundingBox())!
  const x = box.x + 165,
    y = box.y + 160
  for (const [dx, dy] of [
    [0, 0],
    [360, 0],
    [360, 165],
    [215, 165],
    [215, 340],
    [0, 340],
    [0, 0],
  ])
    await page.mouse.click(x + dx, y + dy)
  await click(page, 'Finish drawing')
  await click(page, 'Room 1')
  await expect(page.locator('.inspector strong')).toHaveText(/\d+\.\d+ m²/)
  await page.screenshot({ path: process.env.TEMP + '/dar-L.png' })
  await click(page, '3D')
  await expect(page.locator('canvas[data-engine]')).toBeVisible()
  await click(page, 'Architecture')
  await click(page, 'Column')
  await expect(page.locator('.inspector h2')).toHaveText('Column')
  expect(errors).toEqual([])
})
test('two point tracing and binary portable restoration', async ({ page }) => {
  const errors = monitor(page)
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  await click(page, 'Add room')
  const image = await page.locator('.konvajs-content').screenshot()
  await click(page, 'File menu')
  await click(page, 'New project')
  await page
    .getByLabel('Reference image')
    .setInputFiles({ name: 'room.png', mimeType: 'image/png', buffer: image })
  await expect(button(page, 'Apply scale')).toBeDisabled()
  const box = (await page.locator('.konvajs-content').boundingBox())!
  await page.mouse.click(box.x + 200, box.y + 180)
  await page.mouse.click(box.x + 480, box.y + 180)
  await enter(page, 'Known distance', '420')
  await click(page, 'Apply scale')
  await click(page, 'Lock image')
  await expect(button(page, 'Unlock image')).toBeVisible()
  await click(page, 'Export')
  const download = page.waitForEvent('download')
  await click(page, 'Portable project (.dar)')
  const path = await (await download).path()
  let restored: Uint8Array | undefined
  const p = unpack(await readFile(path), (data) => {
    restored = data
  })
  expect(p.reference!.locked).toBe(true)
  expect(p.reference!.w).not.toBe(6000)
  expect(Buffer.from(restored!)).toEqual(image)
  await page.getByLabel('Import project').setInputFiles(path)
  await expect(button(page, 'Unlock image')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Unlock image')).toBeVisible()
  expect(errors).toEqual([])
})

test('WebGL drag moves the selected mesh and undo restores it', async ({ page }) => {
  const errors = monitor(page)
  await ready(page)
  const initial = await page.getByLabel('X', { exact: true }).inputValue()
  const rect = (await page.locator('.measure').boundingBox())!
  const x = rect.x + rect.width / 2,
    y = rect.y + 58
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 40, y + 30, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByLabel('X', { exact: true })).not.toHaveValue(initial)
  await click(page, 'Undo')
  await expect(page.getByLabel('X', { exact: true })).toHaveValue(initial)
  expect(errors).toEqual([])
})
test('compact viewport and settings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page)
  await page.screenshot({ path: process.env.TEMP + '/dar-compact.png' })
  await click(page, 'Settings')
  await page.getByLabel('Dark theme').check()
  await page.keyboard.press('Escape')
  await expect(page.locator('html')).toHaveClass('dark')
  await click(page, 'Furniture')
  await expect(page.locator('.catalog')).toBeVisible()
})

test('walk mode moves in real coordinates and exits on Escape', async ({ page }) => {
  const errors = monitor(page)
  await ready(page)
  await click(page, 'Walk')
  await expect(page.locator('canvas[data-engine]')).toBeVisible()
  await page.keyboard.down('w')
  try {
    await expect(page.locator('#walk-position')).toContainText(' m', { timeout: 12000 })
  } finally {
    await page.keyboard.up('w')
  }
  await page.screenshot({ path: process.env.TEMP + '/dar-walk.png' })
  await page.keyboard.press('Escape')
  await expect(page.locator('.measure')).toBeVisible()
  expect(errors).toEqual([])
})

import { gltf, textured } from './sample'
test('local glTF import, scale and portable binary asset', async ({ page, browser }) => {
  const errors = monitor(page)
  await ready(page)
  await click(page, 'Imported')
  await page
    .getByLabel('Import model')
    .setInputFiles({ name: 'sample.gltf', mimeType: 'model/gltf+json', buffer: gltf() })
  await page.getByLabel('Source units').selectOption('10')
  await click(page, 'Place at this scale')
  await expect(page.getByLabel('Width', { exact: true })).toHaveValue('1')
  const name = await page.locator('.inspector h2').innerText()
  expect(name).toContain('Local model')
  await click(page, 'Export')
  const download = page.waitForEvent('download')
  await click(page, 'Portable project (.dar)')
  const path = await (await download).path()
  const clean = await browser.newPage()
  const other = monitor(clean)
  await ready(clean)
  await clean.getByLabel('Import project').setInputFiles(path)
  await expect(clean.locator('.inspector .action').filter({ hasText: name })).toBeAttached({
    timeout: 12000,
  })
  await clean.reload()
  await click(clean, name)
  await expect(clean.getByLabel('Width', { exact: true })).toHaveValue('1')
  await clean.close()
  expect(errors.concat(other)).toEqual([])
})

test('partial estimate, editable coverage and print layout', async ({ page }) => {
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  await click(page, 'Add room')
  await click(page, 'Estimate')
  await enter(page, 'Budget', '50000')
  await enter(page, 'Oak flooring coverage', '2')
  await enter(page, 'Oak flooring price', '125')
  await expect(page.getByRole('dialog').locator('strong')).toHaveText('1,250 EGP')
  await expect(page.getByRole('dialog')).toContainText('incomplete')
  await page.screenshot({ path: process.env.TEMP + '/dar-cost.png' })
  const pdf = await page.pdf({ format: 'A4', path: process.env.TEMP + '/dar-cost.pdf' })
  expect(pdf.length).toBeGreaterThan(5000)
  await click(page, 'Close estimate')
  await page.reload()
  await click(page, 'Estimate')
  await expect(page.getByRole('dialog').locator('strong')).toHaveText('1,250 EGP')
})
test('tabletop objects can be grouped, translated and copied', async ({ page }) => {
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'New project')
  await click(page, 'Add room')
  await click(page, 'Furniture')
  await click(page, 'Writing desk')
  await click(page, 'Decoration')
  await click(page, 'Ceramic vase')
  await expect(page.getByLabel('Elevation', { exact: true })).toHaveValue('77')
  await page.getByLabel('Move together with').selectOption({ index: 1 })
  await enter(page, 'X', '240')
  await click(page, 'Writing desk')
  await expect(page.getByLabel('X', { exact: true })).toHaveValue('240')
  await page.keyboard.press('Control+c')
  await page.keyboard.press('Control+v')
  await expect(page.locator('.inspector .action').filter({ hasText: /^Writing desk$/ })).toHaveCount(2)
})

test('named snapshot remains independent and restores as one undoable command', async ({ page }) => {
  await ready(page)
  await click(page, 'File menu')
  await click(page, 'Designs & walkability')
  await page.getByLabel('Snapshot name').fill('Olive layout')
  await click(page, 'Save snapshot')
  await expect(page.getByLabel('Olive layout reachability')).toBeVisible()
  await click(page, 'Close comparison')
  await click(page, 'Terracotta')
  await enter(page, 'Price', '8500')
  await click(page, 'File menu')
  await click(page, 'Designs & walkability')
  await page.getByLabel('Compare with').selectOption({ label: 'Olive layout' })
  await expect(page.locator('.alternative').nth(0)).toContainText('8,500 EGP')
  await expect(page.locator('.alternative').nth(1)).toContainText('0 EGP')
  await page.screenshot({ path: process.env.TEMP + '/dar-compare.png' })
  await click(page, 'Restore snapshot')
  await page.locator('.inspector').getByRole('button', { name: 'Linen sofa', exact: true }).click()
  await expect(button(page, 'Olive')).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Undo')
  await expect(button(page, 'Terracotta')).toHaveAttribute('aria-pressed', 'true')
})

test('Meshopt texture and independent material edits survive portable export and reload', async ({
  page,
  browser,
}) => {
  const errors = monitor(page)
  await ready(page)
  const png = await page.locator('header').screenshot()
  await click(page, 'Imported')
  await page
    .getByLabel('Import model')
    .setInputFiles({ name: 'chair.gltf', mimeType: 'model/gltf+json', buffer: await textured(png) })
  await click(page, 'Place at this scale')
  const name = await page.locator('.inspector h2').innerText()
  await expect(page.getByLabel('Material slot').locator('option')).toHaveText(['1 · Seat', '2 · Frame'])
  await page.getByLabel('Material slot').selectOption('1')
  await page.getByLabel('Part color').fill('#248054')
  await enter(page, 'Part roughness', '27')
  await page.getByLabel('Material slot').selectOption('0')
  await expect(page.getByLabel('Part color')).toHaveValue('#ffffff')
  await click(page, 'Export')
  const download = page.waitForEvent('download')
  await click(page, 'Portable project (.dar)')
  const clean = await browser.newPage()
  const issues = monitor(clean)
  await ready(clean)
  await clean.getByLabel('Import project').setInputFiles(await (await download).path())
  await expect(clean.locator('.inspector .action').filter({ hasText: name })).toBeAttached()
  await clean.reload()
  await click(clean, name)
  await clean.getByLabel('Material slot').selectOption('1')
  await expect(clean.getByLabel('Part color')).toHaveValue('#248054')
  await expect(clean.getByLabel('Part roughness')).toHaveValue('27')
  await click(clean, 'Reset part')
  await expect(clean.getByLabel('Part color')).toHaveValue('#ffffff')
  await clean.close()
  expect(errors.concat(issues)).toEqual([])
})
