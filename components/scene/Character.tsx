'use client'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { lines, type Action, type ItemId } from '@/lib/content'
import { useStore } from '@/lib/store'
import { calm, drawFace, Head, SKIN, type Face } from './head'
import { actor, HELD, PODIUM, type Layout, type Spot } from './items'
import { Ball, Box, Cyl, damp, Lathe, Torus, Tube, type V3 } from './kit'
import { Clipboard, Coffee, Laptop, Megaphone, OpenBook, Pencil, SprayCan, Umbrella } from './props'

const PINK = '#f0918f', RIB = '#e57f80', BLUE = '#6fa0b4', PALE = '#dfe6e6', TEAL = '#2f7486', SOCK = '#cfc6c4', BOOT = '#955236', SOLE = '#6b3826'
const HIP = 0.6
const UPPER = 0.35, FORE = 0.33
const SHOULDER = { l: new THREE.Vector3(0.27, 0.56, 0), r: new THREE.Vector3(-0.27, 0.56, 0) }
const DOWN = new THREE.Vector3(0, -1, 0)

type Prop = 'laptop' | 'spray' | 'megaphone' | 'clipboard' | 'umbrella' | 'book' | 'coffee' | 'steth'
type Pose = {
  l: V3; r: V3            // hand targets, in torso space (r = her right, screen left)
  head: V3                // pitch, yaw, roll
  lean: V3
  drop: number            // crouch
  hop: number
  stomp: number
  face: Partial<Face>
  prop: Prop | null
  at?: V3; rot?: V3       // where the prop sits, in torso space
}

const S = Math.sin
const rest: Pose = { l: [0.42, 0.02, 0.1], r: [-0.42, 0.02, 0.1], head: [0, 0, 0], lean: [0, 0, 0], drop: 0, hop: 0, stomp: 0, face: {}, prop: null }

