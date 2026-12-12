import { preview } from 'vite'
import { chromium } from '@playwright/test'
const server = await preview({ preview: { host: '127.0.0.1', port: 5199, strictPort: true } })
const browser = await chromium.launch({
  headless: !process.argv.includes('--headed'),
  args: ['--enable-unsafe-swiftshader'],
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
    const measure = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const start = performance.now()
          const samples = []
          let prev = start
          const frame = (t) => {
            if (t > prev) samples.push(t - prev)
            prev = t
            if (t - start < 6000) requestAnimationFrame(frame)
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
    )
    console.log(quality, measure)
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
