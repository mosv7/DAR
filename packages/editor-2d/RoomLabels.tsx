import { memo } from 'react'
import { Group, Rect, Text } from 'react-konva'
import { inUnit, type Project, type Unit } from '@dar/domain'
import { area, bounds, interior } from '@dar/geometry'
import { inside, roomAnchor } from '@dar/geometry/network'
import { footprint } from '@dar/spatial-analysis/footprints'
import { drawingFont, tr } from '@dar/i18n'
export const RoomLabels = memo(function RoomLabels({
  p,
  k,
  unit,
  selected,
}: {
  p: Project
  k: number
  unit: Unit
  selected: string
}) {
  const objects = p.items.filter((i) => i.model !== 'rug').map((i) => bounds(footprint(i)))
  return (
    <Group listening={false}>
      {p.rooms.map((r) => {
        const poly = interior(p, r),
          b = bounds(poly),
          middle = roomAnchor(poly)
        if (b.w * k < 65 || b.d * k < 39) return null
        const rect = Math.abs(area(poly) - b.w * b.d) < 0.01
        const dimensions = rect && (selected === r.id || !objects.length) && b.d * k > 66
        const width = Math.min(
          b.w * k - 5,
          Math.max(80, Math.min(182, tr(r.name).length * 8 + 20), dimensions ? 115 : 0),
        )
        const height = dimensions ? 57 : 40
        let center = middle,
          best = Infinity
        if (rect && objects.length) {
          const w = width / k,
            d = height / k
          const obstacles = objects.filter(
            (a) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y,
          )
          for (let col = 0; col <= 10; col++)
            for (let row = 0; row <= 10; row++) {
              const x = b.x + (b.w - w) * (0.06 + col * 0.088),
                y = b.y + (b.d - d) * (0.06 + row * 0.088)
              const penalty = obstacles.reduce(
                (s, t) =>
                  s +
                  Math.max(0, Math.min(t.x + t.w, x + w) - Math.max(t.x, x)) *
                    Math.max(0, Math.min(t.y + t.d, y + d) - Math.max(t.y, y)),
                0,
              )
              const score = penalty / (w * d) + 0.003 * ((col - 5) ** 2 + (row - 5) ** 2)
              if (score < best && inside(poly, { x: x + w / 2, y: y + d / 2 })) {
                center = { x: x + w / 2, y: y + d / 2 }
                best = score
              }
            }
        }
        const label = tr(r.name)
        return (
          <Group key={r.id} x={center.x} y={center.y} scaleX={1 / k} scaleY={1 / k}>
            <Rect
              x={-width / 2}
              y={-height / 2}
              width={width}
              height={height}
              cornerRadius={6}
              fill={selected === r.id ? '#e1f3ee' : '#fffaf2'}
              opacity={0.93}
            />
            <Text
              fontFamily={drawingFont}
              align="center"
              x={-width / 2 + 3}
              y={5 - height / 2}
              width={width - 6}
              text={label}
              fontSize={13}
              fontStyle="bold"
              ellipsis
              wrap="none"
              fill="#193e3a"
            />
            <Text
              fontFamily={drawingFont}
              align="center"
              x={-width / 2}
              y={22 - height / 2}
              width={width}
              text={(area(poly) / 1e6).toFixed(2) + ' ' + tr('m²')}
              fontSize={12}
              fill="#375956"
            />
            {dimensions && (
              <Text
                fontFamily={drawingFont}
                align="center"
                x={-width / 2}
                y={39 - height / 2}
                width={width}
                fontSize={11}
                fill="#6c5843"
                text={
                  inUnit(Math.round(b.w), unit) + ' × ' + inUnit(Math.round(b.d), unit) + ' ' + tr(unit)
                }
              />
            )}
          </Group>
        )
      })}
    </Group>
  )
})
