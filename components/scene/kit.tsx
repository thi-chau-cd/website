'use client'
import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import anton from '@/lib/anton.json'

export type V3 = [number, number, number]

/* ---- Tone: untested things are pale yellow and sky blue, tested things get their colour ---- */
const DARK = new THREE.Color('#3f88bd')
const MID = new THREE.Color('#93cdee')
const LIGHT = new THREE.Color('#fff1c4')
export function mono(color: string) {
  const c = new THREE.Color(color)
  const l = Math.sqrt(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b)
  return l < 0.55 ? DARK.clone().lerp(MID, l / 0.55) : MID.clone().lerp(LIGHT, ((l - 0.55) / 0.45) ** 1.7)
}
export type Mix = { value: number }
const FULL: Mix = { value: 1 }
export const ToneCtx = createContext<Mix>(FULL)

type MatProps = { c: string; r?: number; m?: number; glow?: string; glowK?: number; side?: THREE.Side; flat?: boolean }
export function Mat({ c, r = 0.62, m = 0, glow, glowK = 1, side, flat }: MatProps) {
  const mix = useContext(ToneCtx)
  const ref = useRef<THREE.MeshStandardMaterial>(null)
  const last = useRef(-1)
  const [real, tone] = useMemo(() => [new THREE.Color(c), mono(c)], [c])
  useFrame(() => {
    if (!ref.current || last.current === mix.value) return
    last.current = mix.value
    ref.current.color.lerpColors(tone, real, mix.value)
    ref.current.metalness = m * mix.value
    ref.current.emissiveIntensity = glow ? glowK * mix.value : 0
  })
  return (
    <meshStandardMaterial
      ref={ref} color={mix.value > 0.5 ? real : tone} roughness={r}
      emissive={glow ?? '#000'} emissiveIntensity={0} side={side} flatShading={flat}
    />
  )
}

/* ---- Small shape helpers ---- */
type G = Omit<ThreeElements['mesh'], 'args'> & MatProps
const split = ({ c, r, m, glow, glowK, side, flat, ...mesh }: G) => ({ mat: { c, r, m, glow, glowK, side, flat }, mesh })

export function Cyl({ a, seg = 32, open, ...p }: G & { a: [number, number, number]; seg?: number; open?: boolean }) {
  const { mat, mesh } = split(p)
  return <mesh castShadow receiveShadow {...mesh}><cylinderGeometry args={[a[0], a[1], a[2], seg, 1, open]} /><Mat {...mat} /></mesh>
}
export function Ball({ s, ...p }: G & { s: number | V3 }) {
  const { mat, mesh } = split(p)
  const k = typeof s === 'number' ? ([s, s, s] as V3) : s
  return <mesh castShadow receiveShadow scale={k} {...mesh}><sphereGeometry args={[1, 32, 24]} /><Mat {...mat} /></mesh>
}
const boxCache = new Map<string, THREE.BufferGeometry>()
function roundBox(w: number, h: number, d: number, r: number) {
  const key = [w, h, d, r].join()
  let g = boxCache.get(key)
  if (!g) {
    const rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    const b = Math.min(rr, d / 2 - 1e-4)
    const s = new THREE.Shape()
    const x = w / 2 - b, y = h / 2 - b, q = Math.max(rr - b, 0.0001)
    s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false)
    s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2, false)
    s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false)
    s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false)
    g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - b * 2, 0.0001), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 6 })
    g.translate(0, 0, -(d - b * 2) / 2)
    boxCache.set(key, g)
  }
  return g
}
export function Box({ a, rad = 0.03, ...p }: G & { a: V3; rad?: number }) {
  const { mat, mesh } = split(p)
  return <mesh castShadow receiveShadow geometry={roundBox(a[0], a[1], a[2], rad)} {...mesh}><Mat {...mat} /></mesh>
}
export function Torus({ a, arc = Math.PI * 2, ...p }: G & { a: [number, number]; arc?: number }) {
  const { mat, mesh } = split(p)
  return <mesh castShadow {...mesh}><torusGeometry args={[a[0], a[1], 12, 48, arc]} /><Mat {...mat} /></mesh>
}
export function Lathe({ pts, seg = 40, from = 0, len = Math.PI * 2, ...p }: G & { pts: [number, number][]; seg?: number; from?: number; len?: number }) {
  const { mat, mesh } = split(p)
  const key = JSON.stringify([pts, seg, from, len])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, from, len), [key])
  return <mesh castShadow receiveShadow geometry={g} {...mesh}><Mat {...mat} /></mesh>
}
export function Tube({ pts, rad, ...p }: G & { pts: V3[]; rad: number }) {
  const { mat, mesh } = split(p)
  const key = JSON.stringify([pts, rad])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 32, rad, 10), [key])
  return <mesh castShadow geometry={g} {...mesh}><Mat {...mat} /></mesh>
}

/* ---- 3D lettering, sized by capital height ---- */
const font = new FontLoader().parse(anton as never)
const CAP = anton.capHeight / anton.resolution
const textCache = new Map<string, THREE.BufferGeometry>()
export function textGeo(text: string, cap: number, depth: number, bevel = 0) {
  const key = [text, cap, depth, bevel].join('|')
  let g = textCache.get(key)
  if (!g) {
    g = new TextGeometry(text, {
      font, size: cap / CAP, depth, curveSegments: 8, bevelEnabled: bevel > 0,
      bevelSize: bevel * 0.6, bevelThickness: bevel, bevelSegments: 5,
    })
    g.computeBoundingBox()
    const b = g.boundingBox!
    g.translate(-(b.min.x + b.max.x) / 2, 0, 0)
    textCache.set(key, g)
  }
  return g
}
export function Txt({ text, cap, depth = 0.01, bevel = 0, ...p }: G & { text: string; cap: number; depth?: number; bevel?: number }) {
  const { mat, mesh } = split(p)
  return <mesh castShadow={depth > 0.05} receiveShadow geometry={textGeo(text, cap, depth, bevel)} {...mesh}><Mat {...mat} /></mesh>
}

export function Tone({ mix, children }: { mix: Mix; children: ReactNode }) {
  return <ToneCtx.Provider value={mix}>{children}</ToneCtx.Provider>
}
export const damp = THREE.MathUtils.damp
