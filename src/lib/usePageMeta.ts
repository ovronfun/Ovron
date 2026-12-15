import { useEffect } from 'react'

export function usePageMeta(title: string, description: string): void {
  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    document.title = title
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (meta) {
      meta.content = description
    }
  }, [description, title])
}
