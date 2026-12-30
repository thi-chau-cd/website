'use client'
// Objects that can sit on the platform or be held by the character.
import { useMemo } from 'react'
import * as THREE from 'three'
import { Ball, Box, Cyl, Lathe, Mat, textGeo, Tone, Torus, Tube, Txt, type Mix } from './kit'

export function Bug({ color = '#d6338a' }: { color?: string }) {
  return (
    <group>
      <Ball s={[0.13, 0.1, 0.17]} c={color} r={0.3} />
      <Ball s={[0.08, 0.075, 0.07]} position={[0, 0, 0.17]} c="#33201a" />
      <Box a={[0.012, 0.03, 0.3]} position={[0, 0.088, -0.01]} c="#33201a" rad={0.005} />
      {[[-0.06, 0.07, 0.04], [0.06, 0.07, 0.04], [-0.07, 0.06, -0.07], [0.07, 0.06, -0.07]].map((p, i) => (
        <Ball key={i} s={0.026} position={p as [number, number, number]} c="#33201a" />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          {[0.08, 0, -0.08].map((z) => (
            <Cyl key={z} a={[0.008, 0.008, 0.15]} position={[s * 0.15, -0.05, z]} rotation={[0, 0, s * 1]} c="#33201a" seg={6} />
          ))}
          <Cyl a={[0.006, 0.006, 0.11]} position={[s * 0.04, 0.06, 0.24]} rotation={[0.9, 0, -s * 0.4]} c="#33201a" seg={6} />
          <Ball s={0.022} position={[s * 0.035, 0.03, 0.225]} c="#fffdf0" />
        </group>
      ))}
    </group>
  )
}

/** Origin: hinge centre. Screen faces -z (towards whoever holds it). */
export function Laptop({ open = 1 }: { open?: number }) {
  return (
    <group>
      <Box a={[0.66, 0.035, 0.44]} position={[0, 0, -0.22]} c="#d9dde2" r={0.35} m={0.4} rad={0.016} />
      <Box a={[0.56, 0.01, 0.2]} position={[0, 0.02, -0.17]} c="#3a4150" rad={0.004} />
      <Box a={[0.2, 0.008, 0.12]} position={[0, 0.02, -0.35]} c="#c3c9d1" rad={0.003} />
      <group rotation={[-Math.PI / 2 + open * 1.9, 0, 0]} position={[0, 0.02, 0]}>
        <Box a={[0.66, 0.44, 0.028]} position={[0, 0.22, 0]} c="#d9dde2" r={0.35} m={0.4} rad={0.014} />
        <Box a={[0.6, 0.38, 0.006]} position={[0, 0.22, -0.016]} c="#20303f" glow="#58c7d8" glowK={0.5} rad={0.003} />
        <group position={[0, 0.2, 0.02]}>
          <Txt text="QA" cap={0.12} depth={0.006} c="#d6338a" position={[-0.14, -0.03, 0]} />
          <group position={[0.13, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.55}><Bug /></group>
        </group>
      </group>
    </group>
  )
}

/** Origin: base of the can. Nozzle points to +z. */
export function SprayCan() {
  return (
    <group>
      <Lathe c="#2a9d8f" r={0.35} m={0.2} pts={[[0, 0], [0.15, 0], [0.165, 0.02], [0.165, 0.5], [0.15, 0.54], [0.08, 0.58], [0, 0.58]]} />
      <Cyl a={[0.167, 0.167, 0.26, ]} position={[0, 0.28, 0]} c="#fff6d8" />
      <Torus a={[0.163, 0.012]} position={[0, 0.505, 0]} rotation={[Math.PI / 2, 0, 0]} c="#e9ecef" m={0.6} r={0.3} />
      <Cyl a={[0.055, 0.075, 0.09]} position={[0, 0.62, 0]} c="#d6338a" />
      <Cyl a={[0.018, 0.022, 0.07]} position={[0, 0.63, 0.07]} rotation={[Math.PI / 2, 0, 0]} c="#fff6d8" />
      <Txt text="ANTI" cap={0.075} depth={0.012} c="#d6338a" position={[0, 0.3, 0.16]} />
      <Txt text="BUG" cap={0.09} depth={0.012} c="#33201a" position={[0, 0.185, 0.16]} />
    </group>
  )
}

/** Origin: grip. Horn opens to +z. */
export function Megaphone() {
  return (
    <group>
      <Lathe c="#ef6a4a" side={THREE.DoubleSide} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, -0.12]}
        pts={[[0.055, 0], [0.065, 0.14], [0.1, 0.28], [0.17, 0.4], [0.26, 0.48]]} />
      <Torus a={[0.26, 0.018]} position={[0, 0.12, 0.36]} c="#fff6d8" />
      <Cyl a={[0.075, 0.06, 0.1]} position={[0, 0.12, -0.14]} rotation={[Math.PI / 2, 0, 0]} c="#fff6d8" />
      <Ball s={[0.05, 0.05, 0.08]} position={[0, 0.12, 0.1]} c="#33201a" />
      <Box a={[0.055, 0.17, 0.07]} position={[0, 0, 0.0]} rotation={[0.15, 0, 0]} c="#33201a" rad={0.02} />
    </group>
  )
}

