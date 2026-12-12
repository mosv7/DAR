type RGB = number[]
const delta = (a: RGB, b: RGB) =>
  0.3 * (a[0] - b[0]) ** 2 + 0.59 * (a[1] - b[1]) ** 2 + 0.11 * (a[2] - b[2]) ** 2
// Quantize to 5-bit buckets, then refine representative colors with weighted Lloyd iterations.
export function palette(pixels: Uint8ClampedArray) {
  const bins = new Map<number, RGB>()
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2],
      weight = pixels[i + 3] / 255
    if (weight < 0.1) continue
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
    const bin = bins.get(key) ?? [0, 0, 0, 0]
    bin[0] += r * weight
    bin[1] += g * weight
    bin[2] += b * weight
    bin[3] += weight
    bins.set(key, bin)
  }
  const pts = [...bins.values()]
    .map(([r, g, b, w]) => [r / w, g / w, b / w, w])
    .sort((a, b) => b[3] - a[3])
  if (!pts.length) throw Error('No visible colors in this image')
  let centers = [pts[0]]
  while (centers.length < 6) {
    let best = 0,
      seed: RGB | undefined
    for (const v of pts) {
      const d = Math.min(...centers.map((c) => delta(c, v)))
      const score = d * Math.sqrt(v[3])
      if (d > 144 && score > best) {
        best = score
        seed = v
      }
    }
    if (!seed) break
    centers.push(seed)
  }
  for (let round = 0; round < 12; round++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const v of pts) {
      let j = 0
      for (let k = 1; k < centers.length; k++) if (delta(centers[k], v) < delta(centers[j], v)) j = k
      for (let k = 0; k < 3; k++) sums[j][k] += v[k] * v[3]
      sums[j][3] += v[3]
    }
    centers = sums.filter((s) => s[3]).map(([r, g, b, w]) => [r / w, g / w, b / w, w])
  }
  return centers
    .sort((a, b) => b[3] - a[3])
    .map(
      (c) =>
        '#' +
        c
          .slice(0, 3)
          .map((n) => Math.round(n).toString(16).padStart(2, '0'))
          .join(''),
    )
}
