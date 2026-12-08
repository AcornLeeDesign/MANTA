import { useEffect } from 'react'
import * as THREE from 'three'

const METAL_MESH_NAMES = ['RIBCAGE', 'TAILBONE', 'FISHBONE', 'LIL_TAIL', 'Spine_Spike_1.006']

// Apply orange glowing material to eyes
export function useEyesMaterial(scene, meshName = 'EYES', visible = true) {
  useEffect(() => {
    if (!scene || !meshName) return

    scene.traverse((child) => {
      if (child.isMesh && child.name === meshName) {
        child.visible = visible
        child.material = new THREE.MeshStandardMaterial({
          color: 0xff6600,
          emissive: 0xff6600,
          emissiveIntensity: 5,
          metalness: 0,
          roughness: 0.3,
        })
      }
    })
  }, [scene, meshName, visible])
}

// Metal Material
export function useMetalMaterial(scene, meshNames = METAL_MESH_NAMES) {
  useEffect(() => {
    if (!scene) return
    // GLTFLoader sanitizes names, e.g. Spine_Spike_1.006 becomes Spine_Spike_1006.
    const targets = new Set(
      (Array.isArray(meshNames) ? meshNames : [meshNames]).map(THREE.PropertyBinding.sanitizeNodeName),
    )
    const meshes = []

    scene.traverse((child) => {
      if (child.isMesh && targets.has(child.name)) {
        meshes.push({ mesh: child, original: child.material })
      }
    })
    if (!meshes.length) return

    const material = new THREE.MeshStandardMaterial({
      color: 0xefefef,
      metalness: 1,
      roughness: 0.2,
    })
    meshes.forEach(({ mesh }) => { mesh.material = material })

    return () => {
      meshes.forEach(({ mesh, original }) => {
        if (mesh.material === material) mesh.material = original
      })
      material.dispose()
    }
  }, [scene, meshNames])
}
