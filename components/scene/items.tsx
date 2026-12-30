'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Action, ItemId } from '@/lib/content'
import { useStore } from '@/lib/store'
import { Cadillac } from './Cadillac'
import { Ball, Box, Cyl, damp, Lathe, Tone, Torus, Tube, Txt, type Mix, type V3 } from './kit'
import { Clipboard, Coffee, Laptop, Megaphone, Shield, SprayCan } from './props'

export type Place = { p: V3; r?: number; s?: number }
/** Where she stands to use an item: x, z and which way she turns. */
export type Spot = [number, number, number]
export type Layout = Record<ItemId, Place> & { stand: Record<ItemId, Spot>; podium: [number, number] }
export const PODIUM = { r: 0.86, h: 0.26 }

/** Puts something on the desk top, wherever the desk stands. */
function onDesk(desk: Place, x: number, z: number, r = 0, s = 1): Place {
  const k = desk.s ?? 1, a = desk.r ?? 0
  return {
    p: [desk.p[0] + (Math.cos(a) * x + Math.sin(a) * z) * k, 0.92 * k, desk.p[2] + (Math.cos(a) * z - Math.sin(a) * x) * k],
    r: a + r, s: s * k,
  }
}
/** Her chair behind the desk, in desk space; `h` is the top of the cushion. */
const SEAT = { x: -0.2, z: -0.82, h: 0.6 }
const deskSet = (desk: Place) => ({
  desk,
  books: onDesk(desk, -0.93, 0.08, 0.15, 0.7),
  laptop: onDesk(desk, SEAT.x, 0.13, 0, 1.32),
  spray: onDesk(desk, 0.44, 0.2, 0, 0.62),
})

export const WIDE: Layout = {
  ...deskSet({ p: [-2.78, 0, 0.58], r: 0.16, s: 1.14 }),
  sign: { p: [-4.5, 0, 1.55], r: 0.35 },
  megaphone: { p: [-3, 0, 2.95], r: 0.5 },
  bowl: { p: [-1.45, 0, 3.05] },
  checklist: { p: [1.75, 0, 2.65], r: -0.25 },
  server: { p: [2.75, 0, 0.1], r: -0.35 },
  shield: { p: [2.75, 1.75, 0.1], r: -0.35 },
  cadillac: { p: [0, 0.5, -1.95], r: -0.2, s: 1.12 },
  podium: [0, 0.85],
  stand: {
    desk: [-1.25, 1.95, -0.12], laptop: [-1.25, 1.95, -0.05], books: [-1.25, 1.95, 0], spray: [-1.25, 1.95, 0],
    sign: [-3.1, 2, -0.05], megaphone: [-2, 2.3, 0.05], bowl: [-1.45, 1.75, 0], checklist: [0.6, 2.35, 0.05],
    server: [1.4, 0.85, 1.3], shield: [1.35, 1.35, 0.1], cadillac: [0.55, -0.5, Math.PI / 2 - 0.2],
  },
}
export const TALL: Layout = {
  ...deskSet({ p: [-1.64, 0, 0.5], r: 0.3, s: 0.82 }),
  sign: { p: [-1.95, 0, -1.2], r: 0.25, s: 1.32 },
  megaphone: { p: [-2, 0, 1.85], r: 0.5, s: 0.85 },
  bowl: { p: [-0.75, 0, 2.55], s: 0.9 },
  checklist: { p: [1.15, 0, 2.4], r: -0.3, s: 0.9 },
  server: { p: [1.95, 0, -0.35], r: -0.35 },
  shield: { p: [1.95, 1.75, -0.35], r: -0.35 },
  cadillac: { p: [0, 0, -1.55], r: -0.2, s: 0.76 },
  podium: [0, 0.2],
  stand: {
    desk: [-0.75, 1.6, -0.1], laptop: [-0.75, 1.6, 0], books: [-0.75, 1.6, 0], spray: [-0.75, 1.6, 0],
    sign: [-0.35, 1.45, -0.1], megaphone: [-1, 1.7, 0.1], bowl: [-0.75, 1.4, 0], checklist: [0.2, 1.75, 0.05],
    server: [0.75, 0.85, 1.35], shield: [0.6, 1.3, 0.1], cadillac: [0.4, -0.5, Math.PI / 2 - 0.2],
  },
}

