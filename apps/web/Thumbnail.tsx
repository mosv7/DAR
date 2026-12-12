import { useEffect, useState } from 'react'
import { library, restore } from '@dar/persistence'
import { preview } from '@dar/persistence/preview'
export function Thumbnail({ id }: { id: string }) {
  const [url, show] = useState('')
  useEffect(() => {
    let active = true
    void library
      .inspect(id)
      .then((raw) => {
        if (active && raw) show('data:image/svg+xml,' + encodeURIComponent(preview(restore(raw))))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [id])
  return url ? <img width="45" height="35" src={url} alt="" /> : null
}
