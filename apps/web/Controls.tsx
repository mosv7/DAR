import { tr, numberText } from '@dar/i18n'
import * as Popover from '@radix-ui/react-popover'
import { motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { mm, inUnit, type Unit } from '@dar/domain'
import { useStudio, report } from '@dar/editor-core'
export function Menu({
  label,
  trigger,
  children,
}: {
  label: string
  trigger: ReactNode
  children: ReactNode
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button title={tr(label)} aria-label={tr(label)}>
          {trigger}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content collisionPadding={12} sideOffset={9} className="popover">
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
          >
            {children}
          </motion.div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
export function Action({ children, run }: { children: ReactNode; run: () => void }) {
  return (
    <Popover.Close asChild>
      <button className="action" onClick={run}>
        {children}
      </button>
    </Popover.Close>
  )
}
type FieldProps = {
  label: string
  short?: string
  value: number | null
  change: (v: number) => void
  raw?: string
  clear?: () => void
  disabled?: boolean
  unit?: Unit
}
export function Field({ label, short, value, change, raw, clear, disabled, unit }: FieldProps) {
  const pref = useStudio((s) => s.unit),
    u = unit ?? pref
  const current = value == null ? '' : String(raw !== undefined ? value : inUnit(value, u))
  const [text, write] = useState(current)
  useEffect(() => write(current), [current])
  return (
    <label>
      {tr(short ?? label)}
      <span className="num">
        <input
          aria-label={tr(label)}
          disabled={disabled}
          inputMode="decimal"
          placeholder="—"
          value={text}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              write(current)
              e.currentTarget.value = current
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const t = e.currentTarget.value.trim()
            write(current)
            if (t === current) return
            if (!t && clear) {
              clear()
              return
            }
            const n = Number(numberText(t))
            if (!t || !Number.isFinite(n)) {
              report('Enter a number')
              return
            }
            change(raw === undefined ? mm(n, u) : n)
          }}
        />
        <small>{tr(raw ?? u)}</small>
      </span>
    </label>
  )
}
export function TextField({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (s: string) => void
}) {
  return (
    <label>
      {tr(label)}
      <input
        key={value}
        aria-label={tr(label)}
        defaultValue={value}
        onBlur={(e) => {
          const t = e.target.value.trim()
          e.target.value = value
          if (t !== value) change(t)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