/** The character writes this every frame; the scenery reads it. */
export const SIZE = 1.16
export const actor = {
  x: 0, y: PODIUM.h, z: 0, k: SIZE, held: null as ItemId | null, arrived: false,
  /** Where her hands hold the Cadillac's roll-down bar, in world space. */
  bar: new THREE.Vector3(), pulling: false,
  /** How hard the keyboard is being hit right now (0 to 1), and how many hits so far. */
  bang: 0, hits: 0,
}

/** Her seat on the desk chair, and where she stands just before she hops on. */
export function chair(desk: Place) {
  const s = desk.s ?? 1, { p } = onDesk(desk, SEAT.x, SEAT.z), b = onDesk(desk, 0.55, -0.85).p
  return { x: p[0], y: SEAT.h * s, z: p[2], k: SIZE * Math.min(s, 1.04), beside: [b[0], b[2]] as [number, number] }
}
/** The next point to walk to, so that she goes around the desk and never through it. */
export function route(desk: Place, x: number, z: number, to: [number, number], sitting: boolean): [number, number] {
  const s = desk.s ?? 1, a = desk.r ?? 0
  const local = (px: number, pz: number) => {
    const dx = (px - desk.p[0]) / s, dz = (pz - desk.p[2]) / s
    return [Math.cos(a) * dx - Math.sin(a) * dz, Math.sin(a) * dx + Math.cos(a) * dz]
  }
  const world = (lx: number, lz: number): [number, number] => { const { p } = onDesk(desk, lx, lz); return [p[0], p[2]] }
  const [lx, lz] = local(x, z), [gx, gz] = local(...to)
  if (sitting) {
    if (lz < -0.55) return to
    return lx < 1.6 ? world(1.95, 0.9) : world(1.95, -0.75)
  }
  if (lz < 0 && lx < 1.7) return world(1.95, -0.75)
  if (lz < 0.3 && gx < 1.6 && gz > 0) return world(1.95, 0.9)
  return to
}

/** Her seat on the Cadillac's mat: world position of the mat top, and how big she is there. */
export function seat({ p, r = 0, s = 1 }: Place) {
  const x = 0.6 * s
  return { x: p[0] + Math.cos(r) * x, y: p[1] + 0.995 * s, z: p[2] - Math.sin(r) * x, k: (SIZE * s) / 1.12 }
}

/** Which item leaves its place while she is holding it. */
export const HELD: Partial<Record<Action, ItemId>> = {
  work: 'laptop', spray: 'spray', shout: 'megaphone', checklist: 'checklist', shield: 'shield',
}

function Pick({ id, place, children, hit }: { id: ItemId; place: Place; children: ReactNode; hit: { a: V3; p: V3 } }) {
  const g = useRef<THREE.Group>(null)
  const mix = useMemo<Mix>(() => ({ value: 0 }), [])
  const select = useStore((s) => s.select)
  const hover = useStore((s) => s.hover)
  const down = useRef<[number, number]>([0, 0])
  useFrame((_, dt) => {
    const s = useStore.getState()
    const on = s.tested[id] || s.hovered === id || s.selected === id
    const d = Math.min(dt, 0.05)
    const next = damp(mix.value, on ? 1 : 0, 7, d)
    mix.value = Math.abs(next - (on ? 1 : 0)) < 0.002 ? (on ? 1 : 0) : next
    if (!g.current) return
    const held = actor.held === id
    const target = held ? 0.0001 : (place.s ?? 1) * (s.hovered === id && id !== 'cadillac' ? 1.07 : 1)
    const k = damp(g.current.scale.x, target, 12, d)
    g.current.scale.setScalar(k)
    g.current.visible = k > 0.02
    if (id === 'laptop') { g.current.position.y = actor.bang * 0.07; g.current.rotation.z = actor.bang * 0.07 * (actor.hits % 2 ? 1 : -1) }
  })
  return (
    <group position={place.p} rotation={[0, place.r ?? 0, 0]}>
      <Tone mix={mix}><group ref={g}>{children}</group></Tone>
      <mesh
        position={hit.p} scale={place.s ?? 1}
        onPointerOver={(e) => { e.stopPropagation(); hover(id) }}
        onPointerOut={() => useStore.getState().hovered === id && hover(null)}
        onPointerDown={(e) => { down.current = [e.clientX, e.clientY] }}
        onClick={(e) => {
          e.stopPropagation()
          if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) < 8) select(id)
        }}
      >
        <boxGeometry args={hit.a} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

