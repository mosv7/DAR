import { tr } from '@dar/i18n'
import { useRef } from 'react'
import { Calculator, X } from 'lucide-react'
import { edit, useStudio } from '@dar/editor-core'
import { estimate, csv, defaults } from '@dar/estimation'
import type { Budget } from '@dar/domain'
import { Field } from './Controls'
import { download } from './download'
const money = (n: number | null) =>
  n === null ? 'Unknown' : n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' EGP'
export function Estimate() {
  const { p } = useStudio()
  const dialog = useRef<HTMLDialogElement>(null)
  const costs = p.costs ?? defaults
  const { entries, furniture, known, unknown, remaining } = estimate(p)
  function change(data: Partial<Budget>) {
    edit((p) => {
      p.costs = { ...costs, ...data }
    })
  }
  function exportSheet() {
    download(
      csv([
        ['Item', 'Quantity', 'Unit', 'Packages', 'Price per package EGP', 'Total EGP'],
        ...entries.map((m) => [m.name, m.quantity.toFixed(3), m.unit, m.packs, m.rate.price, m.cost]),
        ...p.items.map((i) => [
          i.name,
          i.quantity ?? 1,
          'each',
          '',
          i.price,
          i.price === null ? null : i.price * (i.quantity ?? 1),
        ]),
        ['Labor', '', '', '', '', costs.labor],
        ['Additional costs', '', '', '', '', costs.additional],
        ['Known costs', '', '', '', '', known],
        ['Unpriced lines', unknown],
        ['Remaining after known costs', '', '', '', '', remaining],
      ]),
      p.name + ' estimate.csv',
    )
  }
  return (
    <>
      <button
        title={tr('Estimate')}
        aria-label={tr('Estimate')}
        onClick={() => dialog.current?.showModal()}
      >
        <Calculator />
      </button>
      <dialog ref={dialog} className="estimate" aria-label={tr('Project estimate')}>
        <div className="spread">
          <h2>
            {p.name} {tr('· Estimate')}
          </h2>
          <button aria-label={tr('Close estimate')} onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          {tr(
            'Quantities use interior wall faces. Paint excludes openings. Set coverage per package in the listed unit and enter your own prices.',
          )}{' '}
        </p>
        <div className="row">
          {(['budget', 'labor', 'additional', 'waste'] as const).map((k, n) => (
            <Field
              key={k}
              label={['Budget', 'Labor', 'Additional costs', 'Waste'][n]}
              value={costs[k]}
              raw={k === 'waste' ? '%' : 'EGP'}
              change={(v) => change({ [k]: v })}
              clear={k === 'waste' ? undefined : () => change({ [k]: null })}
            />
          ))}
        </div>
        {entries.map((m) => {
          const update = (price: number | null, coverage: number) =>
            change({ rates: { ...costs.rates, [m.name]: { price, coverage } } })
          return (
            <section key={m.name} className="rate">
              <div>
                <h3>{tr(m.name)}</h3>
                {m.quantity.toFixed(2)} {m.unit}
                {m.tiles ? ' · ' + m.tiles + ' tiles at 60 cm' : ''}
              </div>
              <Field
                label={m.name + ' coverage'}
                short="Coverage"
                raw={m.unit}
                value={m.rate.coverage}
                change={(v) => update(m.rate.price, v)}
              />
              <Field
                label={m.name + ' price'}
                short="Pack price"
                raw="EGP"
                value={m.rate.price}
                change={(v) => update(v, m.rate.coverage)}
                clear={() => update(null, m.rate.coverage)}
              />
              <div>
                {m.packs} {tr('packs')} <br />
                {money(m.cost)}
              </div>
            </section>
          )
        })}
        <section>
          <div className="spread">
            {tr('Catalog items')}
            <span>{money(furniture)}</span>
          </div>
          <div className="spread">
            <h3>{tr('Known costs')}</h3>
            <strong>{money(known)}</strong>
          </div>
          {remaining !== null && (
            <div className="spread">
              {tr('Remaining after known costs')}
              <span>{money(remaining)}</span>
            </div>
          )}
          {unknown > 0 && (
            <p className="warning">
              {unknown} {tr('unpriced lines excluded. This estimate is incomplete.')}
            </p>
          )}
        </section>
        <div className="row">
          <button className="primary" onClick={exportSheet}>
            {tr('Export estimate CSV')}{' '}
          </button>
          <button onClick={() => window.print()}>{tr('Print / Save PDF')}</button>
        </div>
      </dialog>
    </>
  )
}
