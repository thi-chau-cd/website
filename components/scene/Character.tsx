'use client'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { lines, type Action, type ItemId } from '@/lib/content'
import { isTet } from '@/lib/season'
import { useStore } from '@/lib/store'
import { AoDaiCuff, AoDaiLeg, AoDaiTop, hang, onAoDai, Panels, panels, RED } from './AoDai'
import { GymLeg, GymTop, LEGGING } from './Gym'
import { calm, drawFace, Head, SKIN, type Face } from './head'
import { actor, chair, HELD, PODIUM, route, seat, SIZE, type Layout, type Spot } from './items'
import { Ball, Box, Cyl, damp, Lathe, Torus, Mat, Tube, type V3 } from './kit'
import { Clipboard, Coffee, Laptop, Megaphone, OpenBook, Pencil, Shield, SprayCan } from './props'

const BLACK = '#29282d', CREAM = '#fff1c4', SHOE = '#f26a9c'
const HIP = 0.6
const UPPER = 0.35, FORE = 0.33
const SHOULDER = { l: new THREE.Vector3(0.27, 0.56, 0), r: new THREE.Vector3(-0.27, 0.56, 0) }
const DOWN = new THREE.Vector3(0, -1, 0)

type Prop = 'laptop' | 'spray' | 'megaphone' | 'clipboard' | 'shield' | 'book' | 'coffee' | 'steth'
export type Pose = {
  l: V3; r: V3            // hand targets, in torso space (r = her right, screen left)
  head: V3                // pitch, yaw, roll
  lean: V3
  drop: number            // crouch
  hop: number
  stomp: number
  legs?: number           // both legs swung forward from the hip
  face: Partial<Face>
  prop: Prop | null
  at?: V3; rot?: V3       // where the prop sits, in torso space
}

/** A frame of scripted movement, for the clip: it replaces the store and the walking around. */
export type Drive = {
  pose: Pose
  hips: V3                // in the world
  yaw: number; pitch: number; roll: number
  legs: [number, number]  // left and right, forward from the hip
  squash: number
  grabL: V3 | null; grabR: V3 | null // points in the world her hands hold on to
  holdL: number; holdR: number       // how firmly, 0..1
  say: boolean
}

const S = Math.sin
const rest: Pose = { l: [0.42, 0.02, 0.1], r: [-0.42, 0.02, 0.1], head: [0, 0, 0], lean: [0, 0, 0], drop: 0, hop: 0, stomp: 0, face: {}, prop: null }

/** Fists on the keyboard: two hits per turn of the sine. */
const SMASH = 8.5
const smashing = (line: number) => line === 2 || line === 5 || line === 6

