'use client'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useStore, type Light } from '@/lib/store'
import { actor } from './items'
import { Ball, Box, Cyl, damp, Tone, Torus, type Mix, type V3 } from './kit'

const BODY = '#0047ab', TRIM = '#3a74cf'
/** Cobalt blue from the start: the lamps are not something to test. */
const PAINT: Mix = { value: 1 }
/** Seven colours per choice, one for each ray of a lamp. */
const PALETTES: Record<Exclude<Light, 'off'>, THREE.Color[]> = {
  white: ['#ffffff', '#ffffff', '#fdfeff', '#ffffff', '#f8fcff', '#ffffff', '#ffffff'].map((c) => new THREE.Color(c)),
  blue: ['#0038ff', '#0a5cff', '#0026e0', '#0048ff', '#1070ff', '#0030f0', '#0052ff'].map((c) => new THREE.Color(c)),
  yellow: ['#ffae00', '#ffc400', '#ff9d00', '#ffcc00', '#ffb400', '#ffa600', '#ffbe00'].map((c) => new THREE.Color(c)),
  rainbow: ['#ff0a14', '#ff6a00', '#ffe600', '#00b83a', '#00a2ff', '#1a28f0', '#9000e6'].map((c) => new THREE.Color(c)),
}
const RAYS = 7
const WHITE = new THREE.Color('#ffffff'), OFF = new THREE.Color('#a4c3d8')
/** Four rings of lenses, like the real lamp: 6 + 12 + 16 + 20. */
const LENS = [[6, 0.13], [12, 0.235], [16, 0.335], [20, 0.43]].flatMap(([n, r], ring) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + ring * 0.2
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, c: (i + ring) % RAYS }
  }))

/**
 * Seconds between flashes of ONE lamp. The two lamps take turns, so visitors see 2 flashes a second.
 * Keep the total under 3 a second: faster strobing can trigger seizures (WCAG 2.3.1).
 */
const BEAT = 1

const vertexShader = `varying float v; varying vec3 n; varying vec3 e;
void main() { v = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`
const fragmentShader = `uniform vec3 color; uniform float power; varying float v; varying vec3 n; varying vec3 e;
void main() { float soft = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(color, power * soft * pow(v, .75));
#include <colorspace_fragment>
}`

