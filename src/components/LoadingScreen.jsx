import { useModelLoading } from '../hooks/useModelLoading'

export default function LoadingScreen({ ready }) {
  const { progress, error } = useModelLoading()
  if (ready && !error) return null

  return (
    <div className="model-loading" data-no-roll>
      {error ? (
        <p role="alert">Unable to load the manta. Please refresh to try again.</p>
      ) : (
        <div
          className="model-loading-status"
          role="progressbar"
          aria-label="Loading manta"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress ?? undefined}
          aria-valuetext={progress === null ? 'Loading' : `${progress}% loaded`}
        >
          <span>Loading</span>
          {progress !== null && <span className="model-loading-percentage">{progress}%</span>}
        </div>
      )}
    </div>
  )
}