function Chair() {
  const pink = '#f26a9c'
  return (
    <group
      position={[SEAT.x, 0, SEAT.z]}
      onClick={(e) => { e.stopPropagation(); const s = useStore.getState(); if (s.selected) s.select(null); s.play('rage') }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2
        return (
          <group key={i} rotation={[0, a, 0]}>
            <Box a={[0.05, 0.04, 0.3]} position={[0, 0.09, 0.15]} c="#4d6a86" rad={0.015} />
            <Ball s={0.045} position={[0, 0.045, 0.28]} c="#33201a" />
          </group>
        )
      })}
      <Cyl a={[0.035, 0.045, 0.42]} position={[0, 0.3, 0]} c="#4d6a86" />
      <Box a={[0.09, 0.5, 0.04]} position={[0, 0.72, -0.38]} c="#4d6a86" rad={0.015} />
      <Tone mix={LOUD}><Box a={[0.66, 0.12, 0.6]} position={[0, SEAT.h - 0.06, 0]} c={pink} rad={0.055} />
      <Box a={[0.68, 0.62, 0.11]} position={[0, 1.12, -0.36]} rotation={[-0.08, 0, 0]} c={pink} rad={0.05} /></Tone>
    </group>
  )
}

/** Key caps that jump off the keyboard when she hits it. */
function KeyCaps({ place, still }: { place: Place; still: boolean }) {
  const g = useRef<THREE.Group>(null)
  const st = useRef({ hits: 0, next: 0, caps: Array.from({ length: 18 }, () => ({ life: 0, v: new THREE.Vector3(), spin: 0 })) })
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), s = st.current
    if (!g.current || still) return
    if (actor.hits !== s.hits) {
      s.hits = actor.hits
      for (let n = 0; n < 3; n++) {
        const i = s.next++ % s.caps.length, c = s.caps[i]
        c.life = 1.1
        c.v.set((Math.random() - 0.5) * 1.8, 3 + Math.random() * 1.2, 0.3 + Math.random() * 1.1)
        c.spin = 5 + Math.random() * 9
        g.current.children[i].position.set((Math.random() - 0.5) * 0.4, 0.06, -0.15)
      }
    }
    s.caps.forEach((c, i) => {
      const o = g.current!.children[i]
      o.visible = c.life > 0
      if (!o.visible) return
      c.life -= dt; c.v.y -= 6.5 * dt
      o.position.addScaledVector(c.v, dt)
      o.rotation.x += c.spin * dt; o.rotation.z += c.spin * 0.6 * dt
      o.scale.setScalar(Math.min(c.life * 4, 1))
    })
  })
  return (
    <group position={place.p} rotation={[0, place.r ?? 0, 0]} scale={place.s ?? 1}>
      <group ref={g}>{Array.from({ length: 18 }, (_, i) => <group key={i} visible={false}><Box a={[0.07, 0.045, 0.07]} c={['#f26a9c', '#3f88bd', '#ffc21a'][i % 3]} rad={0.012} /></group>)}</group>
    </group>
  )
}

