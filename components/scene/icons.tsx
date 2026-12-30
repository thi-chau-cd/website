'use client'
// Small 3D objects for the career page. scripts/render-icons.mjs turns them into pictures in public/icons.
import type { ReactNode } from 'react'
import * as THREE from 'three'
import { Ball, Box, Cyl, Lathe, Mat, Torus, Tube, Txt, type V3 } from './kit'
import { Bug, Shield } from './props'

const SKY = '#8ecbef', DEEP = '#3f88bd', CREAM = '#ffeeb8', PINK = '#f26a9c', PASTEL = '#f9b4cc', NAVY = '#27466f'

function Tick({ p, s = 1, c = PINK }: { p: V3; s?: number; c?: string }) {
  return (
    <group position={p} scale={s}>
      <Box a={[0.09, 0.22, 0.05]} position={[-0.105, -0.03, 0]} rotation={[0, 0, 0.8]} c={c} rad={0.03} />
      <Box a={[0.09, 0.42, 0.05]} position={[0.07, 0.045, 0]} rotation={[0, 0, -0.62]} c={c} rad={0.03} />
    </group>
  )
}
function solid(draw: (s: THREE.Shape) => void, depth: number, bevel = 0.05) {
  const s = new THREE.Shape()
  draw(s)
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 32 }).translate(0, 0, -depth / 2)
}
const heart = solid((s) => {
  s.moveTo(0, -0.42); s.bezierCurveTo(-0.16, -0.26, -0.46, -0.1, -0.46, 0.16); s.bezierCurveTo(-0.46, 0.46, -0.1, 0.46, 0, 0.2)
  s.bezierCurveTo(0.1, 0.46, 0.46, 0.46, 0.46, 0.16); s.bezierCurveTo(0.46, -0.1, 0.16, -0.26, 0, -0.42)
}, 0.08)
const star = solid((s) => {
  s.moveTo(0, 1)
  for (const [x, y] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) s.quadraticCurveTo(x * 0.18 + (y > 0 ? -0.18 : y < 0 ? 0.18 : 0), y * 0.18 + (x > 0 ? 0.18 : x < 0 ? -0.18 : 0), x, y)
}, 0.12, 0.07)
const gear = solid((s) => {
  const N = 9
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, w = Math.PI / N
    for (const [d, r] of [[-0.62, 0.66], [-0.4, 0.86], [0.4, 0.86], [0.62, 0.66]]) {
      const x = Math.sin(a + d * w) * r, y = Math.cos(a + d * w) * r
      if (i === 0 && d === -0.62) s.moveTo(x, y); else s.lineTo(x, y)
    }
  }
  s.holes.push(new THREE.Path().absarc(0, 0, 0.3, 0, Math.PI * 2, true))
}, 0.22, 0.04)
const roof = solid((s) => { s.moveTo(-0.98, 0); s.lineTo(0, 0.78); s.lineTo(0.98, 0); s.closePath() }, 1.1, 0.06)
const bubble = solid((s) => {
  s.moveTo(-0.55, -0.42); s.lineTo(-0.5, -0.82); s.lineTo(-0.12, -0.45); s.lineTo(0.5, -0.45)
  s.quadraticCurveTo(0.8, -0.45, 0.8, -0.15); s.lineTo(0.8, 0.25); s.quadraticCurveTo(0.8, 0.55, 0.5, 0.55); s.lineTo(-0.5, 0.55)
  s.quadraticCurveTo(-0.8, 0.55, -0.8, 0.25); s.lineTo(-0.8, -0.15); s.quadraticCurveTo(-0.8, -0.4, -0.55, -0.42)
}, 0.16, 0.06)
const Solid = ({ g, c, ...p }: { g: THREE.BufferGeometry; c: string; position?: V3; rotation?: V3; scale?: number | V3 }) => <mesh geometry={g} castShadow receiveShadow {...p}><Mat c={c} r={0.5} /></mesh>

