'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { Mat } from './kit'

const { smoothstep, lerp } = THREE.MathUtils
/** Rough, but the same every time. */
const chance = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) }

/** `rx`, `rz`: half the size of the flat top. `cliff`: the left side drops straight down instead of sloping. */
type Shape = { rx: number; rz?: number; deep?: number; slope?: number; cliff?: boolean; seed?: number }
export const SLOPE = 0.5
const SIDES = 26

function build({ rx, rz = rx, deep = 8, slope = SLOPE, cliff = false, seed = 1 }: Shape) {
  const at = (i: number, d: number, k: number, out: number) => {
    const n = i % SIDES, a = (n / SIDES) * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a)
    const wall = cliff ? smoothstep(-cos, 0.15, 0.6) : 0
    const rough = (chance(n, k, seed) - 0.5) * Math.min(d * 0.5, 0.3) * (sin > 0.5 ? 0.45 : 1) * (1 - wall * 0.6)
    const spread = lerp(slope * d, -0.2 * smoothstep(d, 0.15, 0.9) + 0.55 * Math.max(d - 2.7, 0), wall) + rough + out
    return new THREE.Vector3(cos * (rx + spread), -d, sin * (rz + spread))
  }
  const sheet = (rows: THREE.Vector3[][]) => {
    const pos: number[] = []
    const tri = (...v: THREE.Vector3[]) => v.forEach((p) => pos.push(p.x, p.y, p.z))
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < SIDES; i++) {
      const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i], d = rows[j + 1][i + 1]
      if ((i + j) % 2) tri(a, b, c, b, d, c); else tri(a, b, d, a, d, c)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals() // every face keeps its own normal, so the rock looks cut
    return g
  }
  const ring = (f: (i: number) => THREE.Vector3) => Array.from({ length: SIDES + 1 }, (_, i) => f(i))
  const rock = [0.16, 0.55, 1.1, 1.8, 2.5, 3.3, 4.3, 5.6, 8].filter((d) => d < deep).concat(deep).map((d, k) => ring((i) => at(i, d, k, k ? 0 : -0.04)))
  // Snow: a flat top with a soft edge, then tongues of different lengths.
  const tongue = (i: number) => { const n = i % SIDES; return (n % 2 ? 0.34 : 0.62) + chance(n, 9, seed) * 0.3 }
  const snow = [
    ring(() => new THREE.Vector3(0, 0, 0)),
    ring((i) => at(i, 0, 0, -0.07)), ring((i) => at(i, 0.07, 0, 0.035)),
    ring((i) => at(i, tongue(i) * 0.5, 0, 0.055)), ring((i) => at(i, tongue(i), 1, 0.02)), ring((i) => at(i, tongue(i) + 0.03, 1, -0.08)),
  ]
  return { rock: sheet(rock), snow: sheet(snow) }
}
export function Mountain({ c, snow = '#fff6df', ...shape }: Shape & { c: string; snow?: string }) {
  const key = JSON.stringify(shape)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => build(shape), [key])
  return (
    <>
      <mesh geometry={g.rock} castShadow receiveShadow><Mat c={c} r={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.snow} castShadow receiveShadow><Mat c={snow} r={0.85} side={THREE.DoubleSide} /></mesh>
    </>
  )
}
