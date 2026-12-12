import { useState, type ReactNode } from 'react'
import { tr } from '@dar/i18n'
import { decode } from '@dar/persistence/files'
import { palette } from '@dar/materials/palette'
import { report } from '@dar/editor-core'
export function Palette({
  apply,
  preview,
}: {
  apply: (v: string) => void
  preview: (v: string) => ReactNode
}) {
  const [colors, setColors] = useState<string[]>([]),
    [choice, choose] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <details>
      <summary>{tr('Palette from photo')}</summary>
      <p>
        {tr('Select a PNG or JPEG. The photo stays on this device and is discarded after sampling.')}
      </p>
      <label>
        {tr('Reference photo')}
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setBusy(true)
            setColors([])
            choose('')
            try {
              if (file.size > 8000000) throw Error('Image exceeds 8 MB')
              const img = await decode(new Uint8Array(await file.arrayBuffer()))
              try {
                const canvas = document.createElement('canvas'),
                  scale = Math.min(1, 128 / Math.max(img.width, img.height))
                canvas.width = Math.max(1, Math.round(img.width * scale))
                canvas.height = Math.max(1, Math.round(img.height * scale))
                const ctx = canvas.getContext('2d')!
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
                const result = palette(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
                setColors(result)
                choose(result[0])
              } finally {
                img.close()
              }
            } catch (err) {
              report(err)
            } finally {
              setBusy(false)
            }
          }}
        />
      </label>
      {choice && (
        <>
          <div className="swatches sampled">
            {colors.map((c) => (
              <button
                key={c}
                title={c}
                aria-label={c}
                aria-pressed={choice === c}
                style={{ backgroundColor: c }}
                onClick={() => choose(c)}
              />
            ))}
          </div>
          {preview(choice)}
          <button className="wide" onClick={() => apply(choice)}>
            {tr('Apply color')} <bdi>{choice}</bdi>
          </button>
        </>
      )}
    </details>
  )
}