/** One function per action: seconds since it began -> what the body does. */
function pose(a: Action, t: number, line: number): Pose {
  switch (a) {
    case 'wave':
      return { ...rest, l: [0.4, 0.1, 0.12], r: [-0.55 + S(t * 9) * 0.09, 0.78, 0.4], head: [0, 0, S(t * 2.2) * 0.07], hop: Math.abs(S(t * 4.5)) * 0.03,
        face: { mouth: 'grin', brow: 0.4 } }
    case 'work':
      return { ...rest, l: [0.22, 0.2, 0.36], r: [-0.1 + S(t * 13) * 0.05, 0.3 + Math.abs(S(t * 17)) * 0.035, 0.32], head: [0.2, 0.05 + S(t * 0.9) * 0.05, 0.03],
        face: { lookY: -0.8, mouth: t % 5 > 3.6 ? 'grin' : 'smile' }, prop: 'laptop', at: [0.02, 0.23, 0.53], rot: [0.12, 0.12, 0] }
    case 'coffee': {
      const sip = t % 4 > 1.6 && t % 4 < 3.2
      return { ...rest, r: sip ? [-0.14, 0.7, 0.62] : [-0.24, 0.32, 0.5], l: [0.4, 0.04, 0.14], head: sip ? [-0.12, 0, 0] : [0.04, 0.08, 0.05],
        face: { open: sip ? 0 : 1, mouth: sip ? 'flat' : 'smile', red: sip ? 0.5 : 0 }, prop: 'coffee' }
    }
    case 'yawn': {
      const k = THREE.MathUtils.smoothstep(t % 4.2, 0.3, 1.3) * (1 - THREE.MathUtils.smoothstep(t % 4.2, 2.9, 3.6))
      return { ...rest, r: [-0.22 - 0.16 * (1 - k), 0.05 + k * 0.6, 0.12 + k * 0.52], l: [0.44 + k * 0.24, 0.05 + k * 0.72, 0.1 + k * 0.28], head: [-0.24 * k, 0, 0.1 * k], lean: [-0.08 * k, 0, 0.04 * k],
        face: { open: k > 0.3 ? 0 : 0.45, mouth: k > 0.1 ? 'open' : 'flat', size: k, brow: 0.7 * k }, prop: null }
    }
    case 'angry':
      return { ...rest, l: [0.36, 0.12, 0.1], r: [-0.36, 0.12, 0.1], head: [0.1, S(t * 14) * 0.05, 0], lean: [0.07, 0, 0], stomp: Math.max(0, S(t * 8)),
        face: { brow: -1, mouth: t % 2 > 1.1 ? 'open' : 'frown', size: 0.45, red: 1, open: 0.86 }, prop: null }
    case 'bowl': {
      if (line < 1) return { ...rest, l: [0.17, 0.62, 0.55], r: [-0.17, 0.62, 0.55], head: [0.28, 0, S(t * 5) * 0.05], lean: [0.12, 0, 0], drop: 0.1, face: { brow: 1, mouth: 'open', size: 0.4, lookY: -1 }, prop: null }
      if (line < 2) return { ...rest, l: [0.2 + S(t * 6) * 0.05, 0.14, 0.56], r: [-0.2 - S(t * 6) * 0.05, 0.14, 0.56], head: [0.3, 0, 0], lean: [0.22, 0, 0], drop: 0.17, face: { mouth: 'flat', lookY: -1 }, prop: null }
      return { ...rest, l: [0.66, 0.76, 0.38], r: [-0.66, 0.76, 0.38], hop: Math.abs(S(t * 6)) * 0.12, face: { mouth: 'grin', open: 0, brow: 0.6 }, prop: null }
    }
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
    case 'umbrella':
      return { ...rest, r: [-0.4, 0.5, 0.42], l: [0.55, 0.42 + S(t * 3) * 0.05, 0.34], head: [-0.06, 0.05, S(t * 1.8) * 0.06], hop: Math.abs(S(t * 3)) * 0.04, face: { mouth: 'grin', lookY: 0.4 }, prop: 'umbrella' }
    case 'shout': {
      const k = 0.5 + 0.5 * S(t * 10)
      return { ...rest, r: [-0.2, 0.62, 0.56], l: [0.66, 0.72 + S(t * 10) * 0.05, 0.38], head: [-0.05, -0.12, 0], lean: [-0.04, -0.1, 0], hop: k * 0.035,
        face: { mouth: 'open', size: 0.4 + k * 0.5, brow: -0.5, open: 0.9 }, prop: 'megaphone' }
    }
    case 'read':
      return { ...rest, l: [0.24, 0.24, 0.48], r: [-0.24, 0.24, 0.48], head: [0.2, S(t * 1.2) * 0.12, 0], face: { lookY: -0.8, lookX: S(t * 1.2), mouth: 'smile' }, prop: 'book', at: [0, 0.3, 0.52], rot: [0.45, 0, 0] }
    default:
      return { ...rest, l: [0.42, 0.02 + S(t * 1.6) * 0.01, 0.1], r: [-0.42, 0.02 + S(t * 1.6) * 0.01, 0.1], head: [S(t * 0.7) * 0.03, 0, S(t * 0.5) * 0.04] }
  }
}

/** Her place on the podium, or the spot beside the thing she is about to use. */
const USES: Partial<Record<Action, ItemId>> = { ...HELD, coffee: 'desk', read: 'books', steth: 'server', bowl: 'bowl' }
function station(a: Action, selected: ItemId | null, L: Layout): { p: [number, number]; yaw: number } {
  const id = a === 'wave' && selected === 'sign' ? 'sign' : USES[a]
  const [x, z, yaw]: Spot = id ? L.stand[id] : [...L.podium, 0]
  return { p: [x, z], yaw }
}