/** Everything fits in a box about 2 units wide, centred on the origin. */
export const ICONS: Record<string, ReactNode> = {
  clipboard: (
    <group rotation={[0, -0.3, 0]}>
      <Box a={[1.4, 1.85, 0.14]} c={PASTEL} rad={0.14} />
      <Box a={[1.16, 1.5, 0.04]} position={[0, -0.09, 0.09]} c={CREAM} rad={0.05} />
      <Box a={[0.66, 0.22, 0.16]} position={[0, 0.86, 0.08]} c={SKY} rad={0.07} />
      <Torus a={[0.13, 0.045]} position={[0, 1.0, 0.06]} c={DEEP} />
      {[0.4, 0, -0.4].map((y, i) => <group key={y}><Tick p={[-0.33, y, 0.15]} s={0.62} /><Box a={[0.56 - i * 0.07, 0.09, 0.04]} position={[0.18 - i * 0.035, y, 0.12]} c={SKY} rad={0.03} /></group>)}
    </group>
  ),
  magnifier: (
    <group rotation={[0, -0.25, 0]} position={[-0.12, 0.16, 0]}>
      <group rotation={[Math.PI / 2, 0, 0]} scale={1.75}><Bug /></group>
      <Torus a={[0.68, 0.11]} c={SKY} position={[0, 0, 0.12]} />
      <group rotation={[0, 0, 0.78]} position={[0.52, -0.54, 0.12]}><Cyl a={[0.07, 0.07, 0.3]} position={[0, -0.12, 0]} c={CREAM} /><Cyl a={[0.13, 0.15, 0.62]} position={[0, -0.5, 0]} c={PINK} /><Ball s={0.15} position={[0, -0.81, 0]} c={PINK} /></group>
    </group>
  ),
  flask: (
    <group rotation={[0.12, 0, -0.14]}>
      <Lathe c={SKY} r={0.3} pts={[[0.001, -0.9], [0.68, -0.9], [0.8, -0.78], [0.76, -0.6], [0.27, 0.22], [0.27, 0.72], [0.36, 0.76], [0.36, 0.86], [0.001, 0.86]]} />
      <Lathe c={PINK} r={0.35} pts={[[0.785, -0.7], [0.8, -0.66], [0.6, -0.27], [0.56, -0.24], [0.5, -0.24]]} />
      <Lathe c={PINK} r={0.35} pts={[[0.81, -0.79], [0.815, -0.74], [0.6, -0.3], [0.55, -0.26]]} />
      <Ball s={0.12} position={[0.16, 1.02, 0]} c={PASTEL} /><Ball s={0.08} position={[-0.1, 1.12, 0]} c={PINK} />
    </group>
  ),
  robot: (
    <group rotation={[0, -0.28, 0]} position={[0, -0.12, 0]}>
      <Box a={[1.5, 1.08, 0.95]} position={[0, 0.3, 0]} c={SKY} rad={0.24} />
      <Box a={[1.16, 0.66, 0.08]} position={[0, 0.3, 0.47]} c={NAVY} rad={0.18} />
      {[-0.27, 0.27].map((x) => <Ball key={x} s={[0.1, 0.13, 0.05]} position={[x, 0.36, 0.53]} c={CREAM} />)}
      <Tube rad={0.028} c={PINK} pts={[[-0.13, 0.15, 0.53], [0, 0.09, 0.54], [0.13, 0.15, 0.53]]} />
      {[-1, 1].map((s) => <Cyl key={s} a={[0.17, 0.17, 0.16]} rotation={[0, 0, Math.PI / 2]} position={[s * 0.8, 0.3, 0]} c={PINK} />)}
      <Cyl a={[0.035, 0.035, 0.3]} position={[0, 0.95, 0]} c={DEEP} /><Ball s={0.12} position={[0, 1.14, 0]} c={PINK} />
      <Box a={[0.95, 0.5, 0.65]} position={[0, -0.53, 0]} c={CREAM} rad={0.18} />
      <Solid g={heart} c={PINK} position={[0, -0.52, 0.35]} scale={0.32} />
    </group>
  ),
  database: (
    <group rotation={[0.28, 0, 0]}>
      {[[-0.62, DEEP], [0, SKY], [0.62, CREAM]].map(([y, c]) => (
        <group key={y} position={[0, y as number, 0]}>
          <Lathe c={c as string} r={0.45} pts={[[0.001, -0.26], [0.74, -0.26], [0.8, -0.2], [0.8, 0.2], [0.74, 0.26], [0.001, 0.26]]} />
          {[0, 1].map((i) => <Ball key={i} s={[0.065, 0.065, 0.04]} position={[0.22 + i * 0.2, 0, 0.77 - i * 0.09]} c={PINK} />)}
        </group>
      ))}
    </group>
  ),
  sparkle: (
    <group rotation={[0, -0.25, 0]}>
      <Solid g={star} c={PINK} position={[-0.12, -0.08, 0]} scale={0.86} />
      <Solid g={star} c={CREAM} position={[0.68, 0.68, 0.1]} scale={0.38} />
      <Solid g={star} c={SKY} position={[0.62, -0.68, 0.1]} scale={0.3} />
    </group>
  ),
  chat: (
    <group rotation={[0, -0.22, 0]}>
      <Solid g={bubble} c={SKY} position={[-0.2, 0.34, 0]} scale={0.98} />
      <Solid g={bubble} c={PASTEL} position={[0.36, -0.36, 0.32]} scale={[-0.78, 0.78, 0.78]} />
      {[-0.28, 0, 0.28].map((x) => <Ball key={x} s={0.075} position={[0.36 + x, -0.32, 0.48]} c={PINK} />)}
      {[0.14, -0.1].map((y, i) => <Box key={y} a={[0.8 - i * 0.3, 0.09, 0.05]} position={[-0.3 - i * 0.15, 0.55 + y, 0.17]} c={CREAM} rad={0.03} />)}
    </group>
  ),
  shield: <group rotation={[0, -0.32, 0]} scale={2} position={[0, 0.02, 0]}><Shield /></group>,
  briefcase: (
    <group rotation={[0.1, -0.32, 0]} position={[0, -0.12, 0]}>
      <Tube rad={0.075} c={DEEP} pts={[[-0.34, 0.6, 0], [-0.32, 0.92, 0], [0, 0.97, 0], [0.32, 0.92, 0], [0.34, 0.6, 0]]} />
      <Box a={[1.8, 1.25, 0.6]} c={PASTEL} rad={0.18} />
      <Box a={[1.84, 0.13, 0.64]} position={[0, 0.06, 0]} c={PINK} rad={0.05} />
      <Box a={[0.36, 0.34, 0.12]} position={[0, 0.05, 0.32]} c={CREAM} rad={0.07} />
    </group>
  ),
  cap: (
    <group rotation={[0.42, 0.5, 0]} position={[0, 0.05, 0]}>
      <Cyl a={[0.56, 0.62, 0.5]} position={[0, -0.25, 0]} c={DEEP} />
      <Box a={[1.55, 0.13, 1.55]} position={[0, 0.08, 0]} c={SKY} rad={0.05} />
      <Ball s={[0.1, 0.06, 0.1]} position={[0, 0.17, 0]} c={PINK} />
      <Tube rad={0.032} c={PINK} pts={[[0, 0.18, 0], [0.4, 0.2, 0.4], [0.72, 0.15, 0.72], [0.76, -0.3, 0.76]]} />
      <Cyl a={[0.05, 0.12, 0.28]} position={[0.76, -0.42, 0.76]} c={PINK} />
    </group>
  ),
  mail: (
    <group rotation={[0, -0.28, 0.06]}>
      <Box a={[1.85, 1.25, 0.22]} c={CREAM} rad={0.12} />
      <Tube rad={0.04} c={SKY} pts={[[-0.82, 0.5, 0.12], [-0.4, 0.13, 0.14], [0, -0.06, 0.15], [0.4, 0.13, 0.14], [0.82, 0.5, 0.12]]} />
      <Solid g={heart} c={PINK} position={[0, -0.05, 0.2]} scale={0.5} />
    </group>
  ),
  house: (
    <group rotation={[0.08, -0.45, 0]} position={[0, -0.18, 0]}>
      <Box a={[1.42, 1.05, 0.95]} position={[0, -0.3, 0]} c={CREAM} rad={0.05} />
      <Box a={[0.2, 0.5, 0.2]} position={[0.5, 0.72, 0]} c={SKY} rad={0.03} />
      <Solid g={roof} c={PINK} position={[0, 0.22, 0]} />
      <Box a={[0.36, 0.62, 0.06]} position={[-0.3, -0.5, 0.49]} c={DEEP} rad={0.05} />
      <Box a={[0.42, 0.38, 0.06]} position={[0.32, -0.28, 0.49]} c={SKY} rad={0.05} />
      <Solid g={heart} c={CREAM} position={[0, 0.5, 0.62]} scale={0.3} />
    </group>
  ),
  bell: (
    <group rotation={[0.22, 0, 0]} position={[0, -0.1, 0]}>
      <Lathe c={DEEP} pts={[[0.001, -0.62], [0.98, -0.62], [1.0, -0.56], [0.98, -0.42], [0.001, -0.42]]} />
      <Lathe c={PASTEL} r={0.3} pts={[[0.001, -0.42], [0.84, -0.42], [0.84, -0.3], [0.78, 0.02], [0.6, 0.29], [0.32, 0.45], [0.001, 0.5]]} />
      <Cyl a={[0.07, 0.07, 0.2]} position={[0, 0.56, 0]} c={CREAM} /><Ball s={[0.19, 0.12, 0.19]} position={[0, 0.7, 0]} c={PINK} />
      {[-1, 1].map((s) => <Tube key={s} rad={0.035} c={SKY} pts={[[s * 0.72, 0.72, 0], [s * 0.94, 0.5, 0], [s * 1.02, 0.22, 0]]} />)}
    </group>
  ),
  bag: (
    <group rotation={[0.06, -0.35, 0]} position={[0, -0.16, 0]}>
      <Tube rad={0.05} c={PINK} pts={[[-0.34, 0.5, 0.2], [-0.3, 0.98, 0.2], [0, 1.1, 0.2], [0.3, 0.98, 0.2], [0.34, 0.5, 0.2]]} />
      <Box a={[1.4, 1.5, 0.66]} c={SKY} rad={0.12} />
      <Box a={[1.42, 0.2, 0.68]} position={[0, 0.62, 0]} c={CREAM} rad={0.06} />
      <Solid g={heart} c={PINK} position={[0, -0.12, 0.38]} scale={0.72} />
    </group>
  ),
  gear: (
    <group rotation={[0, -0.35, 0]}>
      <Solid g={gear} c={SKY} position={[-0.22, 0.2, 0]} scale={0.88} />
      <Solid g={gear} c={PINK} position={[0.62, -0.58, 0.12]} rotation={[0, 0, 0.3]} scale={0.52} />
    </group>
  ),
  window: (
    <group rotation={[0, -0.3, 0]}>
      <Box a={[1.9, 1.45, 0.16]} c={SKY} rad={0.14} />
      <Box a={[1.7, 1.02, 0.05]} position={[0, -0.12, 0.08]} c={CREAM} rad={0.06} />
      {[0, 1, 2].map((i) => <Ball key={i} s={0.06} position={[-0.74 + i * 0.19, 0.55, 0.09]} c={i ? CREAM : PINK} />)}
      <Txt text="QA" cap={0.5} depth={0.06} bevel={0.02} c={PINK} position={[0, -0.38, 0.11]} />
    </group>
  ),
}
