import { Euler, Quaternion, Vector3 } from 'three'
import { getRollPose, ROLL_DURATION } from './barrelRoll.js'

const FLAP_SPEED = 2
const IDLE_AMPLITUDE = 0.3
const GLIDE_AMPLITUDE = 0.09
const MAX_STEP = 1 / 120
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

// Solve a damped spring exactly for a target moving at a constant velocity.
// Retaining both position and velocity prevents snapping when the target changes.
function spring(state, target, targetVelocity, frequency, damping, dt) {
  const offset = state.position - target
  const velocity = state.velocity - targetVelocity
  const decay = Math.exp(-damping * frequency * dt)
  let nextOffset, nextVelocity
  if (damping === 1) {
    const c = velocity + frequency * offset
    nextOffset = (offset + c * dt) * decay
    nextVelocity = (velocity - frequency * c * dt) * decay
  } else {
    const wd = frequency * Math.sqrt(1 - damping ** 2)
    const sin = Math.sin(wd * dt)
    const cos = Math.cos(wd * dt)
    nextOffset = decay * (offset * cos + (velocity + damping * frequency * offset) / wd * sin)
    nextVelocity = decay * (velocity * cos - (damping * frequency * velocity + frequency ** 2 * offset) / wd * sin)
  }
  state.position = target + targetVelocity * dt + nextOffset
  state.velocity = targetVelocity + nextVelocity
}

function bindRotation(bone, skeleton) {
  const index = skeleton?.bones.indexOf(bone) ?? -1
  const parentIndex = skeleton?.bones.indexOf(bone.parent) ?? -1
  if (index < 0 || parentIndex < 0) return bone.rotation.clone()
  // Recover the authored rest pose even if the cached GLTF has already animated.
  const local = skeleton.boneInverses[parentIndex].clone()
    .multiply(skeleton.boneInverses[index].clone().invert())
  const rotation = new Quaternion()
  local.decompose(new Vector3(), rotation, new Vector3())
  return new Euler().setFromQuaternion(rotation, bone.rotation.order)
}

export function createWingMotion(nodes) {
  const skeleton = nodes.MANTA_BODY?.skeleton
  const wings = ['L', 'R'].map((side, sideIndex) =>
    Array.from({ length: 7 }, (_, index) => {
      const bone = nodes[`wing${index + 2}${side}`]
      if (!bone) return null
      return {
        bone, index, sign: sideIndex === 0 ? 1 : -1,
        rest: bindRotation(bone, skeleton),
        bend: { position: bone.rotation.x, velocity: 0 },
        twist: { position: bone.rotation.y, velocity: 0 },
      }
    }).filter(Boolean),
  )
  return {
    wings, phase: 0, sequence: 0, needsCalibration: false,
    amplitude: { position: IDLE_AMPLITUDE, velocity: 0 },
    settled: true,
  }
}

export function recalibrateIdle(motion) {
  let angle = 0, velocity = 0, totalWeight = 0
  for (const wing of motion.wings) for (const joint of wing) {
    const weight = 1 / (1 + joint.index * 0.15)
    angle += (joint.bend.position - joint.rest.x) * weight
    velocity += joint.bend.velocity * weight
    totalWeight += weight
  }
  if (!totalWeight) return
  angle /= totalWeight
  velocity /= totalWeight
  // Fit both pose and travel direction. Opposing roll bends cancel between sides.
  const amplitude = Math.hypot(angle, velocity / FLAP_SPEED)
  if (amplitude < 0.025) return
  const measuredPhase = Math.atan2(-angle, -velocity / FLAP_SPEED)
  const phaseDelta = Math.atan2(Math.sin(measuredPhase - motion.phase), Math.cos(measuredPhase - motion.phase))
  motion.phase += phaseDelta
  motion.amplitude.position = clamp(amplitude, 0.06, IDLE_AMPLITUDE)
  motion.amplitude.velocity = 0
  // Never reset joint positions or velocities: their residual motion carries on.
}

export function stepWingMotion(motion, delta, roll) {
  const sequence = roll.sequence ?? 0
  if (sequence !== motion.sequence) {
    motion.sequence = sequence
    motion.needsCalibration = true
  }
  // Read the actual bone pose, rather than assuming an earlier target was reached.
  for (const wing of motion.wings) for (const joint of wing) {
    joint.bend.position = joint.bone.rotation.x
    joint.twist.position = joint.bone.rotation.y
  }
  // Bound catch-up after a hidden tab; normal frame rates use identical small steps.
  const duration = Math.min(delta, 0.1)
  const steps = Math.max(1, Math.ceil(duration / MAX_STEP))
  const dt = duration / steps
  for (let step = 0; step < steps; step++) {
    const time = roll.elapsed - duration + (step + 0.5) * dt
    if (motion.needsCalibration && time >= ROLL_DURATION) {
      recalibrateIdle(motion)
      motion.needsCalibration = false
    }
    const turning = roll.active && time < ROLL_DURATION
    const body = roll.active ? getRollPose(time) : { angularVelocity: 0, angularAcceleration: 0 }
    spring(motion.amplitude, turning ? GLIDE_AMPLITUDE : IDLE_AMPLITUDE, 0, 5, 1, dt)
    const amplitude = motion.amplitude.position
    const phase = motion.phase
    const idleBend = -amplitude * Math.sin(phase)
    const idleVelocity = -amplitude * FLAP_SPEED * Math.cos(phase) - motion.amplitude.velocity * Math.sin(phase)

    for (const wing of motion.wings) {
      let parentResidualVelocity = 0
      for (const joint of wing) {
        const n = joint.index / 6
        // Resist the body's turn and the motion inherited from the upstream joints.
        // Softer outer joints respond later, so the drag travels toward each tip.
        const worldRate = body.angularVelocity + parentResidualVelocity
        const drag = clamp(-joint.sign * (
          (0.03 + 0.025 * n) * worldRate + (0.006 + 0.004 * n) * body.angularAcceleration
        ), -0.3, 0.3)
        spring(joint.bend, joint.rest.x + idleBend + drag, idleVelocity, 12 - 5 * n, 0.9, dt)
        const twist = joint.index >= 3 ? joint.sign * 0.3 * Math.sin(phase / 1.5) : 0
        const twistVelocity = joint.index >= 3 ? joint.sign * 0.3 * FLAP_SPEED / 1.5 * Math.cos(phase / 1.5) : 0
        spring(joint.twist, joint.rest.y + twist, twistVelocity, 12 - 5 * n, 1, dt)
        parentResidualVelocity += joint.sign * (joint.bend.velocity - idleVelocity)
      }
    }
    motion.phase += FLAP_SPEED * dt
  }

  const target = -motion.amplitude.position * Math.sin(motion.phase)
  const targetVelocity = -motion.amplitude.position * FLAP_SPEED * Math.cos(motion.phase)
    - motion.amplitude.velocity * Math.sin(motion.phase)
  motion.settled = !motion.needsCalibration && roll.elapsed >= ROLL_DURATION
  for (const wing of motion.wings) for (const joint of wing) {
    joint.bone.rotation.x = joint.bend.position
    joint.bone.rotation.y = joint.twist.position
    if (Math.abs(joint.bend.position - joint.rest.x - target) > 0.035 ||
        Math.abs(joint.bend.velocity - targetVelocity) > 0.15) motion.settled = false
  }
}
