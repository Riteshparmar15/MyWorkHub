import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Opens a create flow whenever `?create=1` appears in the URL,
 * including when the user is already on the page (no remount).
 * Clears the query param after handling so refresh/back stay clean.
 */
export function useCreateQueryFlag(onCreate: () => void) {
  const [searchParams, setSearchParams] = useSearchParams()
  const handledKey = useRef<string | null>(null)
  const onCreateRef = useRef(onCreate)
  onCreateRef.current = onCreate

  useEffect(() => {
    if (searchParams.get('create') !== '1') {
      handledKey.current = null
      return
    }

    const key = searchParams.toString()
    if (handledKey.current === key) return
    handledKey.current = key

    onCreateRef.current()

    const next = new URLSearchParams(searchParams)
    next.delete('create')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])
}