function Desk() {
  const drawer = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const open = useStore.getState().selected === 'desk'
    if (drawer.current) drawer.current.position.z = damp(drawer.current.position.z, open ? 0.3 : 0, 6, Math.min(dt, 0.05))
  })
  return (
    <group>
      <Box a={[2.6, 0.08, 1]} position={[0, 0.88, 0]} c="#c98a52" rad={0.03} />
      {[[-1.18, 0.38], [-1.18, -0.38]].map(([x, z]) => (
        <Cyl key={z} a={[0.045, 0.03, 0.85]} position={[x, 0.43, z]} c="#8a5a33" />
      ))}
      <Box a={[0.62, 0.8, 0.86]} position={[0.92, 0.44, 0]} c="#f2e3c0" rad={0.03} />
      <group ref={drawer}>
        <Box a={[0.54, 0.22, 0.6]} position={[0.92, 0.68, 0.15]} c="#2a9d8f" rad={0.02} />
        <Ball s={0.03} position={[0.92, 0.68, 0.47]} c="#fff6d8" />
      </group>
      {[0.42, 0.16].map((y) => (
        <group key={y}>
          <Box a={[0.54, 0.22, 0.04]} position={[0.92, y, 0.43]} c="#ef6a4a" rad={0.02} />
          <Ball s={0.03} position={[0.92, y, 0.47]} c="#fff6d8" />
        </group>
      ))}
      <group position={[0.8, 0.92, 0.22]}><Coffee /></group>
      {/* desk lamp */}
      <group position={[1.1, 0.92, -0.22]}>
        <Cyl a={[0.12, 0.13, 0.035]} position={[0, 0.02, 0]} c="#d6338a" />
        <Tube rad={0.016} c="#33201a" pts={[[0, 0.03, 0], [0.09, 0.28, 0], [0, 0.5, 0], [-0.12, 0.56, 0.05]]} />
        <Lathe c="#d6338a" side={THREE.DoubleSide} position={[-0.18, 0.45, 0.08]} rotation={[0.25, 0, -0.45]} pts={[[0.15, 0], [0.13, 0.07], [0.05, 0.14], [0.001, 0.15]]} />
      </group>
      {/* plant */}
      <group position={[0.6, 0.92, -0.3]}>
        <Lathe c="#ef6a4a" pts={[[0, 0], [0.08, 0], [0.11, 0.16], [0.09, 0.16], [0, 0.14]]} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Ball key={i} s={[0.035, 0.14, 0.018]} c="#4d9a4a"
            position={[Math.cos(i * 1.05) * 0.07, 0.27, Math.sin(i * 1.05) * 0.07]} rotation={[Math.sin(i * 1.05) * 0.5, 0, -Math.cos(i * 1.05) * 0.5]} />
        ))}
      </group>
    </group>
  )
}

/* Four-pointed stars that twinkle around the job sign: x, y, size, colour. */
const STARS: [number, number, number, string][] = [
  [-0.68, 0.03, 0.17, '#ffc21a'], [0.66, -0.02, 0.2, '#ffc21a'], [0.7, -0.76, 0.15, '#2f9fe6'], [-0.7, -0.72, 0.13, '#2f9fe6'],
  [0.4, -0.05, 0.1, '#ff5fa8'], [-0.5, -0.13, 0.09, '#ff5fa8'], [0.52, -0.42, 0.1, '#ffc21a'], [-0.56, -0.44, 0.1, '#ffc21a'], [0, 0.06, 0.12, '#2f9fe6'], [0.12, -0.8, 0.09, '#ff5fa8'],
]
function Sparkle({ still }: { still: boolean }) {
  const stars = useRef<THREE.Group>(null), glint = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => {
    const p = new THREE.Shape(), q = 0.13
    let last = [0, 1]
    p.moveTo(0, 1)
    for (const [x, y] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) { const [a, b] = last; p.quadraticCurveTo((a + x) * q, (b + y) * q, x, y); last = [x, y] }
    return new THREE.ShapeGeometry(p, 10)
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    stars.current?.children.forEach((o, i) => {
      // Each star swells and fades at its own slow pace.
      const k = still ? 0.8 : Math.max(0, Math.sin(t * (1.5 + (i % 4) * 0.22) + i * 2.1)) ** 1.5
      o.scale.setScalar(STARS[i][2] * k + 0.0001)
      o.rotation.z = still ? 0 : Math.sin(t * 0.8 + i) * 0.35
    })
    if (!glint.current) return
    const q = (t % 3.2) / 1.1 // a band of light slides over the letters every 3 seconds
    glint.current.visible = !still && q < 1
    glint.current.position.x = -0.5 + q
    ;(glint.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.sin(Math.min(q, 1) * Math.PI)
  })
  return (
    <group position={[0, 0, 0.13]}>
      <mesh ref={glint} position={[0, -0.41, -0.025]} rotation={[0, 0, -0.3]} raycast={() => null}><planeGeometry args={[0.11, 0.7]} /><meshBasicMaterial color="#fff" transparent depthWrite={false} toneMapped={false} /></mesh>
      <group ref={stars}>
        {STARS.map(([x, y, , c], i) => <mesh key={i} geometry={geo} position={[x, y, i * 0.002]} raycast={() => null}><meshBasicMaterial color={c} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}
      </group>
    </group>
  )
}

/** The words on the job sign keep their full colour, tested or not. */
const LOUD: Mix = { value: 1 }
function Sign({ still }: { still: boolean }) {
  const board = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const s = useStore.getState()
    const k = s.hovered === 'sign' || s.selected === 'sign' ? 0.09 : 0.02
    if (board.current) board.current.rotation.z = Math.sin(clock.elapsedTime * 3) * k
  })
  return (
    <group>
      <Cyl a={[0.055, 0.065, 1.75]} position={[0, 0.87, 0]} c="#8a5a33" />
      <Cyl a={[0.32, 0.36, 0.08]} position={[0, 0.04, 0]} c="#8a5a33" />
      <Ball s={0.08} position={[0, 1.78, 0]} c="#8a5a33" />
      <group ref={board} position={[0, 1.62, 0.09]}>
        <Box a={[1.3, 0.84, 0.08]} position={[0, -0.4, 0]} c="#fff1c4" rad={0.06} />
        <Tone mix={LOUD}>
          <Box a={[1.18, 0.72, 0.02]} position={[0, -0.4, 0.036]} c="#fff1c4" rad={0.04} />
          <Txt text="OPEN" cap={0.29} depth={0.035} bevel={0.014} c="#d3126f" position={[0, -0.355, 0.045]} />
          <Txt text="TO WORK" cap={0.215} depth={0.035} bevel={0.012} c="#d3126f" position={[0, -0.69, 0.045]} />
        </Tone>
        <Sparkle still={still} />
      </group>
    </group>
  )
}