/** An LED par can on a stand. `side` is -1 on the left of the stage and 1 on the right. */
export function ParLight({ p, yaw, side, still, scale = 1, target }: { p: V3; yaw: number; side: number; still: boolean; scale?: number; target: V3 }) {
  const lens = useRef<THREE.InstancedMesh>(null)
  const spot = useRef<THREE.SpotLight>(null)
  const aim = useRef<THREE.Object3D>(null)
  const st = useRef({ t: 0, on: 1, calm: 0, hush: 0 })
  const c = useMemo(() => new THREE.Color(), [])
  // The colours showing now; they glide to the chosen palette.
  const leds = useMemo(() => PALETTES.white.map((x) => x.clone()), [])
  const beam = useMemo(() => {
    // A fan of thin rays, one from the middle lens and six from the ring around it.
    const L = 6.2, group = new THREE.Group()
    const geo = new THREE.CylinderGeometry(0.036, 0.09, L, 16, 1, true)
    geo.translate(0, -L / 2, 0).rotateX(-Math.PI / 2) // narrow end at the lamp, opening along +z
    const power = { value: 0 }
    const mats = leds.map((color) => new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { color: { value: color }, power },
    }))
    for (let k = 0; k < RAYS; k++) {
      const a = (k / 6) * Math.PI * 2, q = k < 6 ? 1 : 0, ray = new THREE.Mesh(geo, mats[k])
      ray.position.set(Math.cos(a) * 0.335 * q, Math.sin(a) * 0.335 * q, 0)
      ray.rotation.set(-Math.sin(a) * 0.13 * q, Math.cos(a) * 0.13 * q, 0)
      ray.raycast = () => {}
      group.add(ray)
    }
    return { group, geo, mats, power }
  }, [leds])
  useEffect(() => {
    const o = new THREE.Object3D()
    LENS.forEach(({ x, y }, i) => { o.position.set(x, y, 0); o.scale.set(0.045, 0.045, 0.022); o.updateMatrix(); lens.current?.setMatrixAt(i, o.matrix) })
    if (lens.current) lens.current.instanceMatrix.needsUpdate = true
    if (spot.current && aim.current) spot.current.target = aim.current
    return () => { beam.geo.dispose(); beam.mats.forEach((m) => m.dispose()) }
  }, [beam])
  useFrame((_, raw) => {
    if (!lens.current || !spot.current) return
    const dt = Math.min(raw, 0.05), s = st.current, g = useStore.getState()
    s.t += dt
    s.on = damp(s.on, g.lights === 'off' ? 0 : 1, 8, dt)
    if (g.lights !== 'off') { const to = PALETTES[g.lights], k = still ? 1 : 1 - Math.exp(-7 * dt); leds.forEach((x, i) => x.lerp(to[i], k)) }
    s.calm = damp(s.calm, g.selected ? 1 : 0, 4, dt) // softer while someone is reading a panel
    // The lamp beside the desk dims its rays while she sits there, so they don't cross her face.
    s.hush = damp(s.hush, side < 0 && g.action === 'rage' && actor.arrived ? 1 : 0, 5, dt)
    const q = s.t / BEAT + (side > 0 ? 0.5 : 0), step = Math.floor(q), f = q - step
    const flash = still ? 0.45 : THREE.MathUtils.lerp(THREE.MathUtils.smoothstep(f, 0, 0.09) * Math.exp(-Math.max(f - 0.14, 0) * 3.8), 0.35, s.calm * 0.6)
    const hue = still ? (side > 0 ? 4 : 0) : (step + (side > 0 ? 4 : 0)) % RAYS
    LENS.forEach((l, i) => {
      const k = l.c === hue ? 0.6 + flash * 0.4 : 0.5
      lens.current!.setColorAt(i, c.copy(OFF).lerp(leds[l.c], s.on).lerp(WHITE, l.c === hue ? flash * 0.2 * s.on : 0).multiplyScalar(THREE.MathUtils.lerp(0.95, 0.45 + k, s.on)))
    })
    lens.current.instanceColor!.needsUpdate = true
    beam.power.value = (0.5 + flash * 0.5) * s.on * (1 - s.hush * 0.85)
    beam.group.visible = s.on > 0.01
    spot.current.color.copy(leds[hue])
    spot.current.intensity = (0.3 + flash * 0.7) * (scale < 1 ? 210 : 400) * s.on
  })
  const next = () => useStore.getState().nextLights()
  return (
    <Tone mix={PAINT}>
      <object3D ref={aim} position={target} />
      <group position={p} rotation={[0, yaw, 0]} scale={scale}>
        {/* Stand */}
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3 + 0.4
          return <Cyl key={i} a={[0.028, 0.028, 1.05]} position={[Math.sin(a) * 0.29, 0.42, Math.cos(a) * 0.29]} rotation={[-Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]} c={BODY} />
        })}
        <Cyl a={[0.034, 0.04, 1.65]} position={[0, 1.15, 0]} c={BODY} />
        <Cyl a={[0.055, 0.055, 0.12]} position={[0, 1.3, 0]} c={TRIM} />
        <Box a={[0.6, 0.05, 0.8]} position={[0, 1.98, 0]} c={BODY} rad={0.02} />
        <group position={[0, 2.75, 0]}
          onClick={(e) => { e.stopPropagation(); next() }}
          onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
          {/* Double bracket and knobs */}
          {[-1, 1].map((z) => (
            <group key={z}>
              {[-1, 1].map((x) => <Box key={x} a={[0.035, 0.84, 0.11]} position={[x * 0.68, -0.36, z * 0.19]} rotation={[-z * 0.49, 0, 0]} c={BODY} rad={0.012} />)}
              <Box a={[1.395, 0.035, 0.11]} position={[0, -0.72, z * 0.38]} c={BODY} rad={0.012} />
            </group>
          ))}
          {[-1, 1].map((x) => (
            <group key={x} position={[x * 0.73, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <Cyl a={[0.05, 0.05, 0.12]} c={TRIM} />
              <Cyl a={[0.1, 0.1, 0.05]} seg={6} position={[0, -x * 0.07, 0]} c={BODY} />
            </group>
          ))}
          <group rotation={[0.2, 0, 0]}>
            {/* Can */}
            <Cyl a={[0.5, 0.42, 0.5]} position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]} c={BODY} r={0.5} />
            <Ball s={[0.42, 0.42, 0.14]} position={[0, 0, -0.35]} c={BODY} r={0.5} />
            {[-0.25, -0.15, -0.05].map((z) => <Torus key={z} a={[0.475 + z * 0.16, 0.014]} position={[0, 0, z]} c={TRIM} />)}
            <Cyl a={[0.585, 0.56, 0.2]} seg={8} flat position={[0, 0, 0.2]} rotation={[Math.PI / 2, Math.PI / 8, 0]} c={BODY} r={0.45} />
            {[-1, 1].map((x) => <Box key={x} a={[0.13, 0.36, 0.42]} position={[x * 0.575, 0, 0.1]} c={BODY} rad={0.03} />)}
            <Torus a={[0.5, 0.018]} position={[0, 0, 0.3]} c={TRIM} />
            <Cyl a={[0.49, 0.49, 0.02]} position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]} c="#0a2c66" r={0.4} />
            <Ball s={0.018} position={[0, 0, 0.315]} c="#fff4cf" />
            <instancedMesh ref={lens} args={[undefined, undefined, LENS.length]} position={[0, 0, 0.315]}>
              <sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial toneMapped={false} />
            </instancedMesh>
            <primitive object={beam.group} position={[0, 0, 0.33]} />
            <spotLight ref={spot} position={[0, 0, 0.4]} angle={0.24} penumbra={0.9} decay={2} distance={16} intensity={0} />
          </group>
        </group>
      </group>
    </Tone>
  )
}