/** One function per action: seconds since it began -> what the body does. */
function pose(a: Action, t: number, line: number): Pose {
  switch (a) {
    case 'wave':
      return { ...rest, l: [0.4, 0.1, 0.12], r: [-0.55 + S(t * 9) * 0.09, 0.86, 0.36], head: [0, 0, S(t * 2.2) * 0.07], hop: Math.abs(S(t * 4.5)) * 0.03,
        face: { mouth: 'grin', brow: 0.4 } }
    case 'work':
      return { ...rest, l: [0.22, 0.2, 0.36], r: [-0.1 + S(t * 13) * 0.05, 0.3 + Math.abs(S(t * 17)) * 0.035, 0.32], head: [0.2, 0.05 + S(t * 0.9) * 0.05, 0.03],
        face: { lookY: -0.8, mouth: t % 5 > 3.6 ? 'grin' : 'smile' }, prop: 'laptop', at: [0.02, 0.23, 0.6], rot: [0.12, 0.12, 0] }
    case 'coffee': {
      const sip = t % 4 > 1.6 && t % 4 < 3.2
      return { ...rest, r: sip ? [-0.14, 0.82, 0.6] : [-0.24, 0.32, 0.5], l: [0.4, 0.04, 0.14], head: sip ? [-0.12, 0, 0] : [0.04, 0.08, 0.05],
        face: { open: sip ? 0 : 1, mouth: sip ? 'flat' : 'smile', red: sip ? 0.5 : 0 }, prop: 'coffee' }
    }
    case 'yawn': {
      const k = THREE.MathUtils.smoothstep(t % 4.2, 0.3, 1.3) * (1 - THREE.MathUtils.smoothstep(t % 4.2, 2.9, 3.6))
      return { ...rest, r: [-0.22 - 0.16 * (1 - k), 0.05 + k * 0.72, 0.12 + k * 0.5], l: [0.44 + k * 0.24, 0.05 + k * 0.72, 0.1 + k * 0.28], head: [-0.24 * k, 0, 0.1 * k], lean: [-0.08 * k, 0, 0.04 * k],
        face: { open: k > 0.3 ? 0 : 0.45, mouth: k > 0.1 ? 'open' : 'flat', size: k, brow: 0.7 * k }, prop: null }
    }
    case 'angry':
      return { ...rest, l: [0.36, 0.12, 0.1], r: [-0.36, 0.12, 0.1], head: [0.1, S(t * 14) * 0.05, 0], lean: [0.07, 0, 0], stomp: Math.max(0, S(t * 8)),
        face: { brow: -1, mouth: t % 2 > 1.1 ? 'open' : 'frown', size: 0.45, red: 1, open: 0.86 }, prop: null }
    case 'spray': {
      const push = t % 1.5 < 0.9 ? 1 : 0
      return { ...rest, r: [-0.34, 0.6 + S(t * 3) * 0.03, 0.5 + push * 0.05], l: [0.38, 0.14, 0.1], head: [-0.08, -0.22, 0.04], lean: [0.02, -0.12, 0],
        face: { brow: -0.7, mouth: 'grin', open: 0.8, lookX: -0.8, lookY: 0.6 }, prop: 'spray' }
    }
    case 'steth':
      return { ...rest, r: [-0.15 + S(t * 1.6) * 0.12, 0.42 + S(t * 1.1) * 0.12, 0.6], l: [0.38, 0.12, 0.16], head: [0.05, 0, 0.16], lean: [0.1, 0, 0],
        face: { open: t % 3 > 1.4 ? 0 : 0.9, mouth: 'flat', brow: 0.4 }, prop: 'steth' }
    case 'checklist':
      return { ...rest, l: [0.24, 0.16, 0.42], r: [-0.02 + S(t * 11) * 0.04, 0.34 - ((t * 0.12) % 0.2), 0.5], head: [0.2, 0.08, 0.05],
        face: { lookY: -0.9, mouth: t % 3.2 > 2.6 ? 'grin' : 'flat' }, prop: 'clipboard', at: [0.13, 0.27, 0.5], rot: [0.75, Math.PI - 0.25, 0] }
    case 'shield': {
      // Braced behind the shield, nudged back a little by every hit.
      const hit = Math.exp(-((t * 2.4) % 1) * 5)
      return { ...rest, l: [0.16, 0.36, 0.44 - hit * 0.05], r: [-0.16, 0.36, 0.44 - hit * 0.05], head: [0.02, S(t * 1.6) * 0.08, S(t * 1.8) * 0.05], lean: [0.05 - hit * 0.07, 0, 0], drop: 0.04,
        face: { mouth: 'grin', brow: -0.45, open: 0.92 }, prop: 'shield', at: [0, 0.3, 0.56 - hit * 0.05], rot: [-0.06, 0, S(t * 2) * 0.05] }
    }
    case 'shout': {
      const k = 0.5 + 0.5 * S(t * 10)
      return { ...rest, r: [-0.2, 0.74, 0.56], l: [0.66, 0.72 + S(t * 10) * 0.05, 0.38], head: [-0.05, -0.12, 0], lean: [-0.04, -0.1, 0], hop: k * 0.035,
        face: { mouth: 'open', size: 0.4 + k * 0.5, brow: -0.5, open: 0.9 }, prop: 'megaphone' }
    }
    case 'pilates': {
      // Roll down with the bar, then lift into a teaser: legs and back make a V.
      const up = 0.5 + 0.5 * S(t * 1.5 - 0.6)
      return { ...rest, l: [0.3, 0.5 + up * 0.06, 0.62], r: [-0.3, 0.5 + up * 0.06, 0.62], head: [0.3 - up * 0.2, -0.72, 0], lean: [-0.58 + up * 0.18, 0, 0],
        legs: Math.PI / 2 + 0.03 + up * 0.36, face: { mouth: up > 0.6 ? 'grin' : 'smile', open: up < 0.3 ? 0 : 1, brow: up * 0.4 } }
    }
    case 'rage': {
      // Seated at the laptop: type, shake a fist at someone, or hammer the keyboard.
      const sit = { ...rest, legs: 1.1, lean: [0.16, 0, 0] as V3 }
      const calmLine = line === 0 || line >= lines.rage.length - 1
      if (calmLine) return { ...sit, l: [0.15, 0.24 + Math.abs(S(t * 15)) * 0.04, 0.6], r: [-0.15, 0.24 + Math.abs(S(t * 13 + 1)) * 0.04, 0.6], head: [0.14, S(t * 1.1) * 0.06, 0], face: { lookY: -0.7, mouth: line ? 'smile' : 'flat', red: line ? 0.5 : 0 } }
      const w = S(t * SMASH), smash = smashing(line), a = Math.max(0, w), b = Math.max(0, -w)
      return { ...sit, l: smash ? [0.18 + a * 0.6, 0.2 + a * 0.85, 0.58 - a * 0.2] : [0.2, 0.22, 0.56],
        r: smash ? [-0.18 - b * 0.6, 0.2 + b * 0.85, 0.58 - b * 0.2] : [-0.66 + S(t * 13) * 0.07, 0.86, 0.42],
        lean: [smash ? 0.2 : 0.1, 0, 0], head: [smash ? 0.12 : 0, S(t * 12) * 0.06, S(t * 5) * 0.05], hop: smash ? Math.abs(w) * 0.03 : 0,
        face: { brow: -1, mouth: 'open', size: 0.45 + 0.4 * Math.abs(S(t * 7)), red: 1, open: 0.9 } }
    }
    case 'read':
      return { ...rest, l: [0.24, 0.24, 0.48], r: [-0.24, 0.24, 0.48], head: [0.2, S(t * 1.2) * 0.12, 0], face: { lookY: -0.8, lookX: S(t * 1.2), mouth: 'smile' }, prop: 'book', at: [0, 0.3, 0.52], rot: [0.45, 0, 0] }
    default:
      return { ...rest, l: [0.42, 0.02 + S(t * 1.6) * 0.01, 0.1], r: [-0.42, 0.02 + S(t * 1.6) * 0.01, 0.1], head: [S(t * 0.7) * 0.03, 0, S(t * 0.5) * 0.04] }
  }
}

/** Her place on the podium, or the spot beside the thing she is about to use. */
const USES: Partial<Record<Action, ItemId>> = { ...HELD, coffee: 'desk', read: 'books', steth: 'server', pilates: 'cadillac' }
function station(a: Action, selected: ItemId | null, L: Layout): { p: [number, number]; yaw: number } {
  if (a === 'rage') return { p: chair(L.desk).beside, yaw: L.desk.r ?? 0 }
  const id = a === 'wave' && selected === 'sign' ? 'sign' : USES[a]
  const [x, z, yaw]: Spot = id ? L.stand[id] : [...L.podium, 0]
  return { p: [x, z], yaw }
}

