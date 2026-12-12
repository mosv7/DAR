import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
const vite = await createServer({
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/geometries/RoundedBoxGeometry.js',
      'three/examples/jsm/utils/BufferGeometryUtils.js',
    ],
  },
  server: { port: 5196, host: '127.0.0.1', strictPort: true },
})
await vite.listen()
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5196/?thumbnails')
  await mkdir('apps/web/public/models', { recursive: true })
  const images = await page.evaluate(
    async (root) => {
      const { renderCatalog } = await import('/@fs/' + root + '/packages/furniture/preview.ts')
      return renderCatalog()
    },
    process.cwd().replaceAll('\\', '/'),
  )
  for (const [model, data] of Object.entries(images))
    await writeFile(
      'apps/web/public/models/' + model + '.webp',
      Buffer.from(data.split(',')[1], 'base64'),
    )
  console.log('Rendered', Object.keys(images).length, 'models')
} finally {
  await browser.close()
  await vite.close()
}
