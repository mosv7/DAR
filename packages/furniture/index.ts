import { uid, type Item } from '@dar/domain'
export const colors = [
  '#e3d1b9',
  '#baa48c',
  '#777348',
  '#b99974',
  '#435e59',
  '#ae633d',
  '#d4c1a2',
  '#928d85',
]
export const imported = new Map<string, number[]>()
export const previews = new Map<string, string>()
export function thumbnail(model: string) {
  return previews.get(model) ?? './models/' + model + '.webp'
}
type Definition = {
  id: string
  name: string
  w: number
  d: number
  h: number
  finish: string
  category: string
}
function model(
  id: string,
  name: string,
  w: number,
  d: number,
  h: number,
  finish: string,
  category = 'Furniture',
): Definition {
  return { id, name, w, d, h, finish, category }
}
const oak = '#b28560',
  walnut = '#885334',
  linen = colors[0]
export const catalog = [
  model('column', 'Column', 350, 350, 2800, '#efe3d0', 'Architecture'),
  model('beam', 'Beam', 3500, 250, 400, '#efe3d0', 'Architecture'),
  model('sofa', 'Linen sofa', 2400, 1550, 820, colors[2]),
  model('chair', 'Bouclé armchair', 850, 850, 800, linen),
  model('coffee', 'Travertine table', 1100, 750, 395, '#dbc2a4'),
  model('console', 'Walnut console', 1800, 450, 650, walnut),
  model('dining', 'Round dining table', 1300, 1300, 760, oak),
  model('bed', 'Upholstered bed', 1800, 2140, 1100, colors[1]),
  model('desk', 'Writing desk', 1550, 700, 770, walnut),
  model('pouf', 'Linen ottoman', 780, 520, 430, linen),
  model('seat', 'Cane chair', 490, 520, 860, oak),
  model('side', 'Bedside table', 510, 510, 490, oak),
  model('wardrobe', 'Wardrobe', 1800, 620, 2300, oak),
  model('rug', 'Woven rug', 3200, 2600, 16, '#c9ae91', 'Decoration'),
  model('tv', 'Wall television', 1540, 65, 890, '#26241f', 'Decoration'),
  model('art', 'Framed landscape', 1300, 55, 820, walnut, 'Decoration'),
  model('plant', 'Bird of paradise', 820, 820, 1460, '#526333', 'Plants'),
  model('tree', 'Olive tree', 950, 950, 1890, '#64733c', 'Plants'),
  model('lamp', 'Dome lamp', 350, 350, 475, '#efcba1', 'Lighting'),
  model('counter', 'Base cabinet', 900, 630, 910, '#c59973', 'Kitchen'),
  model('sink', 'Kitchen sink', 950, 630, 910, '#b88c66', 'Kitchen'),
  model('hob', 'Cooktop cabinet', 900, 630, 910, walnut, 'Kitchen'),
  model('fridge', 'Refrigerator', 820, 730, 1900, '#aea79c', 'Kitchen'),
  model('bath', 'Soaking tub', 1650, 740, 610, '#f4efe8', 'Bathroom'),
  model('basin', 'Vanity basin', 800, 500, 880, oak, 'Bathroom'),
  model('vase', 'Ceramic vase', 170, 170, 280, '#b7865a', 'Decoration'),
  model('books', 'Art books', 320, 240, 113, '#899076', 'Decoration'),
  model('toilet', 'Toilet', 425, 710, 780, '#f4f1eb', 'Bathroom'),
]
export function make(model: string, x: number, y: number, angle = 0, e?: number): Item {
  const def = catalog.find((d) => d.id === model)
  if (!def) throw Error('Unsupported model ' + model)
  const { name, w, d, h, finish } = def
  return {
    id: uid(),
    name,
    w,
    d,
    h,
    finish,
    x,
    y,
    angle,
    e: e ?? (model === 'beam' ? 2400 : model === 'tv' ? 800 : model === 'art' ? 1400 : 0),
    model,
    locked: false,
    price: null,
    url: '',
  }
}
