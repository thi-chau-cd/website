'use client'
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { Character } from './Character'
import { Cloud } from './Cloud'
import { CATCH, moves, shot, YEARS } from './clipMoves'
import { WIDE } from './items'
import { Box, Tone, Txt, type Mix } from './kit'

/** Shared with the page: the second shown now, and whether it is running. */
export type Reel = { t: number; playing: boolean }
type Props = { reel: RefObject<Reel>; onTick: (t: number) => void; onReady?: () => void; capture?: boolean }

/** Moves time on, and frames the shot. It comes first in the scene, so everything else sees the same second. */
function Director({ reel, onTick, tones }: Props & { tones: Mix[] }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const { camera, size } = useThree()
  useFrame((_, dt) => {
    const r = reel.current
    if (r.playing) r.t += Math.min(dt, 0.1)
    onTick(r.t)
    YEARS.forEach((y, i) => { tones[i].value = i ? THREE.MathUtils.smoothstep(r.t, y.at, y.at + 0.35) : 1 })
    const cam = camera as THREE.PerspectiveCamera, s = shot(r.t), tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const d = Math.max(s.h / 2 / tan, 4.9 / 2 / tan / (size.width / size.height))
    cam.position.set(s.x + Math.sin(-0.1) * d, s.y + Math.sin(0.13) * d, Math.cos(0.16) * d)
    cam.lookAt(s.x, s.y, 0)
    if (sun.current) { sun.current.position.set(s.x - 4, s.y + 8, 7); sun.current.target.position.set(s.x, s.y, 0); sun.current.target.updateMatrixWorld() }
  })
  return (
    <directionalLight ref={sun} intensity={2.3} color="#fffdf8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.025} shadow-radius={5}
      shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={26} />
  )
}

/** A tall block for each year. It gets its colour once she has made it. */
function Year({ y, mix }: { y: (typeof YEARS)[number]; mix: Mix }) {
  return (
    <group position={[y.x, y.top, 0]}>
      <Tone mix={mix}>
        <Box a={[y.w - 0.16, 7, 2]} position={[0, -3.6, 0]} rad={0.1} c={y.c} r={0.75} />
        <Box a={[y.w, 0.26, 2.16]} position={[0, -0.13, 0]} rad={0.11} c="#fff1c4" r={0.75} />
      </Tone>
      <Txt text={y.name} cap={0.72} depth={0.1} bevel={0.02} position={[0, -1.28, 1]} c="#c01f6c" r={0.5} />
    </group>
  )
}

/* Little pieces that fly up when she lands, crumbs when she catches the ledge, and confetti at the end */
const EVENTS = [
  ...YEARS.slice(1, 3).map((y) => ({ at: y.at, x: y.x, y: y.top + 0.1, n: 22, up: 3.4, out: 2.1, g: 7, life: 1.3 })),
  { at: CATCH, x: YEARS[3].x - 1.6, y: YEARS[3].top, n: 10, up: 0.8, out: 0.7, g: 7, life: 1.4 },
  { at: 16.4, x: YEARS[3].x, y: YEARS[3].top + 0.4, n: 60, up: 6.4, out: 3, g: 5.5, life: 2.6 },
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
    if (!m.instanceColor) { const c = new THREE.Color(); PIECES.forEach((p, i) => m.setColorAt(i, c.set(p.k === 2 ? '#fff1c4' : COLOURS[i % COLOURS.length]))) }
    PIECES.forEach((p, j) => {
      const s = reel.current.t - p.at, a = chance(p.i) * Math.PI * 2, r = 0.35 + chance(p.i + 50) * 0.65, f = 0.5 + chance(p.i + 99) * 0.5
      const on = s > 0 && s < p.life
      o.position.set(p.x + Math.sin(a) * p.out * r * s, p.y + p.up * f * s - (p.g * s * s) / 2, 0.5 + Math.cos(a) * p.out * r * s * 0.6)
      o.rotation.set(s * 5 + p.i, s * 4 + p.i, p.i)
      const k = on ? Math.min(1, (p.life - s) * 4) : 0
      o.scale.set(0.1 * k, 0.1 * k, (p.k === 2 ? 0.1 : 0.02) * k)
      o.updateMatrix()
      m.setMatrixAt(j, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, PIECES.length]} frustumCulled={false}><boxGeometry /><meshStandardMaterial /></instancedMesh>
}

const SKY: [number, number, number, number][] = [[-3.5, 3.6, -5, 0.8], [2.2, 4.6, -6, 0.7], [6, 3.7, -5, 0.6], [9.6, 5.2, -6, 0.85], [15.5, 4.6, -5, 0.8], [16, 0.4, -6, 0.7]]
const SEA: [number, number, number, number][] = Array.from({ length: 15 }, (_, i) => [-5 + i * 1.6, -2.3 - (i % 3) * 0.25, i % 2 ? 1.5 : -2.4, 1.15 + (i % 4) * 0.12])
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
      {YEARS.map((y, i) => <Year key={y.name} y={y} mix={tones[i]} />)}
      <Character layout={WIDE} still={false} drive={() => moves(reel.current.t)} />
      <Pieces reel={reel} />
    </Canvas>
  )
}
