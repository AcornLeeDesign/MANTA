import { useFrame } from "@react-three/fiber"
import { useRef } from "react"

export function useDriftAnimation(entranceRef) {
    const animation = useRef(null)

    useFrame((state, delta) => {
        const entrance = entranceRef.current
        if (!entrance) return

        if (!animation.current) {
            animation.current = { elapsed: 0, startZ: entrance.position.z }
        }

        const duration = 6
        animation.current.elapsed = Math.min(duration, animation.current.elapsed + delta)
        const progress = animation.current.elapsed / duration

        // Cubic ease-out: glide in, then gradually slow to an exact stop at center.
        entrance.position.z = animation.current.startZ * (1 - progress) ** 3
    })
}
