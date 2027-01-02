'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { bodyOutline, bodyRadius } from './AoDai'
import { SKIN } from './head'
import { Ball, Lathe, Mat, Torus, Tube, type V3 } from './kit'

/* Her training clothes for the clip: a black sports bra and high black leggings with a violet side stripe. */
const VIOLET = '#9450e0', BRA = '#232228', BAND = '#45434e'
export const LEGGING = '#26252b'
const WAIST = 0.155, HEM = 0.265

/** Top edge of the bra around the body, 0 at the front: a scoop, two straps, and low under the arms. */
const edge = (deg: number) => {
  const a = Math.abs(deg), { smoothstep } = THREE.MathUtils
  return 0.45 + 0.1 * smoothstep(a, 8, 40) - 0.12 * smoothstep(a, 52, 82) + 0.1 * smoothstep(a, 100, 135)
}
function braGeo() {
  const U = 120, V = 16, pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= U; i++) {
    const deg = -180 + (360 * i) / U, a = THREE.MathUtils.degToRad(deg)
    for (let j = 0; j <= V; j++) {
      const y = HEM + (edge(deg) - HEM) * (j / V), r = bodyRadius(y) + 0.014
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r)
      if (i < U && j < V) { const c = i * (V + 1) + j; idx.push(c, c + V + 1, c + 1, c + 1, c + V + 1, c + V + 2) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const on = (deg: number, y: number, out = 0.014): V3 => {
  const a = THREE.MathUtils.degToRad(deg), r = bodyRadius(y) + out
  return [Math.sin(a) * r, y, Math.cos(a) * r]
}
export function GymTop() {
  const { body, bra, rim, straps } = useMemo(() => ({
    body: new THREE.LatheGeometry(bodyOutline.filter((p) => p.y > WAIST - 0.06), 64), bra: braGeo(),
    rim: Array.from({ length: 73 }, (_, i) => on(-180 + i * 5, edge(-180 + i * 5))),
    straps: [-1, 1].map((s) => [on(s * 42, 0.53), on(s * 46, 0.575), on(s * 62, 0.612, 0.02), on(s * 90, 0.622, 0.024), on(s * 118, 0.612, 0.02), on(s * 134, 0.575), on(s * 138, 0.52)]),
  }), [])
  const waist = bodyOutline.filter((p) => p.y < WAIST && p.y > -0.01).map((p): [number, number] => [p.x + 0.01, p.y])
  return (
    <group scale={[1, 1, 0.82]}>
      <mesh geometry={body} castShadow receiveShadow><Mat c={SKIN} r={0.7} /></mesh>
      <mesh geometry={bra} castShadow receiveShadow><Mat c={BRA} r={0.75} side={THREE.DoubleSide} /></mesh>
      <Tube rad={0.0075} c={BAND} r={0.75} pts={rim} />
      <Torus a={[bodyRadius(HEM) + 0.01, 0.013]} position={[0, HEM, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.9]} c={BAND} r={0.75} />
      {straps.map((p, i) => <Tube key={i} rad={0.021} c={BRA} r={0.75} pts={p} />)}
      {/* High waist of the leggings */}
      <Lathe c={LEGGING} r={0.8} side={THREE.DoubleSide} pts={waist} />
      <Torus a={[bodyRadius(WAIST) + 0.008, 0.012]} position={[0, WAIST - 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 2]} c={LEGGING} r={0.8} />
    </group>
  )
}
/** Toned arms: a round shoulder, a little biceps and triceps, and a forearm that narrows to the wrist. */
export function GymUpperArm() {
  return (
    <>
      <Ball s={[0.112, 0.108, 0.11]} position={[0, -0.01, 0]} c={SKIN} r={0.7} />
      <Lathe c={SKIN} r={0.7} pts={[[0.064, -0.355], [0.068, -0.325], [0.088, -0.275], [0.106, -0.225], [0.108, -0.19], [0.094, -0.145], [0.08, -0.11], [0.088, -0.07], [0.09, 0]]} />
      <Ball s={[0.068, 0.088, 0.064]} position={[0, -0.205, 0.062]} c={SKIN} r={0.7} />
      <Ball s={[0.056, 0.1, 0.05]} position={[0, -0.18, -0.052]} c={SKIN} r={0.7} />
    </>
  )
}
export function GymForearm() {
  return (
    <>
      <Ball s={0.067} c={SKIN} r={0.7} />
      <Lathe c={SKIN} r={0.7} pts={[[0.046, -0.34], [0.052, -0.28], [0.068, -0.2], [0.089, -0.115], [0.086, -0.07], [0.066, 0]]} />
    </>
  )
}
export function GymLeg({ s }: { s: number }) {
  return (
    <>
      <Lathe c={LEGGING} r={0.8} pts={[[0.001, -0.47], [0.07, -0.465], [0.074, -0.4], [0.088, -0.32], [0.102, -0.25], [0.1, -0.2], [0.128, -0.13], [0.14, -0.03], [0.112, 0.05], [0.001, 0.07]]} />
      <Tube rad={0.007} c={VIOLET} pts={[[s * 0.128, -0.04, 0], [s * 0.116, -0.14, 0], [s * 0.102, -0.24, 0], [s * 0.088, -0.33, 0], [s * 0.073, -0.45, 0]]} />
    </>
  )
}
