import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useMousePosition } from '../hooks/useMousePosition'
import { useFlyAnimation } from '../hooks/useFlyAnimation'
import { useDriftAnimation } from '../hooks/useDriftAnimation'
import { useBarrelRoll } from '../hooks/useBarrelRoll'
import * as THREE from 'three'
import { useEyesMaterial, useMetalMaterial } from '../materials/mantaMaterials'
import MantaBody from './MantaBody'
import { trackModelLoad } from '../hooks/useModelLoading'
import { MANTA_MODEL_URL } from '../utils/model'

function RigHelper({ scene }) {
  const helper = useMemo(() => {
    const rig = new THREE.SkeletonHelper(scene)
    // This helper shares the model's parent, so inherit the roll only once.
    rig.matrix = scene.matrix
    return rig
  }, [scene])

  useEffect(() => () => helper.dispose(), [helper])
  return <primitive object={helper} />
}

function Manta({ showBody = true, showRig = false, rollRequest = 0 }) {
  const manta = useGLTF(MANTA_MODEL_URL, undefined, undefined, trackModelLoad)
  const entranceRef = useRef()
  const mantaRef = useRef()
  const rollRef = useRef()
  const mousePos = useMousePosition()
  const rollMotion = useBarrelRoll(rollRef, rollRequest)

  // FLYYYY
  useFlyAnimation(manta, rollMotion)
  useDriftAnimation(entranceRef)

  // Material application
  useEyesMaterial(manta.scene, 'EYES', showBody)
  useMetalMaterial(manta.scene)

  // useFrame runs on every frame > Update the rotation to follow the mouse
  useFrame(() => {
    if (!mantaRef.current) return

    // Convert mouse position (-1 to 1) to a 3D direction
    // Z stays at 0 so it doesn't tilt up/down
    const targetX = mousePos.x * 0.5  // multiplier for subtle movement
    const targetY = mousePos.y * 0.5

    // Add the base rotation offset to the target
    // This way the mouse following happens relative to the base rotation
    const targetYWithOffset = targetX

    // Smoothly interpolate (lerp) the current rotation toward the target
    // This creates a smooth following effect instead of instant snapping
    mantaRef.current.rotation.y += (targetYWithOffset - mantaRef.current.rotation.y) * 0.05
    mantaRef.current.rotation.x += (-targetY - mantaRef.current.rotation.x) * 0.05
  })

  return (
    <group ref={entranceRef} position={[0, 0, -20]}>
      {/* Move the rotation pivot with the manta throughout its entrance. */}
      <group ref={mantaRef}>
        <group ref={rollRef}>
          <primitive object={manta.scene} rotation={[0, Math.PI, 0]}>
            <MantaBody body={manta.nodes.MANTA_BODY} visible={showBody} />
          </primitive>
          {showRig && <RigHelper scene={manta.scene} />}
        </group>
      </group>
    </group>
  )
}

export default Manta


