import { MeshTransmissionMaterial } from '@react-three/drei'

// Register the existing skinned mesh with R3F without moving it out of its armature.
// Drei needs the actual mesh as its React parent to capture the refraction buffer.
const preserveHierarchy = () => undefined

export default function MantaBody({ body, visible }) {
  // Leave resolution unset so refraction uses the full canvas size, including DPR.
  return (
    <primitive object={body} attach={preserveHierarchy} visible={visible}>
      {visible && (
        <MeshTransmissionMaterial
          transmission={1}
          thickness={0.5}
          ior={1.5}
          roughness={0}
          metalness={0}
          chromaticAberration={0.03}
          anisotropicBlur={0}
          samples={6}
          backside={false}
        />
      )}
    </primitive>
  )
}
