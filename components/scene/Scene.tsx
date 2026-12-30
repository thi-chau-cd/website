'use client'
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { allTested, useStore } from '@/lib/store'
import { Character } from './Character'
import { actor, Items, PODIUM, TALL, WIDE, type Layout } from './items'
import { Cyl, damp, Lathe, Mat, textGeo, Tone, type Mix, type V3 } from './kit'
import { ParLight } from './ParLight'
import { Bug } from './props'

const PLAIN: Mix = { value: 0 }
const isTall = (w: number, h: number) => w / h < 1.1

function Stage({ tall }: { tall: boolean }) {
  const R = tall ? 3.1 : 5.25
  const H = 0.55
  const words = 'SENIOR QA ENGINEER'
  const cap = tall ? 0.24 : 0.31
  // Bend the lettering around the front of the platform.
  const text = useMemo(() => {
    const g = textGeo(words, cap, 0.05, 0.012).clone()
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) * 1.12) / R, r = R + p.getZ(i) - 0.01
      p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r)
    }
    g.computeVertexNormals()
    return g
  }, [R, cap, words])
  const b = 0.09
  return (
    <Tone mix={PLAIN}>
      <group position={[0, -H, 0]}>
        <Lathe c="#dcae5e" r={0.8} seg={96} pts={[[0.001, 0], [R - 0.03, 0], [R, 0.03], [R, H - b], [R - b * 0.3, H - b * 0.3], [R - b, H], [0.001, H]]} />
        <mesh geometry={text} position={[0, H / 2 - cap / 2 - 0.02, 0]} castShadow receiveShadow><Mat c="#2a1606" r={0.7} /></mesh>
      </group>
      {!tall && (
        <group position={[0, 0, -2]}>
          <Lathe c="#dcae5e" r={0.8} seg={80} pts={[[0.001, 0], [4.35, 0], [4.35, 0.42], [4.28, 0.5], [0.001, 0.5]]} scale={[1, 1, 0.42]} />
        </group>
      )}
    </Tone>
  )
}

