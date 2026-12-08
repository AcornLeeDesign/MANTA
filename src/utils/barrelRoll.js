export const ROLL_DURATION = 2.6
// Safety limit only: normally the measured wing motion ends recovery earlier.
export const ROLL_TOTAL_DURATION = ROLL_DURATION + 3

const clamp = value => Math.max(0, Math.min(1, value))
const smootherstep = value => {
  const t = clamp(value)
  return clamp(t ** 3 * (10 - 15 * t + 6 * t ** 2))
}

export function getRollPose(elapsed) {
  const progress = clamp(elapsed / ROLL_DURATION)
  // Start and finish with zero angular velocity and acceleration.
  const eased = smootherstep(progress)
  const angle = eased * Math.PI * 2
  const envelope = progress > 0 && progress < 1 ? Math.sin(Math.PI * progress) ** 2 : 0
  const radius = 0.4 * envelope

  return {
    angle,
    angularVelocity: 2 * Math.PI / ROLL_DURATION * 30 * progress ** 2 * (1 - progress) ** 2,
    angularAcceleration: 2 * Math.PI / ROLL_DURATION ** 2 * 60 * progress * (1 - progress) * (1 - 2 * progress),
    x: Math.sin(angle) * radius,
    y: (Math.cos(angle) - 1) * radius,
    z: Math.sin(angle) * 0.2 * envelope,
  }
}
