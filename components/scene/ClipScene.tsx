'use client'
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { Character } from './Character'
import { Cloud } from './Cloud'
import { Mountain, SLOPE } from './Mountain'
import { bugAt, FIREWORKS, moves, shot, SPLASH, YEARS } from './clipMoves'
import { Bug } from './props'
import { WIDE } from './items'
import { Tone, Txt, type Mix } from './kit'

/** Shared with the page: the second shown now, and whether it is running. */
export type Reel = { t: number; playing: boolean }
type Props = { reel: RefObject<Reel>; onTick: (t: number) => void; onReady?: () => void; capture?: boolean }

/** Moves time on, and frames the shot. It comes first in the scene, so everything else sees the same second. */
function Director({ reel, onTick, capture, tones }: Props & { tones: Mix[] }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const { camera, size } = useThree()
  useFrame((_, dt) => {
    const r = reel.current
    if (r.playing) r.t += Math.min(dt, 0.1)
    onTick(r.t)
    YEARS.forEach((y, i) => { tones[i].value = i ? THREE.MathUtils.smoothstep(r.t, y.at, y.at + 0.35) : 1 })
    const cam = camera as THREE.PerspectiveCamera, s = shot(r.t), tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    if (!capture) { s.h *= 1.14; s.y -= s.h * 0.07 } // on the page, the buttons need room below
    const d = Math.max(s.h / 2 / tan, s.w / 2 / tan / (size.width / size.height))
    cam.position.set(s.x + Math.sin(-0.1) * d, s.y + Math.sin(0.13) * d, Math.cos(0.16) * d)
    cam.lookAt(s.x, s.y, 0)
    if (sun.current) { sun.current.position.set(s.x - 4, s.y + 8, 7); sun.current.target.position.set(s.x, s.y, 0); sun.current.target.updateMatrixWorld() }
  })
  return (
    <directionalLight ref={sun} intensity={2.3} color="#fffdf8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.025} shadow-radius={5}
      shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={26} />
  )
}

/** A snowy mountain for each year. The rock gets its colour once she has made it to the top. */
function Year({ y, i, mix }: { y: (typeof YEARS)[number]; i: number; mix: Mix }) {
  const rz = 1.05, down = 1.3
  return (
    <group position={[y.x, y.top, 0]}>
      <Tone mix={mix}><Mountain rx={y.w / 2} rz={rz} c={y.c} cliff={i === 3} seed={i + 1} />
        {/* The summit itself, behind her ledge */}
        {i === 3 && <group position={[1.35, 0.95, -1.75]}><Mountain rx={0.1} slope={0.62} c={y.c} seed={9} /></group>}
      </Tone>
      <Txt text={y.name} cap={0.72} depth={0.34} bevel={0.02} position={[0, -down, rz + SLOPE * down - 0.2]} rotation={[-0.32, 0, 0]} c="#c01f6c" r={0.5} />
    </group>
  )
}
/** Pale peaks far behind: x, height of the top, slope. */
const RANGE: [number, number, number][] = [[-7, 1.6, 0.75], [-2.6, 2.6, 0.7], [1.8, 1.5, 0.8], [5.4, 3.0, 0.7], [9.4, 2.1, 0.8], [13.2, 3.9, 0.65], [17.6, 2.8, 0.75], [22, 3.6, 0.7]]
const FAR: Mix = { value: 1 }
function Range() {
  return <Tone mix={FAR}>{RANGE.map(([x, top, slope], i) => <group key={x} position={[x, top, -9]} scale={1.25}><Mountain rx={0.12} slope={slope} deep={7} seed={i + 20} c="#c3e3f5" snow="#eef7f6" /></group>)}</Tone>
}