const E = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3()
function arm(sh: THREE.Vector3, hand: THREE.Vector3, side: number, up: THREE.Group, low: THREE.Group) {
  D.subVectors(hand, sh)
  const d = THREE.MathUtils.clamp(D.length(), 0.08, UPPER + FORE - 0.002)
  D.normalize()
  const a = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(UPPER * UPPER - a * a, 0))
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
      <Cyl a={[0.088, 0.08, 0.3]} position={[0, -0.14, 0]} c={SKIN} />
      <Lathe c={SOCK} r={0.95} pts={[[0.082, -0.44], [0.094, -0.36], [0.09, -0.24], [0.1, -0.22], [0.1, -0.18], [0.08, -0.17]]} />
      {/* Chunky lace-up boots */}
      <group position={[s * 0.012, -0.53, 0.05]} rotation={[0, s * 0.12, 0]}>
        <Cyl a={[0.118, 0.122, 0.17]} position={[0, 0.07, -0.035]} c={BOOT} r={0.7} />
        <Torus a={[0.108, 0.026]} position={[0, 0.16, -0.035]} rotation={[Math.PI / 2, 0, 0]} c={TEAL} r={0.9} />
        <Ball s={[0.13, 0.095, 0.15]} position={[0, 0.0, 0.085]} c={BOOT} r={0.7} />
        <Box a={[0.27, 0.055, 0.4]} position={[0, -0.05, 0.03]} c={SOLE} rad={0.026} />
        <Box a={[0.085, 0.17, 0.02]} position={[0, 0.075, 0.088]} rotation={[-0.22, 0, 0]} c={RIB} rad={0.01} />
        {[0.03, 0.075, 0.12].map((y, i) => (
          <Tube key={y} rad={0.009} c="#ffd9d2" pts={[[-0.055, y, 0.112 - i * 0.012], [0, y + 0.018, 0.122 - i * 0.012], [0.055, y, 0.112 - i * 0.012]]} />
        ))}
        {[-1, 1].map((k) => <Torus key={k} a={[0.026, 0.008]} position={[k * 0.032, 0.142, 0.1]} rotation={[0.2, 0, k * 0.5]} scale={[1.2, 0.8, 1]} c="#ffd9d2" />)}
      </group>
    </group>
  )
}

/* Sweater outline: loose at the hem, closing at the neck. */
const KNIT: [number, number][] = [[0.255, -0.03], [0.3, -0.02], [0.33, 0.04], [0.33, 0.14], [0.31, 0.3], [0.28, 0.44], [0.225, 0.57], [0.13, 0.64]]
const knitAt = (y: number) => {
  const i = KNIT.findIndex(([, b]) => b >= y)
  const [r0, y0] = KNIT[i - 1], [r1, y1] = KNIT[i]
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
}
/** A point resting on the front of the sweater. */
const onKnit = (x: number, y: number): V3 => [x, y, 0.82 * Math.sqrt(knitAt(y) ** 2 - x * x) + 0.012]
const band = (a: number, b: number, out: number): [number, number][] => [[knitAt(a), a], [knitAt(a) + out, a], [knitAt(b) + out, b], [knitAt(b), b]]

