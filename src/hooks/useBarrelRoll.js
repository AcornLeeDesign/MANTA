import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { getRollPose, ROLL_DURATION, ROLL_TOTAL_DURATION } from '../utils/barrelRoll'

export function useBarrelRoll(groupRef, request) {
  const motion = useRef({ elapsed: ROLL_TOTAL_DURATION, active: false, sequence: 0, wingsSettled: true })

  useEffect(() => {
    if (request === 0 || motion.current.active) return
    motion.current.elapsed = 0
    motion.current.active = true
    motion.current.sequence = (motion.current.sequence ?? 0) + 1
    motion.current.wingsSettled = false
  }, [request])

  useFrame((state, delta) => {
    const group = groupRef.current
    if (!group || !motion.current.active) return

    motion.current.elapsed = Math.min(ROLL_TOTAL_DURATION, motion.current.elapsed + delta)
    const pose = getRollPose(motion.current.elapsed)
    group.rotation.z = pose.angle
    group.position.set(pose.x, pose.y, pose.z)

    const recovered = motion.current.elapsed >= ROLL_DURATION && motion.current.wingsSettled
    if (recovered || motion.current.elapsed === ROLL_TOTAL_DURATION) {
      motion.current.active = false
      group.rotation.z = 0 // Equivalent to 360 degrees; ready for the next roll.
      group.position.set(0, 0, 0)
    }
  })

  return motion
}