/* The rice bowl: five shards that slide home, then gold seams (kintsugi). */
const BOWL: [number, number][] = [[0.02, 0.07], [0.16, 0.08], [0.31, 0.17], [0.41, 0.33], [0.45, 0.48], [0.425, 0.48], [0.38, 0.33], [0.28, 0.2], [0.14, 0.12], [0.02, 0.11]]
const CUTS = [0, 1.05, 2.4, 3.35, 4.7, Math.PI * 2]
const SCATTER: { p: V3; r: V3 }[] = [
  { p: [0.24, 0.0, 0.2], r: [0.5, 0.2, -0.6] },
  { p: [0.3, 0.02, -0.14], r: [-0.5, -0.3, -0.7] },
  { p: [0, 0, 0], r: [0, 0, 0] },
  { p: [-0.06, 0, 0], r: [0, 0.05, 0.1] },
  { p: [-0.26, 0.04, 0.32], r: [0.85, 0.2, 0.5] },
]
function Bowl() {
  const parts = useRef<(THREE.Group | null)[]>([])
  const seams = useRef<THREE.Group>(null)
  const rice = useRef<THREE.Group>(null)
  const k = useRef(0)
  useFrame((_, dt) => {
    const s = useStore.getState()
    const fix = s.selected === 'bowl' ? s.line >= 1 : !!s.tested.bowl
    k.current = damp(k.current, fix ? 1 : 0, 2.6, Math.min(dt, 0.05))
    parts.current.forEach((g, i) => {
      if (!g) return
      const q = 1 - k.current
      const { p, r } = SCATTER[i]
      g.position.set(p[0] * q, p[1] * q + Math.sin(k.current * Math.PI) * 0.14 * (i % 2 ? 1 : 0.5), p[2] * q)
      g.rotation.set(r[0] * q, r[1] * q, r[2] * q)
    })
    const done = THREE.MathUtils.smoothstep(k.current, 0.86, 0.99)
    if (seams.current) { seams.current.visible = done > 0.01; seams.current.scale.setScalar(0.96 + done * 0.045) }
    if (rice.current) { rice.current.visible = done > 0.01; rice.current.scale.setScalar(Math.max(done, 0.01)) }
  })
  return (
    <group>
      <Lathe c="#fff1c4" r={0.25} pts={[[0.14, 0], [0.17, 0], [0.16, 0.085], [0.02, 0.09]]} />
      {SCATTER.map((_, i) => (
        <group key={i} ref={(g) => { parts.current[i] = g }}>
          <Lathe pts={BOWL} from={CUTS[i]} len={CUTS[i + 1] - CUTS[i]} seg={12} c="#fff1c4" r={0.25} side={THREE.DoubleSide} />
          <Lathe pts={[[0.452, 0.43], [0.463, 0.47]]} from={CUTS[i]} len={CUTS[i + 1] - CUTS[i]} seg={12} c="#2a6fb0" side={THREE.DoubleSide} />
          <Lathe pts={[[0.345, 0.215], [0.39, 0.275]]} from={CUTS[i]} len={CUTS[i + 1] - CUTS[i]} seg={12} c="#d6338a" side={THREE.DoubleSide} />
        </group>
      ))}
      <group ref={seams} visible={false}>
        {CUTS.slice(0, 5).map((a, i) => (
          <Tube key={i} rad={0.011} c="#e0a21a" m={0.7} r={0.25} glow="#c98500" glowK={0.35}
            pts={BOWL.slice(1, 5).map(([x, y], j) => [Math.sin(a + (j % 2 ? 0.03 : 0)) * x, y, Math.cos(a + (j % 2 ? 0.03 : 0)) * x] as V3)} />
        ))}
      </group>
      <group ref={rice} visible={false} position={[0, 0.4, 0]}>
        <Ball s={[0.38, 0.2, 0.38]} c="#fff1c4" r={0.9} />
        <Ball s={0.045} position={[0.1, 0.19, 0.08]} c="#e8563f" />
      </group>
      <group position={[0.62, 0.03, 0.05]} rotation={[0, 0.5, 0]}>
        <Cyl a={[0.014, 0.02, 0.8]} rotation={[Math.PI / 2, 0, 0]} c="#7d3b24" />
        <Cyl a={[0.014, 0.02, 0.8]} position={[0.07, 0, 0.02]} rotation={[Math.PI / 2, 0, 0.12]} c="#7d3b24" />
      </group>
    </group>
  )
}