/** Origin: centre of the board. Paper faces +z. */
export function Clipboard({ done = 3 }: { done?: number }) {
  return (
    <group>
      <Box a={[0.46, 0.62, 0.03]} c="#b87944" rad={0.03} />
      <Box a={[0.4, 0.52, 0.01]} position={[0, -0.02, 0.02]} c="#fffdf3" rad={0.008} />
      <Box a={[0.18, 0.06, 0.04]} position={[0, 0.28, 0.025]} c="#c3c9d1" m={0.6} r={0.3} rad={0.015} />
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0.15 - i * 0.115, 0.028]}>
          <Box a={[0.05, 0.05, 0.006]} position={[-0.14, 0, 0]} c={i < done ? '#2a9d8f' : '#e8dfc4'} rad={0.01} />
          {i < done && (
            <group position={[-0.14, 0, 0.006]}>
              <Box a={[0.012, 0.028, 0.004]} position={[-0.012, -0.006, 0]} rotation={[0, 0, 0.75]} c="#fffdf3" rad={0.002} />
              <Box a={[0.012, 0.046, 0.004]} position={[0.007, 0.002, 0]} rotation={[0, 0, -0.65]} c="#fffdf3" rad={0.002} />
            </group>
          )}
          <Box a={[i % 2 ? 0.17 : 0.22, 0.018, 0.004]} position={[i % 2 ? -0.005 : 0.02, 0, 0]} c="#7b6a55" rad={0.002} />
        </group>
      ))}
    </group>
  )
}

export function Pencil() {
  return (
    <group>
      <Cyl a={[0.018, 0.018, 0.26]} position={[0, 0.17, 0]} c="#ef6a4a" seg={6} />
      <Cyl a={[0.018, 0.002, 0.04]} position={[0, 0.02, 0]} c="#33201a" seg={8} />
      <Ball s={0.02} position={[0, 0.305, 0]} c="#d6338a" />
    </group>
  )
}

/** Origin: grip on the handle. Opens upward. */
export function Umbrella({ lift = 0 }: { lift?: number }) {
  const rim: [number, number][] = [[0.001, 0.98], [0.16, 0.96], [0.34, 0.89], [0.5, 0.78], [0.62, 0.64], [0.7, 0.5]]
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => (
        <Lathe key={i} position={[0, lift, 0]} pts={rim} seg={5} from={(i * Math.PI) / 4} len={Math.PI / 4} side={THREE.DoubleSide} c={i % 2 ? '#fff6d8' : '#2a7fb8'} />
      ))}
      <Cyl a={[0.014, 0.014, 1 + lift]} position={[0, 0.5 + lift / 2, 0]} c="#6d4425" />
      <Ball s={0.03} position={[0, 1 + lift, 0]} c="#6d4425" />
      <Tube rad={0.022} c="#6d4425" pts={[[0, 0.02, 0], [0, -0.1, 0], [0.03, -0.16, 0], [0.09, -0.16, 0], [0.11, -0.1, 0]]} />
    </group>
  )
}

