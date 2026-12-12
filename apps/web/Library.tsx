import { tr, arabic } from '@dar/i18n'
import { useState } from 'react'
import {
  Armchair,
  PackagePlus,
  PencilRuler,
  Bath,
  BrickWall,
  ChevronDown,
  DoorOpen,
  Flower2,
  Frame,
  Heart,
  History,
  LampDesk,
  MousePointer2,
  PanelTop,
  Refrigerator,
  Search,
  SlidersHorizontal,
  Sofa,
  SquareDashed,
} from 'lucide-react'
import { Imported } from './Imported'
import { catalog, thumbnail } from '@dar/furniture'
import { rad } from '@dar/domain'
import { bounds } from '@dar/geometry'
import { stroke, changeMode, createRoom, place, set, useStudio, type Tool } from '@dar/editor-core'
import { Tracing } from './Tracing'
import { Field, Menu, Action } from './Controls'
const categories = [
  ['Furniture', Sofa],
  ['Architecture', BrickWall],
  ['Kitchen', Refrigerator],
  ['Bathroom', Bath],
  ['Lighting', LampDesk],
  ['Decoration', Frame],
  ['Plants', Flower2],
  ['Imported', PackagePlus],
  ['Favorites', Heart],
  ['Recent', History],
] as const
const tools = [
  ['Select', MousePointer2],
  ['Room', SquareDashed],
  ['Wall', PencilRuler],
  ['Door', DoorOpen],
  ['Window', PanelTop],
] as const
function Architecture() {
  const { p, tool, anchor } = useStudio()
  const [length, setLength] = useState(3000),
    [angle, setAngle] = useState(0)
  const [w, width] = useState(4000),
    [d, depth] = useState(5000)
  const box = bounds(p.vertices)
  function choose(t: Tool) {
    changeMode('Plan')
    set({ tool: t })
  }
  return (
    <>
      <div className="tools">
        {tools.map(([name, Icon]) => (
          <button key={name} aria-pressed={name === tool} onClick={() => choose(name)}>
            <Icon />
            {tr(name)}
          </button>
        ))}
      </div>
      {tool === 'Wall' && (
        <section>
          <h3>{tr('Wall centerline')}</h3>
          <p>
            {tr(
              anchor
                ? 'Pick the next point or enter a length and clockwise angle.'
                : 'Click a starting point. Snap to an endpoint to close a room.',
            )}
          </p>
          {anchor && (
            <>
              <Field label={tr('Wall length')} value={length} change={setLength} />
              <Field label={tr('Wall angle')} raw="°" value={angle} change={setAngle} />
              <button
                className="wide primary"
                onClick={() =>
                  stroke({
                    x: Math.round(anchor.x + length * Math.cos(rad(angle))),
                    y: Math.round(anchor.y + length * Math.sin(rad(angle))),
                  })
                }
              >
                {tr('Draw segment')}{' '}
              </button>
              <button className="wide" onClick={() => choose('Select')}>
                {tr('Finish drawing')}{' '}
              </button>
            </>
          )}
          <p>{tr('Shift for right angles. Alt for free placement.')}</p>
        </section>
      )}
      <section>
        <h3>{tr('Room interior')}</h3>
        <div className="row">
          <Field label={tr('Room width')} short="Width" value={w} change={width} />
          <Field label={tr('Room depth')} short="Depth" value={d} change={depth} />
        </div>
        <button
          className="primary wide"
          onClick={() => {
            changeMode('Plan')
            createRoom(p.rooms.length ? box.x + box.w : 0, box.y, w, d)
          }}
        >
          {tr('Add room')}{' '}
        </button>
      </section>
      <div className="row">
        <button className="wide" onClick={() => place('column')}>
          {tr('Column')}{' '}
        </button>
        <button className="wide" onClick={() => place('beam')}>
          {tr('Beam')}{' '}
        </button>
      </div>
      <Tracing />
      <section>
        <h3>{tr('Plan controls')}</h3>
        <p>{tr('Drag between opposite interior corners. Hold Alt to bypass the 5 cm grid.')}</p>
        <p>{tr('Scroll to zoom. Drag empty space or use the middle mouse button to pan.')}</p>
        <p>{tr('Select a wall to add a centered opening or adjust its finish.')}</p>
      </section>
    </>
  )
}
function list(key: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]')
  } catch {
    return []
  }
}
export function Library() {
  const { category, panel, mode } = useStudio()
  const [search, query] = useState(''),
    [favorites, fav] = useState(() => list('favorites')),
    [all, showAll] = useState(false)
  const [recent, update] = useState(() => list('recent'))
  function used(id: string) {
    const next = [id, ...recent.filter((v) => v !== id)].slice(0, 16)
    update(next)
    localStorage.setItem('recent', JSON.stringify(next))
  }
  const matches = catalog.filter(
    (d) =>
      (all ||
        search ||
        d.category === category ||
        (category === 'Favorites' && favorites.includes(d.id)) ||
        (category === 'Recent' && recent.includes(d.id))) &&
      (tr(d.name) + d.name).toLowerCase().includes(search.toLowerCase()),
  )
  if (category === 'Recent') matches.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
  return (
    <>
      <nav>
        {categories.map(([name, Icon]) => (
          <button
            key={name}
            title={tr(name)}
            aria-label={tr(name)}
            aria-pressed={panel && name === category}
            onClick={() => {
              set({
                ...(innerWidth < 931 ? { inspector: false } : {}),
                category: name,
                panel:
                  name === category && !(name === 'Architecture' && mode !== 'Plan') ? !panel : true,
                tool: 'Select',
              })
              if (name === 'Architecture') changeMode('Plan')
              query('')
              showAll(false)
            }}
          >
            <Icon />
          </button>
        ))}
      </nav>
      {panel && (
        <aside className="library">
          <h2>{tr(all ? 'All assets' : category)}</h2>
          {category === 'Architecture' ? (
            <Architecture />
          ) : (
            <>
              <div className="search">
                <div>
                  <Search />
                  <input
                    aria-label={tr('Search furniture')}
                    type="search"
                    placeholder={tr('Search furniture…')}
                    value={search}
                    onChange={(e) => query(e.target.value)}
                  />
                </div>
                <Menu label={tr('Filter catalog')} trigger={<SlidersHorizontal />}>
                  <Action run={() => showAll(true)}>
                    <Armchair /> {tr('All assets')}{' '}
                  </Action>
                  <Action run={() => showAll(false)}>
                    <ChevronDown /> {tr(category)} {tr('only')}{' '}
                  </Action>
                </Menu>
              </div>
              {category === 'Imported' && <Imported />}
              <div className="catalog">
                {matches.map((item) => (
                  <div className="tile" key={item.id}>
                    <button
                      title={tr(item.name)}
                      aria-label={tr(item.name)}
                      draggable
                      onDragEnd={() => set({ dragModel: undefined })}
                      onDragStart={(e) => {
                        set({ dragModel: item.id })
                        e.dataTransfer.setData('dar', item.id)
                        used(item.id)
                      }}
                      onClick={() => {
                        place(item.id)
                        used(item.id)
                      }}
                    >
                      <img draggable={false} src={thumbnail(item.id)} alt="" />
                    </button>
                    <button
                      className={'heart ' + (favorites.includes(item.id) ? 'liked' : '')}
                      aria-label={(arabic ? 'إضافة للمفضلة ' : 'Favorite ') + tr(item.name)}
                      onClick={() => {
                        const next = favorites.includes(item.id)
                          ? favorites.filter((v) => v !== item.id)
                          : [...favorites, item.id]
                        fav(next)
                        localStorage.setItem('favorites', JSON.stringify(next))
                      }}
                    >
                      <Heart />
                    </button>
                  </div>
                ))}
              </div>
              {!matches.length && category !== 'Imported' && (
                <p>
                  {tr(
                    category === 'Favorites'
                      ? 'Use the heart on a model to save it here.'
                      : category === 'Recent'
                        ? 'Placed models will appear here.'
                        : 'No matching models.',
                  )}
                </p>
              )}
            </>
          )}
        </aside>
      )}
    </>
  )
}
