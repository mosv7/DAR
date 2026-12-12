import type { Project } from '@dar/domain'
import { bounds, blocks, line } from '@dar/geometry'
// Only numeric coordinates and schema-validated hex colors enter the SVG.
export function preview(p: Project) {
  const b = bounds(p.vertices)
  const walls = p.walls.flatMap((w) => {
    const l = line(p, w)
    return blocks(p, w, 1000)
      .filter((v) => v.bottom === 0)
      .map((v) => {
        const a = l.point(v.start),
          c = l.point(v.end)
        return (
          '<line x1="' +
          Math.round(a.x) +
          '" x2="' +
          Math.round(c.x) +
          '" y1="' +
          Math.round(a.y) +
          '" y2="' +
          Math.round(c.y) +
          '" stroke="#403c38" stroke-width="' +
          w.t +
          '"/>'
        )
      })
  })
  const objects = p.items.map(
    (i) =>
      '<rect width="' +
      i.w +
      '" height="' +
      i.d +
      '" x="' +
      -i.w / 2 +
      '" y="' +
      -i.d / 2 +
      '" transform="translate(' +
      i.x +
      ' ' +
      i.y +
      ') rotate(' +
      i.angle +
      ')" fill="' +
      i.finish +
      '"/>',
  )
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    [b.x - 400, b.y - 400, b.w + 800, b.d + 800].join(' ') +
    '">' +
    objects.join('') +
    walls.join('') +
    '</svg>'
  )
}