const E = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3()
function arm(sh: THREE.Vector3, hand: THREE.Vector3, side: number, up: THREE.Group, low: THREE.Group, reach = false) {
  D.subVectors(hand, sh)
  const stretch = reach ? THREE.MathUtils.clamp(D.length() / (UPPER + FORE - 0.002), 1, 2) : 1
  const d = THREE.MathUtils.clamp(D.length(), 0.08, (UPPER + FORE - 0.002) * stretch)
  D.normalize()
  // Holding on to something out of reach stretches the arm a little, as cartoons do.
  up.scale.y = low.scale.y = stretch
  low.children[low.children.length - 1].scale.y = 1 / stretch
  const a = (UPPER * UPPER - FORE * FORE) * stretch * stretch / (2 * d) + d / 2
  const h = Math.sqrt(Math.max((UPPER * stretch) ** 2 - a * a, 0))
  P.set(side, -0.75, -0.35).addScaledVector(D, -P.dot(D)).normalize()
  E.copy(sh).addScaledVector(D, a).addScaledVector(P, h)
  up.position.copy(sh)
  up.quaternion.setFromUnitVectors(DOWN, P.subVectors(E, sh).normalize())
  low.position.copy(E)
  D.multiplyScalar(d).add(sh) // reachable hand position
  low.quaternion.setFromUnitVectors(DOWN, P.subVectors(D, E).normalize())
}

function Hand({ s }: { s: number }) {
  return (
    <group position={[0, -FORE - 0.02, 0]}>
      <Ball s={[0.068, 0.075, 0.05]} c={SKIN} />
      {[-0.042, -0.014, 0.014, 0.042].map((x, i) => <Ball key={i} s={[0.018, 0.042, 0.02]} position={[x, -0.075 + Math.abs(x) * 0.25, 0.006]} c={SKIN} />)}
      <Ball s={[0.02, 0.04, 0.022]} position={[-s * 0.065, -0.012, 0.025]} rotation={[0, 0, -s * 0.7]} c={SKIN} />
    </group>
  )
}

function Leg({ s }: { s: number }) {
  return (
    <group>
      {/* Bare leg, with cream shorts under the skirt */}
      <Lathe c={SKIN} r={0.7} pts={[[0.001, -0.42], [0.062, -0.41], [0.076, -0.36], [0.092, -0.29], [0.09, -0.23], [0.104, -0.16], [0.118, -0.06], [0.001, 0.02]]} />
      <Lathe c={CREAM} r={0.9} pts={[[0.1, -0.185], [0.122, -0.19], [0.128, -0.17], [0.132, -0.04], [0.115, 0.05], [0.001, 0.07]]} />
      <Sneaker s={s} />
    </group>
  )
}
/** Pink sneakers; the origin is on the floor under the arch. */
function Sneaker({ s }: { s: number }) {
  return (
    <group position={[s * 0.012, -0.6, 0.03]} rotation={[0, s * 0.2, 0]} scale={1.2}>
      <Cyl a={[0.058, 0.052, 0.2]} position={[0, 0.2, -0.035]} c={SKIN} />
      <Cyl a={[0.077, 0.081, 0.04]} position={[0, 0.02, 0.015]} scale={[1, 1, 1.75]} c={CREAM} />
      <Cyl a={[0.0795, 0.0795, 0.009]} position={[0, 0.03, 0.015]} scale={[1, 1, 1.75]} c={SHOE} />
      <Ball s={[0.071, 0.062, 0.126]} position={[0, 0.05, 0.015]} c={SHOE} r={0.7} />
      <Ball s={[0.066, 0.075, 0.066]} position={[0, 0.082, -0.045]} c={SHOE} r={0.7} />
      <Torus a={[0.056, 0.014]} position={[0, 0.138, -0.038]} rotation={[Math.PI / 2 + 0.12, 0, 0]} c="#ffd3e2" />
      <Ball s={[0.057, 0.036, 0.05]} position={[0, 0.052, 0.1]} c={CREAM} r={0.6} />
      <Ball s={[0.03, 0.05, 0.022]} position={[0, 0.142, 0.028]} rotation={[-0.35, 0, 0]} c="#ffd3e2" />
      {[0, 1, 2].map((i) => <Tube key={i} rad={0.0065} c={CREAM} pts={[[-0.036, 0.121 - i * 0.012, 0.028 + i * 0.022], [0, 0.134 - i * 0.013, 0.036 + i * 0.023], [0.036, 0.121 - i * 0.012, 0.028 + i * 0.022]]} />)}
      {[-1, 1].map((x) => <Tube key={x} rad={0.0075} c={CREAM} pts={[[x * 0.066, 0.062, 0.05], [x * 0.071, 0.058, 0.005], [x * 0.066, 0.1, -0.05]]} />)}
    </group>
  )
}

/* Body outline: loose at the hem, closing at the neck. */
const KNIT: [number, number][] = [[0.25, -0.05], [0.29, -0.03], [0.31, 0.04], [0.31, 0.14], [0.298, 0.3], [0.275, 0.44], [0.222, 0.57], [0.13, 0.64]]
const knitAt = (y: number) => {
  const i = Math.max(KNIT.findIndex(([, b]) => b >= y), 1)
  const [r0, y0] = KNIT[i - 1], [r1, y1] = KNIT[i]
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
}
/** A point resting on the front of the shirt. */
const onKnit = (x: number, y: number, out = 0.012): V3 => [x, y, 0.82 * Math.sqrt(knitAt(y) ** 2 - x * x) + out]