/* Little pieces that fly up when she lands, puffs of cloud where the bugs drop in, and fireworks at the end */
const EVENTS = [
  ...YEARS.slice(1, 3).map((y) => ({ at: y.at, x: y.x, y: y.top + 0.1, n: 22, up: 3.4, out: 2.1, g: 7, life: 1.3 })),
  ...SPLASH.map((s) => ({ ...s, y: -2, n: 9, up: 2.4, out: 1, g: 6, life: 0.9 })),
  ...FIREWORKS.map((f) => ({ ...f, n: 64, up: 0, out: 0, g: 0, life: 1.5 })),
]
const PIECES = EVENTS.flatMap((e, k) => Array.from({ length: e.n }, (_, i) => ({ ...e, k, i })))
/** Scattered, but the same every time. */
const chance = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s) }
const COLOURS = ['#d6338a', '#ffc933', '#2f86ff', '#2a9d8f', '#ef6a4a']
function Pieces({ reel }: { reel: RefObject<Reel> }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    const m = mesh.current
    if (!m) return
    if (!m.instanceColor) { const c = new THREE.Color(); PIECES.forEach((p, i) => m.setColorAt(i, c.set(p.k >= 2 && p.k < 5 ? '#fff1c4' : COLOURS[(p.k < 2 ? i : p.k + (p.i % 2)) % COLOURS.length]))) }
    PIECES.forEach((p, j) => {
      const s = reel.current.t - p.at, a = chance(p.i) * Math.PI * 2, r = 0.35 + chance(p.i + 50) * 0.65, f = 0.5 + chance(p.i + 99) * 0.5
      const on = s > 0 && s < p.life
      o.position.set(p.x + Math.sin(a) * p.out * r * s, p.y + p.up * f * s - (p.g * s * s) / 2, 0.5 + Math.cos(a) * p.out * r * s * 0.6)
      if (!p.up) { // a firework: round, quick at first, then hanging and sinking
        const far = (1 - Math.exp(-3.2 * s)) * (p.i % 2 ? 1.05 : 0.62) * (0.72 + 0.28 * chance(p.i + 7)), turn = (p.i / p.n + chance(p.i) * 0.02) * Math.PI * 2
        o.position.set(p.x + Math.cos(turn) * far, p.y + Math.sin(turn) * far - 0.22 * s * s, -1.9)
      }
      o.rotation.set(s * 5 + p.i, s * 4 + p.i, p.i)
      const k = on ? Math.min(1, (p.life - s) * 4) : 0
      const box = p.k >= 2 && p.k < 5 ? 0.16 : p.up ? 0.1 : 0.065
      o.scale.set(box * k, box * k, (p.k < 2 ? 0.02 : box) * k)
      o.updateMatrix()
      m.setMatrixAt(j, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, PIECES.length]} frustumCulled={false}><boxGeometry /><meshStandardMaterial /></instancedMesh>
}

/** They go first, and it does not go well. */
function Bugs({ reel }: { reel: RefObject<Reel> }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => g.current?.children.forEach((c, i) => {
    const { on, p, turn } = bugAt(i, reel.current.t)
    c.visible = on
    c.position.set(p[0], p[1] + 0.16, p[2])
    c.rotation.set(0, Math.PI / 2, turn, 'ZYX')
  }))
  return <group ref={g}>{['#d6338a', '#ef6a4a', '#2f86ff'].map((c) => <group key={c} scale={1.7}><Bug color={c} /></group>)}</group>
}

const SKY: [number, number, number, number][] = [[-3.5, 3.6, -5, 0.8], [2.2, 4.6, -6, 0.7], [6, 3.7, -5, 0.6], [9.6, 5.2, -6, 0.85], [15.5, 4.6, -5, 0.8], [16, 0.4, -6, 0.7]]
const SEA: [number, number, number, number][] = Array.from({ length: 15 }, (_, i) => [-5 + i * 1.6, (i % 2 ? -3.3 : -2.3) - (i % 3) * 0.25, i % 2 ? 3.4 : -2.4, 1.15 + (i % 4) * 0.12])
function Sky({ reel }: { reel: RefObject<Reel> }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => { g.current?.children.forEach((c, i) => { c.position.x = [...SKY, ...SEA][i][0] + Math.sin(reel.current.t * 0.3 + i * 2) * 0.25 }) })
  return <group ref={g}>{[...SKY, ...SEA].map(([x, y, z, s], i) => <Cloud key={i} position={[x, y, z]} scale={s} />)}</group>
}

export default function ClipScene(props: Props) {
  const { reel, onReady, capture } = props
  const tones = useMemo<Mix[]>(() => YEARS.map(() => ({ value: 0 })), [])
  return (
    <Canvas shadows="percentage" dpr={capture ? 1 : [1, 1.75]} frameloop={capture ? 'demand' : 'always'} camera={{ fov: 26, near: 1, far: 80, position: [0, 2, 14] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92 }}
      onCreated={() => requestAnimationFrame(() => onReady?.())} aria-hidden="true">
      <Director {...props} tones={tones} />
      <hemisphereLight args={['#ffffff', '#fbe6e4', 1]} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#dcdfe2']} />
        <Lightformer intensity={3} position={[0, 6, 3]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer intensity={2} position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color="#f0f9ff" />
      </Environment>
      <Sky reel={reel} />
      <Range />
      {YEARS.map((y, i) => <Year key={y.name} y={y} i={i} mix={tones[i]} />)}
      <Character gym layout={WIDE} still={false} drive={() => moves(reel.current.t)} />
      <Bugs reel={reel} />
      <Pieces reel={reel} />
    </Canvas>
  )
}
