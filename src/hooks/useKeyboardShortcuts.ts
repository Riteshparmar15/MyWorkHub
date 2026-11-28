import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { prefetchRoute } from '@/lib/lazy-pages'

type ShortcutHandlers = {
  onOpenSearch?: () => void
  onQuickCreateTask?: () => void
  onOpenShortcuts?: () => void
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('[role="textbox"], [contenteditable="true"]'))
  )
}

export function useKeyboardShortcuts({
  onOpenSearch,
  onQuickCreateTask,
  onOpenShortcuts,
}: ShortcutHandlers) {
  const navigate = useNavigate()

  useEffect(() => {
    let chordTimer: number | undefined
    let waitingForChord = false

    const clearChord = () => {
      waitingForChord = false
      if (chordTimer !== undefined) window.clearTimeout(chordTimer)
      chordTimer = undefined
    }

    const go = (path: string) => {
      prefetchRoute(path)
      navigate(path)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        clearChord()
        return
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        onQuickCreateTask?.()
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === '?' || (event.shiftKey && event.key === '/')) {
        event.preventDefault()
        onOpenShortcuts?.()
        return
      }

      if (waitingForChord) {
        const key = event.key.toLowerCase()
        const map: Record<string, string> = {
          d: '/',
          t: '/tasks',
          p: '/projects',
          c: '/calendar',
          n: '/notes',
          i: '/inbox',
          m: '/my-day',
          s: '/settings',
          a: '/analytics',
          b: '/business',
          l: '/learning',
          g: '/goals',
          j: '/journal',
        }
        if (map[key]) {
          event.preventDefault()
          go(map[key])
        }
        clearChord()
        return
      }

      if (event.key.toLowerCase() === 'g') {
        waitingForChord = true
        chordTimer = window.setTimeout(clearChord, 800)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      clearChord()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [navigate, onOpenSearch, onQuickCreateTask, onOpenShortcuts])
}