/** Pink and white shirt stripes. */
function stripes(repeat: number) {
  const c = document.createElement('canvas')
  c.width = 32; c.height = 4
  const g = c.getContext('2d')!
  g.fillStyle = '#fff3f4'; g.fillRect(0, 0, 32, 4)
  g.fillStyle = '#f08fae'; g.fillRect(4, 0, 15, 4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, 1)
  t.anisotropy = 8
  return t
}
/** The black top: a shell over the shirt with a deep scooped neckline. */
const neckline = (deg: number) => 0.3 + 0.325 * THREE.MathUtils.smoothstep(Math.abs(deg), 4, 47)
function topGeo() {
  const U = 120, V = 24, pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= U; i++) {
    const deg = -180 + (360 * i) / U, a = THREE.MathUtils.degToRad(deg), hi = neckline(deg)
    for (let j = 0; j <= V; j++) {
      const y = -0.05 + (hi + 0.05) * (j / V), r = knitAt(y) + 0.014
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
/** One pointed collar wing, lying over the top. */
function collarGeo(s: number) {
  const q = (x: number, y: number, z: number) => new THREE.Vector3(x * s, y, z)
  const A = q(0.125, 0.665, 0.03), B = q(0.02, 0.575, 0.2), C = q(0.135, 0.41, 0.285), D = q(0.24, 0.565, 0.165)
  const N = 10, pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const u = i / N, w = j / N
    const p = A.clone().lerp(B, u).lerp(D.clone().lerp(C, u), w)
    const lift = 0.03 * Math.sin(Math.PI * w) + 0.012
    p.x += s * lift * 0.5; p.z += lift * 0.8; p.y += lift * 0.3
    pos.push(p.x, p.y, p.z); uv.push(u * 0.8, w)
    if (i < N && j < N) { const c = i * (N + 1) + j; idx.push(c, c + 1, c + N + 1, c + 1, c + N + 2, c + N + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Piping along the three open edges, so the collar reads against the shirt.
  const at = (i: number, j: number): V3 => { const k = (i * (N + 1) + j) * 3; return [pos[k], pos[k + 1], pos[k + 2]] }
  const line = (f: (k: number) => V3) => Array.from({ length: N + 1 }, (_, k) => f(k))
  return { g, front: line((k) => at(N, k)), outer: line((k) => at(k, N)) }
}
function Top() {
  const { body, collar, shirt, top, wings } = useMemo(() => ({
    body: stripes(30), collar: stripes(9), top: topGeo(), wings: [-1, 1].map(collarGeo),
    shirt: new THREE.LatheGeometry(KNIT.map(([x, y]) => new THREE.Vector2(x, y)), 64),
  }), [])
  const edge = useMemo(() => Array.from({ length: 25 }, (_, i): V3 => {
    const deg = -60 + 5 * i, a = THREE.MathUtils.degToRad(deg), y = neckline(deg), r = knitAt(y) + 0.014
    return [Math.sin(a) * r, y, Math.cos(a) * r]
  }), [])
  return (
    <>
      <group scale={[1, 1, 0.82]}>
        <mesh geometry={shirt} receiveShadow><meshStandardMaterial map={body} roughness={0.9} /></mesh>
        <mesh geometry={top} castShadow receiveShadow><Mat c={BLACK} r={0.85} side={THREE.DoubleSide} /></mesh>
        <Tube rad={0.011} c={BLACK} r={0.85} pts={edge} />
        <Torus a={[0.3, 0.014]} position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]} c={BLACK} r={0.85} />
      </group>
      {wings.map(({ g, front, outer }, i) => (
        <group key={i}>
          <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial map={collar} roughness={0.9} side={THREE.DoubleSide} /></mesh>
          <Tube rad={0.0085} c="#fff4f5" pts={front} />
          <Tube rad={0.0085} c="#fff4f5" pts={outer} />
          <Ball s={0.0085} position={front[front.length - 1]} c="#fff4f5" />
        </group>
      ))}
      <mesh position={[0, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.128, 0.024, 12, 40]} /><meshStandardMaterial color="#f7bccd" roughness={0.9} /></mesh>
      <Ball s={[0.012, 0.012, 0.006]} position={onKnit(0, 0.345, 0.004)} c="#fffdf6" />
    </>
  )
}
function Cuff({ s }: { s: number }) {
  const map = useMemo(() => stripes(12), [])
  return (
    <group position={[0, -FORE + 0.085, 0]}>
      <mesh castShadow receiveShadow><cylinderGeometry args={[0.094, 0.108, 0.13, 32, 1, true]} /><meshStandardMaterial map={map} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <Cyl a={[0.045, 0.045, 0.16]} position={[0, -0.02, 0]} c={SKIN} />
      <Ball s={0.014} position={[s * 0.07, -0.03, 0.08]} c="#d9708f" />
    </group>
  )
}

/** The short flared skirt. It is a closed shape, and it folds forward with her legs when she sits. */
const SK = { U: 72, V: 16, len: 0.275 }
function skirtGeo() {
  const { U, V } = SK, idx: number[] = []
  for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) {
    const c = j * (U + 1) + i, d = c + U + 1
    idx.push(c, d, c + 1, c + 1, d, d + 1) // the last strip closes the hem from below
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((V + 2) * (U + 1) * 3), 3))
  g.setIndex(idx)
  bendSkirt(g, 0)
  return g
}
function bendSkirt(g: THREE.BufferGeometry, bend: number) {
  const { U, V, len } = SK, p = g.attributes.position
  const sit = THREE.MathUtils.clamp(bend / 1.5, 0, 1)
  let y = 0.04, z = 0
  for (let j = 0; j <= V + 1; j++) {
    const v = Math.min(j / V, 1), a = bend * THREE.MathUtils.smoothstep(v, 0.05, 0.45)
    if (j > 0 && j <= V) { y -= Math.cos(a) * (len / V); z += Math.sin(a) * (len / V) }
    const lid = j > V
    const r = lid ? 0.001 : 0.25 + 0.127 * v ** 1.2 * (1 - 0.45 * sit)
    const depth = THREE.MathUtils.lerp(0.84, 0.52, sit * THREE.MathUtils.smoothstep(v, 0.1, 0.6))
    const inset = lid ? 0.03 : 0
    for (let i = 0; i <= U; i++) {
      const t = (i / U) * Math.PI * 2, rr = r * (1 + 0.035 * v * Math.cos(t * 9))
      const n = Math.cos(t) * rr * depth
      p.setXYZ(j * (U + 1) + i, Math.sin(t) * rr, y + Math.sin(a) * n + Math.cos(a) * inset, z + Math.cos(a) * n - Math.sin(a) * inset)
    }
  }
  p.needsUpdate = true
  g.computeVertexNormals()
  g.computeBoundingSphere()
}

