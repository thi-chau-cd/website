'use client'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Ball, Box, Cyl, Mat, Torus, Tube, type V3 } from './kit'

const STEEL = '#ffffff', PAD = '#8f5426', WOOD = '#d9a566', GRIP = '#8a5530', FLUFF = '#fffaf0'
const L = 5.8, D = 1.45, TOP = 3.3, BED = 0.95
const X = L / 2 - 0.1, Z = D / 2 - 0.08

/** A coil spring between two points. */
function Spring({ a, b, turns = 22, r = 0.055 }: { a: V3; b: V3; turns?: number; r?: number }) {
  const key = JSON.stringify([a, b, turns, r])
  const geo = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
    const dir = B.clone().sub(A).normalize()
    const u = new THREE.Vector3(0, 0, 1).addScaledVector(dir, -dir.z).normalize(), v = dir.clone().cross(u)
    const pts: THREE.Vector3[] = [A]
    for (let i = 0; i <= turns * 8; i++) {
      const t = i / (turns * 8), w = t * turns * Math.PI * 2
      pts.push(A.clone().lerp(B, 0.08 + t * 0.84).addScaledVector(u, Math.cos(w) * r).addScaledVector(v, Math.sin(w) * r))
    }
    pts.push(B)
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 10, 0.017, 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return <mesh geometry={geo} castShadow><Mat c={STEEL} m={0.6} r={0.3} /></mesh>
}

/** Fluffy foot loop on the end of a spring. */
function Loop({ p }: { p: V3 }) {
  return <Torus a={[0.12, 0.042]} position={p} scale={[0.85, 1.6, 1]} rotation={[0, 0.5, 0]} c={FLUFF} r={1} />
}

/** The Pilates Cadillac, or trapeze table. Origin: floor under the middle of the bed. */
export function Cadillac({ still }: { still: boolean }) {
  const trapeze = useRef<THREE.Group>(null), roll = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    if (trapeze.current) trapeze.current.rotation.z = Math.sin(t * 1.3) * 0.07
    if (roll.current) roll.current.rotation.z = Math.sin(t * 1.1 + 1) * 0.05
  })
  return (
    <group>
      {/* Bed: wooden base, legs and a padded mat in two parts */}
      <Box a={[L, 0.2, D]} position={[0, BED - 0.22, 0]} c={WOOD} rad={0.04} />
      <Box a={[3.8, 0.17, D - 0.06]} position={[-0.96, BED - 0.04, 0]} c={PAD} rad={0.07} />
      <Box a={[1.8, 0.17, D - 0.06]} position={[1.9, BED - 0.04, 0]} c={PAD} rad={0.07} />
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} a={[0.16, 0.66, 0.16]} position={[x * (X - 0.08), 0.33, z * (Z - 0.06)]} c={WOOD} rad={0.03} />))}
      <Box a={[L - 0.4, 0.1, 0.09]} position={[0, 0.2, 0]} c={WOOD} rad={0.03} />
      {[-1, 1].map((x) => <Box key={x} a={[0.09, 0.1, D - 0.3]} position={[x * (X - 0.08), 0.2, 0]} c={WOOD} rad={0.03} />)}

      {/* Steel frame */}
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <group key={`${x}${z}`}>
          <Cyl a={[0.06, 0.06, TOP - BED + 0.2]} position={[x * X, (TOP + BED - 0.2) / 2, z * Z]} c={STEEL} m={0.6} r={0.3} />
          <Cyl a={[0.07, 0.07, 0.12]} position={[x * X, BED - 0.06, z * Z]} c={GRIP} />
          <Ball s={0.078} position={[x * X, TOP, z * Z]} c={STEEL} m={0.6} r={0.3} />
        </group>
      )))}
      {[-1, 1].map((z) => <Cyl key={z} a={[0.058, 0.058, X * 2]} position={[0, TOP, z * Z]} rotation={[0, 0, Math.PI / 2]} c={STEEL} m={0.6} r={0.3} />)}
      {[-X, -1.75, 1.6, X].map((x) => <Cyl key={x} a={[0.052, 0.052, Z * 2]} position={[x, TOP, 0]} rotation={[Math.PI / 2, 0, 0]} c={STEEL} m={0.6} r={0.3} />)}
      {[-X, X].map((x) => <Cyl key={x} a={[0.046, 0.046, Z * 2]} position={[x, 2.15, 0]} rotation={[Math.PI / 2, 0, 0]} c={STEEL} m={0.6} r={0.3} />)}
      {[-1.75, 1.6].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} a={[0.16, 0.14, 0.13]} position={[x, TOP, z * Z]} c={GRIP} rad={0.03} />))}

      {/* Trapeze, hanging from the sliding bar */}
      <group ref={trapeze} position={[-1.75, TOP, 0]}>
        {[-0.42, 0.42].map((z) => <Tube key={z} rad={0.026} c={FLUFF} pts={[[0, 0, z], [0, -0.5, z], [0, -1.0, z]]} />)}
        <Cyl a={[0.036, 0.036, 1.02]} position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} c={GRIP} />
        {[-0.51, 0.51].map((z) => <Ball key={z} s={0.05} position={[0, -1.02, z]} c={STEEL} />)}
      </group>
      {/* Roll-down bar on springs */}
      <group ref={roll} position={[1.6, TOP, 0]}>
        {[-0.42, 0.42].map((z) => <Spring key={z} a={[0, -0.04, z]} b={[0.05, -1.2, z]} />)}
        <Cyl a={[0.04, 0.04, 1.02]} position={[0.05, -1.24, 0]} rotation={[Math.PI / 2, 0, 0]} c={GRIP} />
      </group>
      {/* Leg springs with fluffy loops */}
      {[-0.36, 0.36].map((z) => (
        <group key={z}>
          <Spring a={[-X, 2.15, z]} b={[-X + 0.42, 1.32, z]} turns={16} />
          <Loop p={[-X + 0.47, 1.2, z]} />
        </group>
      ))}
      {/* Push-through bar */}
      <Tube rad={0.044} c={STEEL} m={0.6} r={0.3} pts={[[X, 2.15, -0.5], [X - 0.3, 1.86, -0.5], [X - 0.52, 1.62, -0.45], [X - 0.56, 1.58, -0.3], [X - 0.56, 1.58, 0.3], [X - 0.52, 1.62, 0.45], [X - 0.3, 1.86, 0.5], [X, 2.15, 0.5]]} />
      <Cyl a={[0.05, 0.05, 0.5]} position={[X - 0.56, 1.58, 0]} rotation={[Math.PI / 2, 0, 0]} c={GRIP} />
    </group>
  )
}