function plaid() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#34798c'; g.fillRect(0, 0, 128, 128)
  for (const vertical of [false, true]) {
    const bar = (at: number, w: number, color: string) => { g.fillStyle = color; if (vertical) g.fillRect(at, 0, w, 128); else g.fillRect(0, at, 128, w) }
    bar(8, 48, 'rgba(18,66,88,.6)')
    bar(74, 22, 'rgba(236,205,200,.3)')
    bar(83, 4, 'rgba(255,240,235,.6)')
    bar(28, 4, 'rgba(240,160,155,.6)')
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(12, 1)
  t.anisotropy = 4
  return t
}
/** One ruffled tier of the skirt. */
function ruffle(top: number, r0: number, r1: number, h: number, phase: number) {
  const U = 192, V = 8, pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= U; i++) {
    const a = (i / U) * Math.PI * 2
    for (let j = 0; j <= V; j++) {
      const k = j / V
      const rad = r0 + (r1 - r0) * Math.pow(k, 0.8) + Math.sin(a * 17 + phase) * 0.021 * k
      pos.push(Math.sin(a) * rad, top - h * k + Math.cos(a * 17 + phase) * 0.006 * k, Math.cos(a) * rad)
      uv.push(i / U, 1 - k)
      if (i < U && j < V) { const c = i * (V + 1) + j; idx.push(c, c + 1, c + V + 1, c + 1, c + V + 2, c + V + 1) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function Skirt() {
  const { map, tiers } = useMemo(() => ({
    map: plaid(),
    tiers: [ruffle(0.06, 0.25, 0.36, 0.13, 0), ruffle(-0.03, 0.28, 0.395, 0.115, 1.6), ruffle(-0.1, 0.31, 0.43, 0.11, 3.1)],
  }), [])
  return (
    <group scale={[1, 1, 0.86]}>
      {tiers.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial map={map} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      ))}
    </group>
  )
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
  return <group ref={g} position={[0.62, 2.5, 0.3]} />
}

export function Character({ layout, still }: { layout: Layout; still: boolean }) {
  const root = useRef<THREE.Group>(null)
  const hips = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null)
  const upL = useRef<THREE.Group>(null), upR = useRef<THREE.Group>(null)
  const loL = useRef<THREE.Group>(null), loR = useRef<THREE.Group>(null)
  const props = useRef<Partial<Record<Prop | 'pencil', THREE.Group | null>>>({})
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
    run: -1, t: 0, walk: 0, floor: PODIUM.h, yaw: 0, faceKey: '', blink: 2, prop: null as Prop | null, propK: 0, idleFor: 0,
    l: new THREE.Vector3(0.42, 0.02, 0.1), r: new THREE.Vector3(-0.42, 0.02, 0.1),
    head: new THREE.Vector3(), lean: new THREE.Vector3(), drop: 0, at: new THREE.Vector3(), rot: new THREE.Euler(),
  })

  useFrame(({ pointer }, raw) => {
    const dt = Math.min(raw, 0.05)
    const s = st.current
    const g = useStore.getState()
    if (!root.current || !torso.current || !head.current || !hips.current) return
    if (g.run !== s.run) { s.run = g.run; s.t = 0 }

    /* Walk to the spot first, then act. */
    const go = station(g.action, g.selected, layout)
    const dx = go.p[0] - root.current.position.x, dz = go.p[1] - root.current.position.z
    const dist = Math.hypot(dx, dz)
    const walking = dist > 0.04
    if (walking) {
      const step = Math.min(dist, (still ? 50 : 2.3) * dt)
      root.current.position.x += (dx / dist) * step
      root.current.position.z += (dz / dist) * step
      s.walk += dt * 11
    } else {
      s.t += dt
    }
    // Up on the podium, or down on the stage, with a little hop at the edge.
    const off = Math.hypot(root.current.position.x - layout.podium[0], root.current.position.z - layout.podium[1])
    const ground = off < PODIUM.r + 0.08 ? PODIUM.h : 0
    s.floor = still ? ground : damp(s.floor, ground, 13, dt)
    root.current.position.y = s.floor
    actor.x = root.current.position.x; actor.y = s.floor; actor.z = root.current.position.z
    actor.arrived = !walking
    actor.held = !walking && s.t > 0.12 ? HELD[g.action] ?? null : null
    const wantYaw = walking ? Math.atan2(dx, dz) * 0.8 : go.yaw
    s.yaw = damp(s.yaw, wantYaw, 9, dt)
    root.current.rotation.y = s.yaw

    /* Lines and the random routine */
    const L = lines[g.action]
    speaking.current = !walking && L.length > 0 && s.t > 0.15
    const beat = g.action === 'shout' ? 1.5 : 2.6
    if (!walking && s.t > beat * (g.line + 1) && (g.action === 'shout' ? g.selected || g.line < 3 : g.line < L.length - 1)) g.nextLine()
    if (!g.selected && !still) {
      if (g.action === 'idle') { s.idleFor += dt; if (s.idleFor > 3.2) { s.idleFor = 0; g.playRandom() } }
      else if (s.t > Math.max(beat * L.length + 0.8, 5)) { s.idleFor = 0; g.play('idle') }
    }
    if (still && !g.selected && g.action !== 'idle' && s.t > 6) g.play('idle')

    const p = walking
      ? { ...rest, l: [0.42, 0.06, S(s.walk) * 0.22] as V3, r: [-0.42, 0.06, -S(s.walk) * 0.22] as V3, hop: Math.abs(S(s.walk)) * 0.04, face: { mouth: 'smile' as const } }
      : pose(g.action, still ? 0.9 : s.t, g.line)

    /* Ease the body towards the pose */
    const k = 11
    for (const [cur, tgt] of [[s.l, p.l], [s.r, p.r], [s.head, p.head], [s.lean, p.lean]] as const) {
      cur.x = damp(cur.x, tgt[0], k, dt); cur.y = damp(cur.y, tgt[1], k, dt); cur.z = damp(cur.z, tgt[2], k, dt)
    }
    s.drop = damp(s.drop, p.drop, 8, dt)
    const breathe = still ? 0 : S(performance.now() / 620) * 0.008
    hips.current.position.y = HIP - s.drop + p.hop
    torso.current.rotation.set(s.lean.x, s.lean.y, s.lean.z)
    torso.current.scale.set(1, 1 + breathe, 1 + breathe)
    const follow = g.action === 'idle' && !walking && !still ? 1 : 0
    head.current.rotation.set(s.head.x - pointer.y * 0.12 * follow, s.head.y + pointer.x * 0.35 * follow, s.head.z)

    const swing = walking ? S(s.walk) * 0.55 : 0
    if (legL.current && legR.current) {
      legL.current.rotation.x = damp(legL.current.rotation.x, -swing, 20, dt)
      legR.current.rotation.x = damp(legR.current.rotation.x, swing - p.stomp * 0.35, 20, dt)
      legR.current.position.y = p.stomp * 0.09
      legL.current.scale.y = legR.current.scale.y = (HIP - s.drop) / HIP
    }
    if (upL.current && loL.current && upR.current && loR.current) {
      arm(SHOULDER.l, s.l, 1, upL.current, loL.current)
      arm(SHOULDER.r, s.r, -1, upR.current, loR.current)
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
      o.scale.setScalar(s.propK * (name === 'umbrella' ? 1.35 : name === 'megaphone' ? 1.1 : 1))
      if (name === 'pencil') { o.position.set(s.r.x + 0.02, s.r.y - 0.06, s.r.z + 0.05); o.rotation.set(-0.5, 0, 0.5) }
      else if (p.at && p.prop === s.prop) { o.position.set(...p.at); o.rotation.set(...p.rot!) }
      else if (name === 'spray') { o.position.set(s.r.x, s.r.y - 0.28, s.r.z + 0.1); o.rotation.set(-0.25, -0.5, 0) }
      else if (name === 'megaphone') { o.position.set(s.r.x + 0.03, s.r.y + 0.06, s.r.z + 0.16); o.rotation.set(-0.12, -0.3, 0) }
      else if (name === 'umbrella') { o.position.set(s.r.x, s.r.y, s.r.z + 0.04); o.rotation.set(-0.1, 0, -0.2) }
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
      steam.current.visible = g.action === 'angry' && !walking
      steam.current.children.forEach((c, i) => {
        const side = i % 2 ? 1 : -1
        const q = (s.t * 0.9 + i * 0.17) % 1
        c.position.set(side * (0.75 + q * 0.45), 0.15 + q * 0.4, 0)
        c.scale.setScalar(0.06 + 0.09 * S(q * Math.PI))
      })
    }

    /* Face: redraw only when something visible changed */
    s.blink -= dt
    if (s.blink < -0.13) s.blink = 2 + Math.random() * 3
    const f: Face = { ...calm, ...p.face }
    if (s.blink < 0 && !still) f.open = Math.min(f.open, 0)
    if (follow) { f.lookX = pointer.x; f.lookY = pointer.y * 0.7 }
    f.size = Math.round(f.size * 12) / 12
    f.lookX = Math.round(f.lookX * 6) / 6
    f.lookY = Math.round(f.lookY * 6) / 6
    const key = JSON.stringify(f)
    if (key !== s.faceKey) { s.faceKey = key; drawFace(ctx, f); texture.needsUpdate = true }
  })

  const hold = (n: Prop | 'pencil') => (g: THREE.Group | null) => { props.current[n] = g }

  return (
    <group
      ref={root} position={[layout.podium[0], PODIUM.h, layout.podium[1]]} scale={actor.k}
      onClick={(e) => { e.stopPropagation(); const s = useStore.getState(); if (s.selected) s.select(null); s.playRandom() }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {[{ s: 1, ref: legL }, { s: -1, ref: legR }].map(({ s, ref }) => (
        <group key={s} position={[s * 0.15, HIP, 0]}>
          <group ref={ref}><Leg s={s} /></group>
        </group>
      ))}
      <group ref={hips} position={[0, HIP, 0]}>
        <Skirt />
        <group ref={torso}>
          {/* Pink knitted sweater with a striped band */}
          <group scale={[1, 1, 0.82]}>
            <Lathe c={PINK} r={0.95} side={THREE.DoubleSide} pts={KNIT} />
            <Lathe c={RIB} r={0.95} pts={band(-0.018, 0.03, 0.008)} />
            <Lathe c={BLUE} r={0.95} pts={band(0.1, 0.225, 0.004)} />
            {[0.105, 0.155, 0.205].map((y) => <Lathe key={y} c={PALE} r={0.95} pts={band(y, y + 0.014, 0.008)} />)}
          </group>
          <Torus a={[0.115, 0.03]} position={[0, 0.635, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.95, 1]} c={RIB} r={0.95} />
          {/* Small gold necklace with a cross */}
          <Tube rad={0.0065} c="#e3ab2b" m={0.75} r={0.28} pts={[onKnit(-0.12, 0.6), onKnit(-0.085, 0.53), onKnit(0, 0.455), onKnit(0.085, 0.53), onKnit(0.12, 0.6)]} />
          <group position={onKnit(0, 0.4)} rotation={[-0.14, 0, 0]}>
            <Box a={[0.021, 0.1, 0.016]} c="#e3ab2b" m={0.75} r={0.28} rad={0.006} />
            <Box a={[0.066, 0.021, 0.016]} position={[0, 0.017, 0]} c="#e3ab2b" m={0.75} r={0.28} rad={0.006} />
          </group>
          <Cyl a={[0.09, 0.1, 0.16]} position={[0, 0.68, 0]} c={SKIN} />

          {([[upL, 1], [upR, -1]] as const).map(([ref, s]) => (
            <group key={s} ref={ref}>
              <Ball s={0.105} c={PINK} r={0.95} />
              <Cyl a={[0.1, 0.088, UPPER]} position={[0, -UPPER / 2, 0]} c={PINK} r={0.95} />
            </group>
          ))}
          {([[loL, 1], [loR, -1]] as const).map(([ref, s]) => (
            <group key={s} ref={ref}>
              <Ball s={0.088} c={PINK} r={0.95} />
              <Cyl a={[0.088, 0.082, FORE - 0.05]} position={[0, -(FORE - 0.05) / 2, 0]} c={PINK} r={0.95} />
              <Cyl a={[0.092, 0.09, 0.09]} position={[0, -FORE + 0.13, 0]} c={BLUE} r={0.95} />
              {[0.1, 0.16].map((y) => <Cyl key={y} a={[0.094, 0.094, 0.012]} position={[0, -FORE + y, 0]} c={PALE} r={0.95} />)}
              <Torus a={[0.07, 0.022]} position={[0, -FORE + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} c={RIB} r={0.95} />
              <Hand s={s} />
            </group>
          ))}

          <group ref={head} position={[0, 0.74, 0]}>
            <group position={[0, 0.65, 0.02]}>
              <Head texture={texture} />
              <group ref={steam} visible={false}>
                {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#fff" roughness={1} /></mesh>)}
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
          <group ref={hold('umbrella')} visible={false}><Umbrella lift={0.72} /></group>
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
