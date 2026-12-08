import { ShaderChunk } from 'three'

// The settled camera is 8 units from the manta. Keep the existing exponential
// fog inside that range, but prevent distant surfaces from getting any whiter.
// Apply to the shared chunk so the glass body and its refracted skeleton agree.
export function capFogAtCloseRange() {
  ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace(
    'fogDensity * fogDensity * vFogDepth * vFogDepth',
    'fogDensity * fogDensity * min( vFogDepth * vFogDepth, 64.0 )',
  )
}
