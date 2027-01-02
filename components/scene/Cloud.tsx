import type { ThreeElements } from '@react-three/fiber'
import type { V3 } from './kit'

const PUFFS: V3[] = [[0, 0.12, 0.62], [-0.62, -0.08, 0.44], [0.62, -0.06, 0.48], [-1.05, -0.2, 0.28], [1.08, -0.2, 0.3]]
/** One small round cloud. */
export function Cloud(props: ThreeElements['group']) {
  return (
    <group {...props}>
      {PUFFS.map(([a, b, r]) => (
        <mesh key={a} position={[a, b, 0]} scale={[r, r * 0.86, r * 0.6]}><sphereGeometry args={[1, 28, 20]} /><meshStandardMaterial color="#fff7dc" roughness={1} emissive="#fff4d2" emissiveIntensity={0.3} /></mesh>
      ))}
    </group>
  )
}
