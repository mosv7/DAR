import * as T from 'three'
const maps = new Map<string, T.CanvasTexture>()
function noise(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
export function pattern(name: string) {
  const existing = maps.get(name)
  if (existing) return existing
  const canvas = document.createElement('canvas'),
    size = name === 'grain' ? 128 : 1024
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!,
    rand = noise(7691)
  const fill = (color: string, x = 0, y = 0, w = size, h = size) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  if (name === 'edge') {
    const fade = ctx.createLinearGradient(0, 0, 0, size)
    fade.addColorStop(0, '#251202ae')
    fade.addColorStop(0.24, '#47210352')
    fade.addColorStop(1, '#47210300')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, size, size)
  } else if (name === 'shadow') {
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256)
    grad.addColorStop(0, '#311700bb')
    grad.addColorStop(0.58, '#321b0a66')
    grad.addColorStop(1, '#321b0a00')
    ctx.scale(2, 2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)
  } else if (name === 'grain') {
    fill('#ffffff')
  } else if (name === 'Tile' || name === 'Stone') {
    fill('#b7a891')
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        fill(name === 'Tile' ? '#e0d1bc' : '#cdbca6', i * 256, j * 256, 254, 254)
        for (let k = 0; k < 500; k++)
          fill('#67452110', i * 256 + rand() * 252, j * 256 + rand() * 252, rand() * 5, rand() * 2)
      }
  } else {
    fill(name === 'Walnut' ? '#573820' : '#b68d6c')
    const dark = name === 'Walnut',
      colors = dark
        ? ['#916340', '#845b41', '#96684c', '#865233']
        : ['#cda584', '#c69873', '#d4a77c', '#cfa780', '#d3ad8a', '#c39b76']
    function plank(x: number, y: number, turn: boolean) {
      ctx.save()
      ctx.translate(x, y)
      if (turn) ctx.rotate(Math.PI / 2)
      fill(colors[Math.floor(rand() * colors.length)], 0, 0, 255, 63)
      for (let i = 0; i < 85; i++)
        fill(
          rand() < 0.55 ? '#40210b0c' : '#fff2d91a',
          rand() * 165,
          rand() * 62,
          rand() * 86 + 3,
          rand() * 2,
        )
      ctx.restore()
    }
    if (name.endsWith(' oak')) {
      for (let row = 0; row < 16; row++)
        for (let col = -1; col < 4; col++)
          plank(col * 256 + (name === 'Staggered oak' ? (row % 2) * 128 : 0), row * 64, false)
    } else
      for (let i = -16; i <= 20; i++)
        for (let j = -4; j < 5; j++) {
          const x = i * 64 + j * 512,
            y = i * 64
          plank(x, y, false)
          plank(x + 320, y - 192, true)
        }
  }
  if (name !== 'shadow' && name !== 'edge') {
    const img = ctx.getImageData(0, 0, size, size)
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rand() - (name === 'grain' ? 1 : 0.5)) * (name === 'grain' ? 32 : 18)
      for (let c = 0; c < 3; c++) img.data[i + c] += n
    }
    ctx.putImageData(img, 0, 0)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = name === 'edge' ? T.ClampToEdgeWrapping : T.RepeatWrapping
  tex.anisotropy = 4
  if (name === 'Oak' || name === 'Walnut') {
    tex.rotation = Math.PI / 4
    tex.repeat.setScalar(1 / 2.4)
  }
  if (name === 'Tile' || name === 'Stone' || name.endsWith(' oak')) tex.repeat.setScalar(1 / 2.4)
  maps.set(name, tex)
  return tex
}
