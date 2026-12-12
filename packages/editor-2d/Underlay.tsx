import { useEffect, useState } from 'react'
import { Image } from 'react-konva'
import { decode } from '@dar/persistence/files'
import { library } from '@dar/persistence'
import type { Reference } from '@dar/domain'
import { report } from '@dar/editor-core'
export function Underlay({ r }: { r: Reference }) {
  const [bitmap, setBitmap] = useState<ImageBitmap>()
  useEffect(() => {
    let live = true,
      current: ImageBitmap | undefined
    library.images
      .get(r.id)
      .then(async (bytes) => {
        if (!bytes) throw Error('Reference image is missing')
        current = await decode(bytes)
        if (live) setBitmap(current)
        else current.close()
      })
      .catch(report)
    return () => {
      live = false
      current?.close()
    }
  }, [r.id])
  return bitmap ? (
    <Image
      image={bitmap}
      x={r.x}
      y={r.y}
      rotation={r.angle}
      width={r.w}
      height={r.h}
      opacity={r.opacity}
      listening={false}
    />
  ) : null
}
