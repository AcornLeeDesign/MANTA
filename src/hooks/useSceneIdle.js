import { useEffect, useState } from 'react'

// Keep the loaded scene in memory; inactivity only pauses its render loop.
export function useSceneIdle(enabled, timeout = 30_000) {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    if (!enabled) return

    let timer
    const wake = () => {
      if (document.hidden) return
      clearTimeout(timer)
      setIdle(false)
      timer = setTimeout(() => setIdle(true), timeout)
    }
    const visibilityChanged = () => {
      clearTimeout(timer)
      if (document.hidden) setIdle(true)
      else wake()
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart', 'resize']
    const options = { passive: true, capture: true }
    events.forEach(event => window.addEventListener(event, wake, options))
    document.addEventListener('visibilitychange', visibilityChanged)
    visibilityChanged()

    return () => {
      clearTimeout(timer)
      events.forEach(event => window.removeEventListener(event, wake, options))
      document.removeEventListener('visibilitychange', visibilityChanged)
    }
  }, [enabled, timeout])

  return enabled && idle
}
