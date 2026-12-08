import { useEffect } from 'react'

// Mount alongside the model in its Suspense boundary. Keep the loading overlay
// through the first render rather than removing it as soon as download ends.
export default function ModelReady({ onReady }) {
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onReady)
    })
    return () => cancelAnimationFrame(frame)
  }, [onReady])

  return null
}