/** Keeps the page's speech bubble beside her head. */
function BubbleAnchor({ show }: { show: { current: boolean } }) {
  const g = useRef<THREE.Group>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    const el = document.getElementById('bubble')
    if (!el || !g.current) return
    g.current.getWorldPosition(v).project(camera)
    // Stay clear of the open panel on wide screens.
    const panel = size.width >= 820 ? document.querySelector<HTMLElement>('.panel') : null
    const x = Math.min((v.x * 0.5 + 0.5) * size.width, (panel ? panel.offsetLeft : size.width) - el.offsetWidth - 12)
    const y = Math.max((0.5 - v.y * 0.5) * size.height, el.offsetHeight + 60)
    el.style.left = `${Math.max(x, 12)}px`
    el.style.top = `${y}px`
    el.dataset.on = String(show.current)
  })
  return <group ref={g} position={[0.62, 2.66, 0.3]} />
}

export function Character({ layout, still, drive, gym = false }: { layout: Layout; still: boolean; drive?: () => Drive; gym?: boolean }) {
  const root = useRef<THREE.Group>(null)
  const hips = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null)
  const upL = useRef<THREE.Group>(null), upR = useRef<THREE.Group>(null)
  const loL = useRef<THREE.Group>(null), loR = useRef<THREE.Group>(null)
  const props = useRef<Partial<Record<Prop | 'pencil', THREE.Group | null>>>({})
  // Until Tết is over she wears an áo dài; after that, her everyday clothes again.
  // For the clip she trains in gym clothes, whatever the date.
  const tet = useMemo(isTet, []) && !gym
  const skirt = useMemo(skirtGeo, [])
  const flaps = useMemo(panels, [])
  useEffect(() => () => { skirt.dispose(); flaps.forEach((f) => f.g.dispose()) }, [skirt, flaps])
  const onTop = tet || gym ? onAoDai : onKnit, sleeve = gym ? SKIN : tet ? RED : BLACK, matt = gym ? 0.7 : tet ? 0.55 : 0.95
  const slim = gym ? 0.84 : 1
  const hose = useRef<THREE.Mesh>(null)
  const rings = useRef<THREE.Group>(null)
  const steam = useRef<THREE.Group>(null)
  const speaking = useRef(false)

  const { ctx, texture } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    const ctx = canvas.getContext('2d')!
    drawFace(ctx, calm)
    return { ctx, texture }
  }, [])
  useEffect(() => () => texture.dispose(), [texture])

  const st = useRef({
    run: -1, t: 0, walk: 0, mount: 0, perch: null as Action | null, bend: 0, back: 0, from: new THREE.Vector3(), floor: PODIUM.h, yaw: 0, hit: 0, faceKey: '', blink: 2, prop: null as Prop | null, propK: 0, idleFor: 0,
    l: new THREE.Vector3(0.42, 0.02, 0.1), r: new THREE.Vector3(-0.42, 0.02, 0.1),
    head: new THREE.Vector3(), lean: new THREE.Vector3(), drop: 0, at: new THREE.Vector3(), rot: new THREE.Euler(),
  })

  /** Hangs the clothes on her legs. */
  const dress = () => {
    const s = st.current, a = -legL.current!.rotation.x, b = -legR.current!.rotation.x
    if (tet) {
      // The front panel rides on the leading leg, the back one on the trailing leg.
      const front = Math.max(a, b, 0), back = Math.min(a, b)
      if (Math.abs(front - s.bend) + Math.abs(back - s.back) > 0.004) {
        s.bend = front; s.back = back
        for (const f of flaps) hang(f.g, f.side, f.side > 0 ? front : back, THREE.MathUtils.clamp(back / 1.1, 0, 1))
      }
    } else {
      const bend = Math.max(0, Math.min(a, b))
      if (Math.abs(bend - s.bend) > 0.004) { s.bend = bend; bendSkirt(skirt, bend) }
    }
  }
  /** Redraws the face only when something visible changed. */
  const look = (f: Face) => {
    f.size = Math.round(f.size * 12) / 12
    f.lookX = Math.round(f.lookX * 6) / 6
    f.lookY = Math.round(f.lookY * 6) / 6
    const key = JSON.stringify(f)
    if (key !== st.current.faceKey) { st.current.faceKey = key; drawFace(ctx, f); texture.needsUpdate = true }
  }
  /** Puts her exactly where the script says. */
  const follow = ({ pose: p, ...d }: Drive) => {
    const o = root.current!, s = st.current, lift = HIP - p.drop
    speaking.current = d.say
    o.scale.set(1 / Math.sqrt(d.squash), d.squash, 1 / Math.sqrt(d.squash))
    o.rotation.set(d.pitch, d.yaw, d.roll, 'ZYX')
    // Turn around the hips, not the feet.
    P.set(0, lift * d.squash, 0).applyEuler(o.rotation)
    o.position.set(...d.hips).sub(P)
    hips.current!.position.y = lift
    torso.current!.rotation.set(...p.lean)
    head.current!.rotation.set(...p.head)
    legL.current!.rotation.x = -d.legs[0]; legR.current!.rotation.x = -d.legs[1]
    for (const l of [legL, legR]) { l.current!.parent!.position.y = lift; l.current!.scale.y = lift / HIP }
    dress()
    o.updateWorldMatrix(true, true)
    for (const [hand, rest, grab, hold] of [[s.l, p.l, d.grabL, d.holdL], [s.r, p.r, d.grabR, d.holdR]] as const) {
      hand.set(...rest)
      if (grab && hold) hand.lerp(torso.current!.worldToLocal(E.set(...grab)), hold)
    }
    arm(SHOULDER.l, s.l, 1, upL.current!, loL.current!, d.holdL > 0)
    arm(SHOULDER.r, s.r, -1, upR.current!, loR.current!, d.holdR > 0)
    look({ ...calm, ...p.face })
  }

  useFrame(({ pointer }, raw) => {
    const dt = Math.min(raw, 0.05)
    const s = st.current
    const g = useStore.getState()
    if (!root.current || !torso.current || !head.current || !hips.current) return
    if (drive) { follow(drive()); return }
    if (g.run !== s.run) { s.run = g.run; s.t = 0 }

    /* Walk to the spot first, then act. */
    const go = station(g.action, g.selected, layout)
    const { x: hx, z: hz } = root.current.position
    const via = still ? go.p : route(layout.desk, hx, hz, go.p, g.action === 'rage')
    const dx = via[0] - hx, dz = via[1] - hz
    const dist = Math.hypot(go.p[0] - hx, go.p[1] - hz), leg = Math.hypot(dx, dz)
    // She climbs onto the Cadillac or her chair first, and climbs down before going anywhere else.
    const sits = g.action === 'pilates' || g.action === 'rage'
    if (s.mount === 0) { s.from.copy(root.current.position); s.perch = sits ? g.action : null }
    const stay = sits && s.perch === g.action
    const pilates = s.perch === 'pilates' && stay
    const climb = s.mount > 0 || (sits && dist <= 0.04)
    if (climb) s.mount = still ? +stay : THREE.MathUtils.clamp(s.mount + (stay ? dt : -dt) / 0.75, 0, 1)
    const moving = climb && s.mount < 1
    const walking = !climb && dist > 0.04
    if (walking) {
      const step = Math.min(leg, (still ? 50 : 2.3) * dt)
      root.current.position.x += (dx / leg) * step
      root.current.position.z += (dz / leg) * step
      s.walk += dt * 11
    } else if (!moving) {
      s.t += dt
    }
    // Up on the podium, or down on the stage, with a little hop at the edge.
    const off = Math.hypot(root.current.position.x - layout.podium[0], root.current.position.z - layout.podium[1])
    const { x: rx, z: rz } = root.current.position
    const tier = layout.cadillac.p[1] // the raised step it stands on, wide layout only
    const ground = off < PODIUM.r + 0.08 ? PODIUM.h : tier && Math.hypot(rx / 4.35, (rz + 2) / 1.83) < 1 ? tier : 0
    if (!climb) s.floor = still ? ground : damp(s.floor, ground, 13, dt)
    root.current.position.y = s.floor
    actor.k = SIZE
    if (climb) {
      const to = s.perch === 'rage' ? chair(layout.desk) : seat(layout.cadillac), m = THREE.MathUtils.smoothstep(s.mount, 0, 1)
      actor.k = THREE.MathUtils.lerp(SIZE, to.k, m)
      root.current.position.set(
        THREE.MathUtils.lerp(s.from.x, to.x, m),
        THREE.MathUtils.lerp(s.from.y, to.y - (HIP - 0.14) * to.k, m) + S(m * Math.PI) * 0.12,
        THREE.MathUtils.lerp(s.from.z, to.z, m),
      )
    }
    root.current.scale.setScalar(actor.k)
    actor.x = root.current.position.x; actor.y = root.current.position.y; actor.z = root.current.position.z
    actor.arrived = !walking && !moving
    actor.pulling = pilates && s.mount === 1
    const beatNo = (s.t * SMASH) / Math.PI
    const hitting = g.action === 'rage' && s.mount === 1 && !still && smashing(g.line)
    actor.bang = hitting ? Math.exp(-(beatNo % 1) * 5) : 0
    if (hitting && Math.floor(beatNo) !== s.hit) { s.hit = Math.floor(beatNo); actor.hits++ }
    actor.held = !walking && s.t > 0.12 ? HELD[g.action] ?? null : null
    const wantYaw = walking ? Math.atan2(dx, dz) * 0.8 : go.yaw
    s.yaw = damp(s.yaw, wantYaw, 9, dt)
    root.current.rotation.y = s.yaw

    /* Lines and the random routine */
    const L = lines[g.action]
    speaking.current = !walking && !moving && L.length > 0 && s.t > 0.15
    const beat = g.action === 'shout' ? 1.5 : 2.6
    if (!walking && !moving && s.t > beat * (g.line + 1) && (g.action === 'shout' ? g.selected || g.line < 3 : g.line < L.length - 1)) g.nextLine()
    if (!g.selected && !still) {
      if (g.action === 'idle') { s.idleFor += dt; if (s.idleFor > 3.2) { s.idleFor = 0; g.playRandom() } }
      else if (s.t > Math.max(beat * L.length + 0.8, 5)) { s.idleFor = 0; g.play('idle') }
    }
    if (still && !g.selected && g.action !== 'idle' && s.t > 6) g.play('idle')

    const p: Pose = walking
      ? { ...rest, l: [0.42, 0.06, S(s.walk) * 0.22] as V3, r: [-0.42, 0.06, -S(s.walk) * 0.22] as V3, hop: Math.abs(S(s.walk)) * 0.04, face: { mouth: 'smile' as const } }
      : climb && !stay ? rest
      : pose(g.action, still ? 0.9 : s.t, g.line)

    /* Ease the body towards the pose */
    const k = g.action === 'rage' ? 20 : 11
    for (const [cur, tgt] of [[s.l, p.l], [s.r, p.r], [s.head, p.head], [s.lean, p.lean]] as const) {
      cur.x = damp(cur.x, tgt[0], k, dt); cur.y = damp(cur.y, tgt[1], k, dt); cur.z = damp(cur.z, tgt[2], k, dt)
    }
    s.drop = damp(s.drop, p.drop, 8, dt)
    const breathe = still ? 0 : S(performance.now() / 620) * 0.008
    hips.current.position.y = HIP - s.drop + p.hop
    torso.current.rotation.set(s.lean.x, s.lean.y, s.lean.z)
    torso.current.scale.set(1, 1 + breathe, 1 + breathe)
    const gaze = g.action === 'idle' && !walking && !still ? 1 : 0
    head.current.rotation.set(s.head.x - pointer.y * 0.12 * gaze, s.head.y + pointer.x * 0.35 * gaze, s.head.z)

    const legs = p.legs ? -p.legs * s.mount : 0
    const swing = walking ? S(s.walk) * 0.55 : 0
    if (legL.current && legR.current) {
      legL.current.rotation.x = damp(legL.current.rotation.x, legs - swing, 20, dt)
      legR.current.rotation.x = damp(legR.current.rotation.x, legs + swing - p.stomp * 0.35, 20, dt)
      legR.current.position.y = p.stomp * 0.09
      dress()
      legL.current.scale.y = legR.current.scale.y = (HIP - s.drop) / HIP
    }
    if (upL.current && loL.current && upR.current && loR.current) {
      arm(SHOULDER.l, s.l, 1, upL.current, loL.current)
      arm(SHOULDER.r, s.r, -1, upR.current, loR.current)
      if (pilates) {
        torso.current.updateWorldMatrix(true, false)
        torso.current.localToWorld(actor.bar.addVectors(s.l, s.r).multiplyScalar(0.5))
      }
    }

    /* Things in her hands */
    if (p.prop !== s.prop) {
      s.propK = damp(s.propK, 0, 22, dt)
      if (s.propK < 0.06) s.prop = p.prop
    } else s.propK = damp(s.propK, s.prop ? 1 : 0, 14, dt)
    for (const [name, o] of Object.entries(props.current)) {
      if (!o) continue
      const mine = name === s.prop || (name === 'pencil' && s.prop === 'clipboard')
      o.visible = mine && s.propK > 0.03
      if (!mine) continue
      o.scale.setScalar(s.propK * (name === 'shield' ? 0.9 : name === 'spray' ? 0.82 : name === 'megaphone' ? 1.1 : name === 'laptop' ? 1.18 : 1))
      if (name === 'pencil') { o.position.set(s.r.x + 0.02, s.r.y - 0.06, s.r.z + 0.05); o.rotation.set(-0.5, 0, 0.5) }
      else if (p.at && p.prop === s.prop) { o.position.set(...p.at); o.rotation.set(...p.rot!) }
      else if (name === 'spray') { o.position.set(s.r.x, s.r.y - 0.23, s.r.z + 0.1); o.rotation.set(-0.25, -0.5, 0) }
      else if (name === 'megaphone') { o.position.set(s.r.x + 0.03, s.r.y + 0.06, s.r.z + 0.16); o.rotation.set(-0.12, -0.3, 0) }
      else if (name === 'coffee') { o.position.set(s.r.x + 0.03, s.r.y - 0.08, s.r.z + 0.07); o.rotation.set(g.action === 'coffee' && s.r.y > 0.55 ? -0.35 : 0, 0, 0) }
    }
    if (hose.current) {
      hose.current.visible = s.prop === 'steth' && s.propK > 0.5
      if (hose.current.visible) {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.16, 0.6, 0.17), new THREE.Vector3(0, 0.34, 0.28), new THREE.Vector3(s.r.x * 0.5, 0.18, 0.42), new THREE.Vector3(s.r.x, s.r.y, s.r.z + 0.06),
        ])
        hose.current.geometry.dispose()
        hose.current.geometry = new THREE.TubeGeometry(c, 20, 0.017, 7)
      }
      props.current.steth?.children[1]?.position.set(s.r.x, s.r.y, s.r.z + 0.08)
    }
    if (rings.current) {
      rings.current.visible = g.action === 'shout' && !walking && s.t > 0.4
      rings.current.children.forEach((c, i) => {
        const q = still ? 0.2 + i * 0.25 : (s.t * 0.9 + i / 3) % 1
        c.position.z = 0.35 + q * 1.1
        c.scale.setScalar(0.25 + q * 0.75)
        ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.9
      })
    }
    if (steam.current) {
      steam.current.visible = !walking && (g.action === 'angry' || (g.action === 'rage' && s.mount === 1 && g.line > 0 && g.line < L.length - 1))
      steam.current.children.forEach((c, i) => {
        const side = i % 2 ? 1 : -1
        const q = (s.t * 0.9 + i * 0.17) % 1
        c.position.set(side * (0.75 + q * 0.45), 0.15 + q * 0.4, 0)
        c.scale.setScalar(0.06 + 0.09 * S(q * Math.PI))
      })
    }

    /* Face */
    s.blink -= dt
    if (s.blink < -0.13) s.blink = 2 + Math.random() * 3
    const f: Face = { ...calm, ...p.face }
    if (s.blink < 0 && !still) f.open = Math.min(f.open, 0)
    if (gaze) { f.lookX = pointer.x; f.lookY = pointer.y * 0.7 }
    look(f)
  })

  const hold = (n: Prop | 'pencil') => (g: THREE.Group | null) => { props.current[n] = g }

  return (
    <group
      ref={root} position={[layout.podium[0], PODIUM.h, layout.podium[1]]} scale={actor.k}
      onClick={(e) => { e.stopPropagation(); if (drive) return; const s = useStore.getState(); if (s.selected) s.select(null); s.playRandom() }}
      onPointerOver={(e) => { e.stopPropagation(); if (!drive) document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {[{ s: 1, ref: legL }, { s: -1, ref: legR }].map(({ s, ref }) => (
        <group key={s} position={[s * 0.15, HIP, 0]}>
          <group ref={ref}>{gym ? <><GymLeg s={s} /><Sneaker s={s} /></> : tet ? <AoDaiLeg s={s} /> : <Leg s={s} />}</group>
        </group>
      ))}
      <group ref={hips} position={[0, HIP, 0]}>
        <Lathe c={gym ? LEGGING : CREAM} r={0.9} scale={[1, 1, 0.8]} pts={gym ? [[0.001, -0.17], [0.1, -0.16], [0.19, -0.125], [0.245, -0.07], [0.268, -0.01], [0.27, 0.02], [0.001, 0.08]] : [[0.001, -0.12], [0.18, -0.11], [0.25, -0.03], [0.25, 0.06], [0.001, 0.08]]} />
        {gym ? null : tet ? <Panels list={flaps} /> : <mesh geometry={skirt} castShadow receiveShadow><Mat c={CREAM} r={0.85} side={THREE.DoubleSide} /></mesh>}
        <group ref={torso}>
          {/* Everyday: black top over a pink striped shirt */}
          {gym ? <GymTop /> : tet ? <AoDaiTop /> : <Top />}
          {/* Small gold necklace with a cross */}
          <Tube rad={0.0065} c="#e3ab2b" m={0.75} r={0.28} pts={[onTop(-0.09, 0.6), onTop(-0.055, 0.54), onTop(0, 0.475), onTop(0.055, 0.54), onTop(0.09, 0.6)]} />
          <group position={onTop(0, 0.42, 0.016)} rotation={[-0.14, 0, 0]}>
            <Box a={[0.021, 0.1, 0.016]} c="#e3ab2b" m={0.75} r={0.28} rad={0.006} />
            <Box a={[0.066, 0.021, 0.016]} position={[0, 0.017, 0]} c="#e3ab2b" m={0.75} r={0.28} rad={0.006} />
          </group>
          <Cyl a={[0.104, 0.112, 0.34]} position={[0, 0.74, 0]} c={SKIN} />

          {([[upL, 1], [upR, -1]] as const).map(([ref, s]) => (
            <group key={s} ref={ref}>
              <Ball s={0.105 * slim} c={sleeve} r={matt} />
              <Cyl a={[0.1 * slim, 0.088 * slim, UPPER]} position={[0, -UPPER / 2, 0]} c={sleeve} r={matt} />
            </group>
          ))}
          {([[loL, 1], [loR, -1]] as const).map(([ref, s]) => (
            <group key={s} ref={ref}>
              <Ball s={0.088 * slim} c={sleeve} r={matt} />
              <Cyl a={gym ? [0.074, 0.05, FORE] : [0.088, 0.084, FORE - 0.11]} position={[0, -(gym ? FORE : FORE - 0.11) / 2, 0]} c={sleeve} r={matt} />
              {gym ? null : tet ? <AoDaiCuff /> : <Cuff s={s} />}
              <Hand s={s} />
            </group>
          ))}

          <group ref={head} position={[0, 0.865, 0]}>
            <group position={[0, 0.65, 0.02]}>
              <Head texture={texture} />
              <group ref={steam} visible={false}>
                {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={CREAM} roughness={1} /></mesh>)}
              </group>
            </group>
          </group>

          <group ref={hold('laptop')} visible={false}><Laptop open={1} /></group>
          <group ref={hold('spray')} visible={false}><SprayCan /></group>
          <group ref={hold('megaphone')} visible={false}>
            <Megaphone />
            <group ref={rings} position={[0, 0.12, 0]}>
              {[0, 1, 2].map((i) => <mesh key={i}><torusGeometry args={[0.5, 0.022, 8, 40]} /><meshBasicMaterial color="#d6338a" transparent /></mesh>)}
            </group>
          </group>
          <group ref={hold('clipboard')} visible={false}><Clipboard done={2} /></group>
          <group ref={hold('pencil')} visible={false}><Pencil /></group>
          <group ref={hold('shield')} visible={false}><Shield /></group>
          <group ref={hold('book')} visible={false}><OpenBook /></group>
          <group ref={hold('coffee')} visible={false}><Coffee /></group>
          <group ref={hold('steth')} visible={false}>
            <Tube rad={0.017} c="#2a7fb8" pts={[[-0.16, 0.6, 0.17], [-0.19, 0.68, 0], [0, 0.7, -0.14], [0.19, 0.68, 0], [0.13, 0.5, 0.2], [0, 0.34, 0.28]]} />
            <group><Cyl a={[0.07, 0.07, 0.035]} rotation={[Math.PI / 2, 0, 0]} c="#cfd5da" m={0.8} r={0.25} /></group>
          </group>
          <mesh ref={hose} visible={false}><bufferGeometry /><meshStandardMaterial color="#2a7fb8" roughness={0.5} /></mesh>
        </group>
      </group>
      <BubbleAnchor show={speaking} />
    </group>
  )
}
