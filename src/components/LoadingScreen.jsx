import { useState } from 'react'
import { useModelLoading } from '../hooks/useModelLoading'

export default function LoadingScreen({ ready }) {
  const { progress, error } = useModelLoading()
  const [dismissed, setDismissed] = useState(false)
  const complete = ready && !error
  const displayedProgress = complete ? 100 : progress
  if (dismissed && !error) return null

  return (
    <div
      className={`model-loading${complete ? ' model-loading-exit' : ''}`}
      data-no-roll
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && complete) setDismissed(true)
      }}
    >
      {error ? (
        <p role="alert">Unable to load the manta. Please refresh to try again.</p>
      ) : (
        <div
          className="model-loading-status"
          role="progressbar"
          aria-label="Loading manta"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayedProgress ?? undefined}
          aria-valuetext={displayedProgress === null ? 'Loading' : `${displayedProgress}% loaded`}
        >
          <span>Loading</span>
          {displayedProgress !== null && <span className="model-loading-percentage">{displayedProgress}%</span>}
        </div>
      )}
    </div>
  )
}
