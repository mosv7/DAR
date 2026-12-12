export const finishes = {
  Glass: { roughness: 0.08, metalness: 0, opacity: 0.32 },
  Fabric: { roughness: 0.84, metalness: 0 },
  Leather: { roughness: 0.52, metalness: 0 },
  'Natural oak': { roughness: 0.59, metalness: 0 },
  Walnut: { roughness: 0.43, metalness: 0 },
  Marble: { roughness: 0.19, metalness: 0 },
  Stone: { roughness: 0.75, metalness: 0 },
  Concrete: { roughness: 0.96, metalness: 0 },
  Porcelain: { roughness: 0.24, metalness: 0 },
  Ceramic: { roughness: 0.34, metalness: 0 },
  'Painted plaster': { roughness: 0.89, metalness: 0 },
  'Brushed metal': { roughness: 0.38, metalness: 0.72 },
} as const
export const floorOptions = ['Oak', 'Walnut', 'Straight oak', 'Staggered oak', 'Stone', 'Tile']