const ECG = [0, 0, 0.1, 0, 0, -0.25, 1, -0.5, 0, 0, 0.22, 0.1, 0, 0]
function Server() {
  const leds = useRef<THREE.Group>(null)
  const ecg = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const live = useStore.getState().action === 'steth'
    leds.current?.children.forEach((c, i) => c.scale.setScalar(0.017 + 0.012 * Math.abs(Math.sin(t * (live ? 6 : 2) + i * 1.7))))
    ecg.current?.children.forEach((c, i) => {
      const v = ECG[(i + Math.floor(t * (live ? 16 : 7))) % ECG.length]
      c.position.y = v * 0.055
      c.scale.y = 1 + Math.abs(v) * 4
    })
  })
  return (
    <group>
      <Box a={[0.95, 1.7, 0.8]} position={[0, 0.9, 0]} c="#31475e" rad={0.06} />
      {[-0.35, 0.35].map((x) => <Cyl key={x} a={[0.05, 0.05, 0.08]} position={[x, 0.03, 0.25]} c="#33201a" />)}
      <Box a={[0.78, 0.3, 0.03]} position={[0, 1.5, 0.4]} c="#10222e" rad={0.02} />
      <group ref={ecg} position={[-0.325, 1.5, 0.42]}>
        {Array.from({ length: 27 }, (_, i) => <Box key={i} a={[0.018, 0.018, 0.006]} rad={0.004} position={[i * 0.025, 0, 0]} c="#7df0c0" glow="#38e0a0" glowK={0.9} />)}
      </group>
      {[1.2, 0.95, 0.7, 0.45, 0.2].map((y) => (
        <group key={y} position={[0, y, 0.4]}>
          <Box a={[0.78, 0.19, 0.04]} c="#4d6a86" rad={0.02} />
          {[0, 1, 2, 3, 4].map((i) => <Box key={i} a={[0.03, 0.1, 0.01]} position={[-0.3 + i * 0.06, 0, 0.022]} c="#22384c" rad={0.008} />)}
        </group>
      ))}
      <group ref={leds}>
        {[1.2, 0.95, 0.7, 0.45, 0.2].flatMap((y, j) => [0, 1].map((i) => (
          <Ball key={`${y}${i}`} s={0.024} position={[0.22 + i * 0.09, y, 0.43]} c={(i + j) % 3 ? '#7df0c0' : '#ff9d5c'} glow={(i + j) % 3 ? '#38e0a0' : '#ff7a1c'} />
        )))}
      </group>
    </group>
  )
}

