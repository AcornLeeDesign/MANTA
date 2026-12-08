import { useSyncExternalStore } from 'react'
import { MANTA_MODEL_BYTES } from '../utils/model'

let snapshot = { progress: 0, error: false }
const listeners = new Set()
const trackedLoaders = new WeakSet()

function update(next) {
  if (next.progress === snapshot.progress && next.error === snapshot.error) return
  snapshot = next
  listeners.forEach(listener => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => snapshot

export function useModelLoading() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// Drei's useProgress counts completed files. Track the GLB's byte progress instead
// so a single large model can show meaningful progress while it downloads.
export function trackModelLoad(loader) {
  if (trackedLoaders.has(loader)) return
  trackedLoaders.add(loader)
  const load = loader.load

  loader.load = function (url, onLoad, onProgress, onError) {
    update({ progress: 0, error: false })
    return load.call(this, url, model => {
      update({ progress: 100, error: false })
      onLoad?.(model)
    }, event => {
      // Use the asset's decoded size: Content-Length may describe the smaller
      // gzip payload. Reserve 100% for successful parsing.
      const total = MANTA_MODEL_BYTES || (event.lengthComputable ? event.total : 0)
      const progress = total > 0
        ? Math.min(99, Math.floor(event.loaded / total * 100))
        : null
      update({ progress, error: false })
      onProgress?.(event)
    }, error => {
      update({ progress: snapshot.progress, error: true })
      onError?.(error)
    })
  }
}
