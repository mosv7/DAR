import { preview } from 'vite'
import { chromium } from '@playwright/test'
const server = await preview({ preview: { host: '127.0.0.1', port: 5199, strictPort: true } })
const browser = await chromium.launch({
  headless: !process.argv.includes('--headed'),
  channel: process.argv.includes('--software') ? undefined : 'chromium',
  args: process.argv.includes('--software')
    ? ['--enable-unsafe-swiftshader']
    : ['--enable-gpu', '--use-angle=d3d11', '--force-high-performance-gpu'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:5199')
  await page.locator('.measure').waitFor()
  const gpu = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  console.log(browser.version(), gpu)
  for (const quality of ['Balanced', 'High']) {
    await page.getByLabel('Settings').click()
    await page.getByLabel('Render quality').selectOption(quality)
    await page.getByLabel('Live 3D metrics').check()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(1800)
    for (const action of ['still', 'orbit', 'drag']) {
      const r = await page.locator('.measure').boundingBox()
      const box = await page.locator('.viewport canvas').boundingBox()
      const startX = action === 'drag' ? r.x + r.width / 2 : box.x + 22,
        startY = action === 'drag' ? r.y + 63 : box.y + 40
      const x = page.getByLabel('X', { exact: true })
      const initial = await x.inputValue()
      if (action !== 'still') {
        await page.mouse.move(startX, startY)
        await page.mouse.down()
      }
      const measure = await page.evaluate(
        ({ action, startX, startY }) =>
          new Promise((resolve) => {
            const start = performance.now()
            const samples = []
            let prev = start
            const frame = (t) => {
              if (t > prev) samples.push(t - prev)
              prev = t
              if (action !== 'still') {
                const k = Math.min(1, (t - start) / 5000)
                document
                  .querySelector('.viewport canvas')
                  .dispatchEvent(
                    new PointerEvent('pointermove', {
                      bubbles: true,
                      clientX:
                        startX + (action === 'orbit' ? 160 : 44) * (1 - Math.cos(k * 5 * Math.PI)),
                      clientY: startY + 24 * Math.sin(k * 6 * Math.PI),
                      pointerId: 1,
                      pointerType: 'mouse',
                      buttons: 1,
                      isPrimary: true,
                    }),
                  )
              }
              if (t - start < 5000) requestAnimationFrame(frame)
              else
                resolve({
                  frames: samples.length,
                  timeMs: Math.round(t - start),
                  fps: ((samples.length * 1000) / (t - start)).toFixed(1),
                  medianMs: samples.sort((a, b) => a - b)[Math.floor(samples.length / 2)].toFixed(1),
                  stats: document.querySelector('.metrics').textContent,
                })
            }
            requestAnimationFrame(frame)
          }),
        { action, startX, startY },
      )
      if (action !== 'still') {
        await page.mouse.move(startX + (action === 'orbit' ? 320 : 88), startY)
        await page.mouse.up()
      }
      if (action === 'drag') {
        await page.waitForTimeout(500)

        if ((await x.inputValue()) === initial) throw Error('Drag did not move item')
        await page.keyboard.press('Control+z')
        await page.waitForTimeout(300)
      }
      if (action === 'orbit') {
        const moved = await page.locator('.measure').boundingBox()
        if (Math.abs(moved.x - r.x) < 5) throw Error('Orbit did not change view')
        await page.keyboard.press('f')
        await page.waitForTimeout(500)
      }
      console.log(quality, action, measure)
    }
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
