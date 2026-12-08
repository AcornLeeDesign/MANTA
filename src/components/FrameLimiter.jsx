import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'

function resumeClock(clock) {
  const elapsed = clock.elapsedTime
  clock.start()
  clock.elapsedTime = elapsed
}

export default function FrameLimiter({ fps = 60, paused = false }) {
  const invalidate = useThree(state => state.invalidate)
  const clock = useThree(state => state.clock)

  useLayoutEffect(() => {
    if (paused) {
      clock.stop()
      return
    }

    // Keep the scene clock stopped during idle, including any incidental renders.
    // Resume elapsed animation time without counting the paused wall time.
    resumeClock(clock)
    let raf
    const frameInterval = 1000 / fps
    let last = performance.now()
    const loop = now => {
      const delta = now - last
      if (delta >= frameInterval) {
        last = now - (delta % frameInterval)
        invalidate()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      clock.stop()
    }
  }, [fps, paused, invalidate, clock])

  return null
}