function Books() {
  return (
    <group>
      {([['#2a7fb8', 0.62, 0.1, 0], ['#d6338a', 0.56, 0.32, 0.25], ['#2a9d8f', 0.6, 0.53, -0.15]] as const).map(([c, w, y, r], i) => (
        <group key={i} position={[0, y, 0]} rotation={[0, r, 0]}>
          <Box a={[w, 0.2, 0.44]} c={c} rad={0.03} />
          <Box a={[w - 0.03, 0.14, 0.42]} position={[0.03, 0, 0.02]} c="#fff6d8" rad={0.005} />
        </group>
      ))}
      <group position={[0, 0.66, 0]} rotation={[0.08, 0.4, 0.1]}>
        <Cyl a={[0.17, 0.19, 0.14]} position={[0, 0.05, 0]} c="#33201a" />
        <Box a={[0.52, 0.03, 0.52]} position={[0, 0.14, 0]} c="#33201a" rad={0.01} />
        <Tube rad={0.01} c="#e0a21a" pts={[[0, 0.16, 0], [0.15, 0.17, 0.15], [0.26, 0.14, 0.26], [0.27, 0, 0.27]]} />
        <Cyl a={[0.012, 0.03, 0.09]} position={[0.27, -0.04, 0.27]} c="#e0a21a" />
      </group>
    </group>
  )
}

export function Items({ layout: L, still }: { layout: Layout; still: boolean }) {
  return (
    <>
      <Pick id="cadillac" place={L.cadillac} hit={{ a: [5.8, 3.4, 1.4], p: [0, 1.7, 0] }}><Cadillac still={still} /></Pick>
      <Pick id="sign" place={L.sign} hit={{ a: [1.35, 1.9, 0.5], p: [0, 0.95, 0] }}><Sign still={still} /></Pick>
      <Pick id="desk" place={L.desk} hit={{ a: [2.6, 0.92, 1], p: [0, 0.45, 0] }}><Desk /><Chair /></Pick>
      <KeyCaps place={L.laptop} still={still} />
      <Pick id="laptop" place={L.laptop} hit={{ a: [0.7, 0.5, 0.5], p: [0, 0.25, -0.05] }}>
        <Tone mix={LOUD}><Laptop /></Tone>
      </Pick>
      <Pick id="megaphone" place={L.megaphone} hit={{ a: [0.7, 0.7, 0.8], p: [0, 0.3, 0] }}>
        <group position={[0, 0.17, 0]} rotation={[-0.35, 0.4, 0]} scale={1.2}><Megaphone /></group>
      </Pick>
      <Pick id="bowl" place={L.bowl} hit={{ a: [1.3, 0.75, 1], p: [0, 0.35, 0] }}><Bowl /></Pick>
      <Pick id="books" place={L.books} hit={{ a: [0.75, 0.95, 0.65], p: [0, 0.45, 0] }}><Books /></Pick>
      <Pick id="spray" place={L.spray} hit={{ a: [0.55, 0.95, 0.55], p: [0, 0.45, 0] }}><group scale={1.25}><SprayCan /></group></Pick>
      <Pick id="checklist" place={L.checklist} hit={{ a: [0.65, 0.95, 0.5], p: [0, 0.45, 0] }}>
        <group position={[0, 0.44, 0]} rotation={[-0.25, 0, 0]} scale={1.3}><Clipboard /></group>
        <Box a={[0.05, 0.75, 0.04]} position={[0, 0.34, -0.26]} rotation={[0.35, 0, 0]} c="#8a5a33" />
      </Pick>
      <Pick id="server" place={L.server} hit={{ a: [1, 1.8, 0.9], p: [0, 0.9, 0] }}><Server /></Pick>
      {/* Lying back on top of the server, on a small rest */}
      <Pick id="shield" place={L.shield} hit={{ a: [0.95, 0.8, 0.8], p: [0, 0.4, 0] }}>
        <Box a={[0.4, 0.3, 0.24]} position={[0, 0.15, -0.16]} rotation={[-0.35, 0, 0]} c="#8a5a33" rad={0.03} />
        <group position={[0, 0.39, 0.06]} rotation={[-0.75, 0, 0]}><Shield /></group>
      </Pick>
    </>
  )
}