/** Small round clouds drifting behind the stage: x, y, size. */
const CLOUDS: [number, number, number][] = [[-3.4, 5.3, 0.6], [5.6, 5.0, 0.6], [-9.4, 3.2, 0.8], [4.4, 0.6, 0.6], [-8.6, 0.9, 0.7], [9.2, 2.2, 0.85]]
function Clouds({ tall, still }: { tall: boolean; still: boolean }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!still) g.current?.children.forEach((c, i) => { c.position.x = CLOUDS[i][0] * (tall ? 0.42 : 1) + Math.sin(clock.elapsedTime * 0.12 + i * 2) * 0.5 })
  })
  return (
    <group ref={g} position={[0, 0, -5]}>
      {CLOUDS.map(([x, y, s], i) => (
        <group key={i} position={[tall ? x * 0.42 : x, tall ? y * 1.15 : y, 0]} scale={tall ? s * 0.75 : s}>
          {([[0, 0.12, 0.62], [-0.62, -0.08, 0.44], [0.62, -0.06, 0.48], [-1.05, -0.2, 0.28], [1.08, -0.2, 0.3]] as V3[]).map(([a, b, r]) => (
            <mesh key={a} position={[a, b, 0]} scale={[r, r * 0.86, r * 0.6]}><sphereGeometry args={[1, 28, 20]} /><meshStandardMaterial color="#fff7dc" roughness={1} emissive="#fff4d2" emissiveIntensity={0.3} /></mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** A heart lying flat, seen from above: the tip points at the visitor. */
function heartGeo(k: number, h: number) {
  const s = new THREE.Shape(), b = 0.045
  s.moveTo(0, -1.12 * k)
  s.bezierCurveTo(-0.3 * k, -0.78 * k, -1.24 * k, -0.4 * k, -1.24 * k, 0.28 * k)
  s.bezierCurveTo(-1.24 * k, 1.06 * k, -0.2 * k, 1.3 * k, 0, 0.36 * k)
  s.bezierCurveTo(0.2 * k, 1.3 * k, 1.24 * k, 1.06 * k, 1.24 * k, 0.28 * k)
  s.bezierCurveTo(1.24 * k, -0.4 * k, 0.3 * k, -0.78 * k, 0, -1.12 * k)
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 6, curveSegments: 40 })
  return g.rotateX(-Math.PI / 2)
}
const PINK: Mix = { value: 1 }
function Podium({ at }: { at: [number, number] }) {
  const [top, base] = useMemo(() => [heartGeo(1, PODIUM.h), heartGeo(1.08, 0.1)], [])
  return (
    <group position={[at[0], 0, at[1]]}>
      <Tone mix={PINK}><mesh geometry={base} castShadow receiveShadow><Mat c="#f7a8c4" r={0.6} /></mesh></Tone>
      <Tone mix={PLAIN}><mesh geometry={top} castShadow receiveShadow><Mat c="#fff4cf" r={0.75} /></mesh></Tone>
    </group>
  )
}

/** The bug that never stops flying around. Spray it, or just click it. */
function FlyingBug({ layout, still }: { layout: Layout; still: boolean }) {
  const g = useRef<THREE.Group>(null)
  const wings = useRef<THREE.Group>(null)
  const mist = useRef<THREE.Group>(null)
  const st = useRef({ t: 0, dead: 0, vy: 0, spray: 0 })
  const near = useMemo(() => new THREE.Vector3(), [])
  const want = useMemo(() => new THREE.Vector3(), [])
  const wide = layout === WIDE
  const kill = () => {
    if (st.current.dead > 0) return
    st.current.dead = 3.2
    st.current.vy = 1.6
    useStore.getState().squash()
  }
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), s = st.current
    if (!g.current || !mist.current) return
    const spraying = useStore.getState().action === 'spray' && actor.arrived
    s.t += dt
    near.set(actor.x - 1.15 * actor.k, actor.y + 2.05 * actor.k, actor.z + 1.35 * actor.k)
    mist.current.position.set(actor.x, actor.y, actor.z)
    mist.current.scale.setScalar(actor.k)
    s.spray = spraying ? s.spray + dt : 0
    if (s.dead > 0) {
      s.dead -= dt
      s.vy -= 9 * dt
      g.current.position.y = Math.max(0.1, g.current.position.y + s.vy * dt)
      g.current.rotation.x = damp(g.current.rotation.x, Math.PI, 6, dt)
      if (s.dead <= 0) g.current.position.set(wide ? 6 : 3.4, 5, -1)
    } else {
      const t = still ? 1 : s.t
      if (spraying) want.copy(near).add({ x: Math.sin(t * 3) * 0.12, y: Math.sin(t * 5) * 0.08, z: 0 } as THREE.Vector3)
      else want.set(Math.sin(t * 0.5) * (wide ? 3.6 : 2), 4.15 + Math.sin(t * 1.3) * 0.25, 1.2 + Math.cos(t * 0.5) * 1)
      const px = g.current.position.x, pz = g.current.position.z
      g.current.position.set(damp(px, want.x, 2.4, dt), damp(g.current.position.y, want.y, 2.4, dt), damp(pz, want.z, 2.4, dt))
      if (Math.hypot(g.current.position.x - px, g.current.position.z - pz) > 0.001)
        g.current.rotation.y = Math.atan2(g.current.position.x - px, g.current.position.z - pz)
      g.current.rotation.x = damp(g.current.rotation.x, 0.2, 6, dt)
      if (s.spray > 2 && g.current.position.distanceTo(near) < 0.6) kill()
    }
    if (wings.current) wings.current.children.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (s.dead > 0 ? 0.2 : 0.35 + Math.sin(s.t * 60) * 0.5) })
    const puff = s.spray > 0.7 && s.spray % 1.5 < 1.1
    mist.current.children.forEach((m, i) => {
      const q = (s.t * 1.7 + i / 16) % 1
      m.visible = puff
      m.position.set(-0.5 - q * 0.85 + Math.sin(i * 7) * q * 0.22, 1.8 + q * 0.22 + Math.cos(i * 5) * q * 0.22, 0.8 + q * 0.75)
      m.scale.setScalar(0.015 + q * 0.06)
    })
  })
  return (
    <>
      <group ref={g} position={[wide ? 3 : 1.6, 4.2, 1]}
        onClick={(e) => { e.stopPropagation(); kill() }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
        <group scale={1.25}>
          <Bug />
          <group ref={wings} position={[0, 0.09, -0.02]}>
            {[1, -1].map((s) => (
              <group key={s}><mesh position={[s * 0.15, 0.02, -0.05]} rotation={[0, s * 0.5, 0]} scale={[0.16, 0.008, 0.075]}><sphereGeometry args={[1, 16, 10]} /><meshStandardMaterial color="#fffdf0" transparent opacity={0.8} /></mesh></group>
            ))}
          </group>
          <mesh><sphereGeometry args={[0.4, 8, 6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        </group>
      </group>
      <group ref={mist}>
        {Array.from({ length: 16 }, (_, i) => <mesh key={i} visible={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#fff1c4" transparent opacity={0.85} /></mesh>)}
      </group>
    </>
  )
}

/** Little trouble-makers that fly at her shield and bounce off. */
function Pellets() {
  const N = 12
  const g = useRef<THREE.Group>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    if (!g.current) return
    const on = useStore.getState().action === 'shield' && actor.arrived
    t.current = on ? t.current + Math.min(dt, 0.05) : 0
    g.current.visible = t.current > 0.5
    g.current.position.set(actor.x, actor.y + 1.02 * actor.k, actor.z + 0.72 * actor.k)
    g.current.children.forEach((c, i) => {
      const a = i * 2.4, q = (t.current * 0.6 + i / N) % 1
      const sx = Math.sin(a) * 0.24, sy = Math.cos(a) * 0.26 // where it lands on the shield
      if (q < 0.5) { const f = 1 - q / 0.5; c.position.set(sx + Math.sin(a) * 2 * f, sy + (0.5 + Math.cos(a) * 0.9) * f, 2.6 * f) }
      else { const f = (q - 0.5) / 0.5; c.position.set(sx + Math.sin(a) * 1.5 * f, sy + 1.3 * f - 2.6 * f * f, 1.3 * f) }
      c.scale.setScalar(0.055 * Math.min(1, q * 8, (1 - q) * 5))
    })
  })
  return (
    <group ref={g} visible={false}>
      {Array.from({ length: N }, (_, i) => <mesh key={i}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 2 ? '#d6338a' : '#3f88bd'} roughness={0.5} flatShading /></mesh>)}
    </group>
  )
}

function Confetti() {
  const N = 140
  const mesh = useRef<THREE.InstancedMesh>(null)
  const done = useStore((s) => allTested(s.tested))
  const t = useRef(0)
  const o = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    t.current = 0
    const c = new THREE.Color()
    const pal = ['#d6338a', '#2a9d8f', '#ef6a4a', '#2a7fb8', '#fffdf3']
    for (let i = 0; i < N; i++) mesh.current?.setColorAt(i, c.set(pal[i % pal.length]))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [done])
  useFrame((_, dt) => {
    if (!mesh.current) return
    mesh.current.visible = done && t.current < 7
    if (!mesh.current.visible) return
    t.current += Math.min(dt, 0.05)
    for (let i = 0; i < N; i++) {
      const a = i * 2.399, r = 0.6 + ((i * 0.618) % 1) * 4
      o.position.set(Math.sin(a) * r, 5.5 + ((i * 0.37) % 1) * 4 - t.current * (1.3 + ((i * 0.71) % 1)), Math.cos(a) * r * 0.7 + 0.5)
      o.rotation.set(t.current * 3 + i, t.current * 2 + i, i)
      o.scale.set(0.09, 0.14, 0.01)
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, N]} visible={false} frustumCulled={false}><boxGeometry /><meshStandardMaterial /></instancedMesh>
}

/** Frames the stage for the window, leans in on the chosen item, and leaves room for the panel. */
function Rig({ layout, tall, still }: { layout: Layout; tall: boolean; still: boolean }) {
  const { camera, gl } = useThree()
  const st = useRef({ az: 0, el: 0, dragX: 0, dragY: 0, down: false, x: 0, y: 0, d: 0, ox: 0, oy: 0, target: new THREE.Vector3(0, 1.4, 0) })
  useEffect(() => {
    const el = gl.domElement, s = st.current
    const down = (e: PointerEvent) => { s.down = true; s.x = e.clientX; s.y = e.clientY }
    const move = (e: PointerEvent) => {
      if (!s.down) return
      s.dragX = THREE.MathUtils.clamp(s.dragX - (e.clientX - s.x) * 0.0045, -0.75, 0.75)
      s.dragY = THREE.MathUtils.clamp(s.dragY + (e.clientY - s.y) * 0.003, -0.12, 0.45)
      s.x = e.clientX; s.y = e.clientY
    }
    const up = () => { s.down = false }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [gl])
  const goal = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ size, pointer }, raw) => {
    const dt = Math.min(raw, 0.05), s = st.current
    const cam = camera as THREE.PerspectiveCamera
    const { selected } = useStore.getState()
    const desktop = size.width >= 820
    const panel = selected && selected !== 'checklist'
    const panelW = panel && desktop ? (selected === 'shield' ? Math.min(760, size.width * 0.56) : Math.min(440, size.width * 0.42)) + 24 : 0
    const panelH = panel && !desktop ? size.height * 0.5 : 144
    const w = size.width - panelW, h = size.height - panelH
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    // Size of the picture to fit, in world units
    let W = tall ? 6.5 : 12.6, H = tall ? 8.6 : 7.3
    goal.set(0, tall ? 2.6 : 1.55, 0)
    if (selected) {
      // She walks over to the item, so frame the two of them together.
      const p = layout[selected].p, [x, z] = layout.stand[selected]
      W = (tall ? 4.2 : 5.4) + Math.abs(p[0] - x) * 0.7; H = tall ? 4.6 : 5.3
      goal.set((p[0] + x) / 2, 1.75, (p[2] + z) / 2 * 0.6)
      if (selected === 'cadillac') { W = tall ? 4.7 : 7.4; H = tall ? 4.6 : 6.5; goal.set(0, tall ? 1.65 : 2.7, -1) }
    }
    const dist = Math.max((H / 2 / tan) * (size.height / h), (W / 2 / tan) * (size.height / w))
    const k = still ? 60 : 3.2
    s.d = s.d === 0 ? dist * (still ? 1 : 1.25) : damp(s.d, dist, k, dt)
    s.target.set(damp(s.target.x, goal.x, k, dt), damp(s.target.y, goal.y, k, dt), damp(s.target.z, goal.z, k, dt))
    const px = still ? 0 : pointer.x * 0.05, py = still ? 0 : pointer.y * 0.025
    s.az = damp(s.az, s.dragX + px, 6, dt)
    s.el = damp(s.el, 0.2 + s.dragY - py, 6, dt)
    cam.position.set(
      s.target.x + Math.sin(s.az) * Math.cos(s.el) * s.d,
      s.target.y + Math.sin(s.el) * s.d,
      s.target.z + Math.cos(s.az) * Math.cos(s.el) * s.d,
    )
    cam.lookAt(s.target)
    s.ox = damp(s.ox, panelW / 2, k, dt)
    s.oy = damp(s.oy, panelH / 2, k, dt)
    cam.setViewOffset(size.width, size.height, s.ox, s.oy, size.width, size.height)
  })
  return null
}

function World({ still }: { still: boolean }) {
  const size = useThree((s) => s.size)
  const tall = isTall(size.width, size.height)
  const layout = tall ? TALL : WIDE
  const hovered = useStore((s) => s.hovered)
  useEffect(() => { document.body.style.cursor = hovered ? 'pointer' : '' }, [hovered])
  return (
    <>
      <Rig layout={layout} tall={tall} still={still} />
      <hemisphereLight args={['#ffffff', '#fbe6e4', 1.0]} />
      <directionalLight
        position={[-5, 9, 7]} intensity={2.3} color="#fffdf8" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.025} shadow-radius={5}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={7} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={26}
      />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#dcdfe2']} />
        <Lightformer intensity={3} position={[0, 6, 3]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} color="#ffffff" />
        <Lightformer intensity={2} position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color="#f0f9ff" />
        <Lightformer intensity={1.4} position={[7, 2, 2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color="#ffeaf0" />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.56, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} /><shadowMaterial color="#2a6a9c" opacity={0.26} />
      </mesh>
      <Stage tall={tall} />
      <Clouds tall={tall} still={still} />
      <Podium at={layout.podium} />
      {[-1, 1].map((side) => tall
        ? <ParLight key={`t${side}`} side={side} still={still} p={[side * 2.75, -0.55, -2.3]} yaw={-side * 0.75} scale={0.85} target={[side * 0.4, 0, 0.6]} />
        : <ParLight key={`w${side}`} side={side} still={still} p={[side * 5.9, -0.55, -0.9]} yaw={-side * 1.05} target={[side * 1, 0, 1]} />)}
      <Items layout={layout} still={still} />
      <Character layout={layout} still={still} />
      <FlyingBug layout={layout} still={still} />
      <Pellets />
      <Confetti />
    </>
  )
}

export default function Scene({ still, onReady }: { still: boolean; onReady: () => void }) {
  return (
    <Canvas
      shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 26, near: 1, far: 80, position: [0, 4, 24] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92 }}
      onCreated={() => requestAnimationFrame(onReady)}
      style={{ touchAction: 'pan-y' }}
      aria-hidden="true"
    >
      <World still={still} />
    </Canvas>
  )
}