/** Origin: spine. Pages face -z. */
export function OpenBook() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, s * 0.35, 0]}>
          <Box a={[0.3, 0.4, 0.02]} position={[s * 0.15, 0, 0.02]} c="#d6338a" rad={0.012} />
          <Box a={[0.27, 0.36, 0.03]} position={[s * 0.14, 0, -0.002]} c="#fffdf3" rad={0.01} />
        </group>
      ))}
      <Txt text="QA" cap={0.1} depth={0.008} c="#fff6d8" position={[0.15, -0.04, 0.045]} rotation={[0, 0.35, 0]} />
    </group>
  )
}

/** A pink QA mug with a Vietnamese phin filter on top. It is pink from the start, tested or not. Origin: base. */
const PINK: Mix = { value: 1 }
export function Coffee() {
  return (
    <Tone mix={PINK}>
      <Lathe c="#ff6fae" r={0.3} side={THREE.DoubleSide} pts={[[0.001, 0], [0.095, 0], [0.108, 0.012], [0.124, 0.12], [0.128, 0.235], [0.118, 0.238], [0.112, 0.12], [0.001, 0.06]]} />
      <Torus a={[0.066, 0.017]} position={[0.142, 0.122, 0]} scale={[0.85, 1.1, 1]} c="#ff6fae" r={0.3} />
      <Txt text="QA" cap={0.105} depth={0.014} bevel={0.003} c="#ffffff" position={[0, 0.07, 0.114]} />
      <Cyl a={[0.142, 0.142, 0.014]} position={[0, 0.247, 0]} c="#e9eef2" m={0.6} r={0.28} />
      <Cyl a={[0.088, 0.082, 0.08]} position={[0, 0.294, 0]} c="#e9eef2" m={0.6} r={0.28} />
      <Cyl a={[0.096, 0.096, 0.013]} position={[0, 0.34, 0]} c="#e9eef2" m={0.6} r={0.28} />
      <Ball s={0.02} position={[0, 0.36, 0]} c="#ff6fae" />
    </Tone>
  )
}

/** A pastel pink water bottle with "shishi" printed around the front. Pink from the start. Origin: base. */
export function Bottle() {
  const R = 0.135
  const name = useMemo(() => {
    const g = textGeo('shishi', 0.08, 0.008, 0.002).clone(), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / R, r = R + p.getZ(i)
      p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r)
    }
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <Tone mix={PINK}>
      <Lathe c="#ffc2d9" r={0.45} pts={[[0.001, 0], [0.115, 0], [0.13, 0.018], [R, 0.05], [R, 0.4], [0.128, 0.44], [0.098, 0.475], [0.001, 0.48]]} />
      <Cyl a={[R + 0.002, R - 0.002, 0.035]} position={[0, 0.045, 0]} c="#ffffff" r={0.5} />
      <Cyl a={[0.1, 0.104, 0.075]} position={[0, 0.505, 0]} c="#ffffff" r={0.4} />
      <Cyl a={[0.104, 0.104, 0.014]} position={[0, 0.482, 0]} c="#ff8fb8" r={0.4} />
      <Torus a={[0.06, 0.014]} arc={Math.PI} position={[0, 0.54, 0]} c="#ff8fb8" r={0.4} />
      <mesh geometry={name} position={[0, 0.215, 0]}><Mat c="#e0357f" r={0.5} /></mesh>
    </Tone>
  )
}

export function Cube({ c }: { c: string }) {
  return <mesh><boxGeometry args={[1, 1, 1]} /><Mat c={c} /></mesh>
}
