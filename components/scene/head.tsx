'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { Ball, Mat, Torus, Tube, type V3 } from './kit'

export const SKIN = '#ffe2cd'
const HAIR = '#35211a'
const HAIR2 = '#48291d'

/** Chibi head: full cheeks, small chin, slightly flat face. */
function shape(v: THREE.Vector3) {
  const { x, y, z } = v
  const cheek = 1 + 0.045 * Math.exp(-(((y + 0.2) / 0.34) ** 2))
  const chin = y < -0.35 ? 1 - (-0.35 - y) * 0.42 : 1
  v.set(x * cheek * chin, y * 0.95, z * (z > 0 ? 0.95 * chin : 1))
  return v
}
const R = 0.7
function headGeo() {
  const g = new THREE.SphereGeometry(R, 72, 56)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { shape(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals()
  return g
}
/** The front of the head again, a hair larger, carrying the drawn face. */
function faceGeo() {
  const g = new THREE.PlaneGeometry(1.24, 1.24, 48, 48)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const q = Math.min(Math.hypot(x, y) / 0.67, 1)
    v.set(x, y, 0).multiplyScalar(q >= 1 ? 0.67 / Math.hypot(x, y) : 1)
    v.z = Math.sqrt(Math.max(R * R - v.x * v.x - v.y * v.y, 0))
    shape(v).multiplyScalar(1.006)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** Direction on the head: az from the face (+ = her left), el from the horizon, in degrees. */
function at(az: number, el: number, r = 1): THREE.Vector3 {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el)
  const v = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(R)
  return shape(v).multiplyScalar(r)
}

/** A sculpted strand: an ellipse swept along a curve, lying on the head, tapering to a tip. */
function lock(points: THREE.Vector3[], w: number, th: number, root = 0.35) {
  const curve = new THREE.CatmullRomCurve3(points)
  const N = 30, M = 12
  const pos: number[] = [], idx: number[] = []
  const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3()
  for (let i = 0; i <= N; i++) {
    const s = i / N
    const p = curve.getPoint(s)
    curve.getTangent(s, t)
    n.copy(p).setY(p.y * 0.6)
    n.addScaledVector(t, -n.dot(t)).normalize()
    b.crossVectors(t, n)
    const grow = root + (1 - root) * Math.sin(Math.min(s / 0.45, 1) * Math.PI * 0.5)
    const tip = s > 0.45 ? Math.pow(Math.cos(((s - 0.45) / 0.55) * Math.PI * 0.5), 0.75) : 1
    const k = Math.max(grow * tip, 0.02)
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2
      q.copy(p).addScaledVector(b, Math.cos(a) * w * k).addScaledVector(n, Math.sin(a) * th * k)
      pos.push(q.x, q.y, q.z)
      if (i < N) {
        const c = i * M + j, d = i * M + ((j + 1) % M)
        idx.push(c, d, c + M, d, d + M, c + M)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Smooth hair cap with a soft hairline. */
function capGeo() {
  const U = 72, V = 26
  const pos: number[] = [], idx: number[] = []
  const line = (az: number) => {
    const a = Math.abs(az)
    if (a < 70) return 44 - 18 * (a / 70) ** 2
    if (a < 100) return THREE.MathUtils.lerp(26, -30, THREE.MathUtils.smoothstep(a, 70, 100))
    return THREE.MathUtils.lerp(-30, -46, (a - 100) / 80)
  }
  for (let i = 0; i <= U; i++) {
    const az = -180 + (360 * i) / U
    for (let j = 0; j <= V; j++) {
      const s = j / V
      const p = at(az, 90 + (line(az) - 90) * s, 1.0 + 0.075 * Math.pow(1 - s ** 6, 0.5))
      pos.push(p.x, p.y, p.z)
      if (i < U && j < V) { const c = i * (V + 1) + j; idx.push(c, c + 1, c + V + 1, c + 1, c + V + 2, c + V + 1) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function hair() {
  const out: { g: THREE.BufferGeometry; c: string }[] = []
  const add = (g: THREE.BufferGeometry, c = HAIR) => out.push({ g, c })
  const PART = 14
  // Swept fringe: strands fall from an off-centre parting and frame the face.
  const left = [[PART + 4, 40, 34, 58, 14, 0.16], [PART + 12, 52, 28, 70, -4, 0.15], [PART + 22, 64, 24, 82, -26, 0.13]]
  const right = [[PART - 4, 6, 38, -36, 24, 0.17], [PART - 8, -16, 38, -54, 12, 0.17], [PART - 14, -38, 34, -68, -4, 0.15], [PART - 20, -56, 28, -82, -26, 0.13]]
  for (const [a0, a1, e1, a2, e2, w] of [...left, ...right])
    add(lock([at(a0, 74, 1.07), at((a0 + a1) / 2, (74 + e1) / 2 + 5, 1.1), at(a1, e1, 1.09), at(a2, e2, 1.05)], w, 0.05, 0.6), Math.abs(a1) % 4 ? HAIR : HAIR2)
  // Pulled back over the top towards the clip.
  for (const a of [-75, -48, -20, 12, 40, 70])
    add(lock([at(a, 52, 1.05), at(a * 1.05, 76, 1.09), at(180 - a * 0.5, 66, 1.1), at(180 - a * 0.16, 34, 1.1)], 0.15, 0.04, 0.6), a % 20 ? HAIR : HAIR2)
  // Side strands in front of the ears.
  for (const s of [-1, 1]) {
    add(lock([at(s * 78, 24, 1.07), at(s * 84, -8, 1.08), at(s * 80, -40, 1.12), at(s * 66, -66, 1.2), new THREE.Vector3(s * 0.36, -0.98, 0.36)], 0.085, 0.045, 0.6), HAIR2)
  }
  // Long hair, resting on the shoulders and curling at the ends.
  const N = 13
  for (let i = 0; i < N; i++) {
    const a = 92 + (176 * i) / (N - 1)
    const rad = THREE.MathUtils.degToRad(a)
    const x = Math.sin(rad), z = Math.cos(rad)
    const len = 1.2 + 0.1 * Math.sin(i * 2.1)
    const flip = i % 2 ? 0.12 : -0.05
    add(lock([
      at(a, 22, 1.05), at(a, -14, 1.1), at(a, -44, 1.12),
      new THREE.Vector3(x * 0.52 , -0.82, z * 0.5 - 0.05),
      new THREE.Vector3(x * (0.56 + flip * 0.4), -len + 0.06, z * 0.5 - 0.06),
      new THREE.Vector3(x * (0.56 + flip) , -len - 0.06, z * (0.5 + flip) - 0.05),
    ], 0.17, 0.075, 0.7), i % 3 === 1 ? HAIR2 : HAIR)
  }
  return out
}

/* ---- The drawn face ---- */
export type Face = {
  open: number        // eyelids 0..1
  brow: number        // -1 angry, 0 calm, 1 raised or worried
  mouth: 'smile' | 'grin' | 'open' | 'flat' | 'frown'
  size: number        // open mouth 0..1
  red: number         // flushed cheeks
  lookX: number
  lookY: number
}
export const calm: Face = { open: 1, brow: 0, mouth: 'smile', size: 0, red: 0, lookX: 0, lookY: 0 }

export function drawFace(c: CanvasRenderingContext2D, f: Face) {
  const S = c.canvas.width
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, S, S)
  // Work in head units: x right, y up, matching the 1.24-wide face patch.
  c.setTransform(S / 1.24, 0, 0, -S / 1.24, S / 2, S / 2)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  // Cheeks
  for (const s of [-1, 1]) {
    const g = c.createRadialGradient(s * 0.37, -0.29, 0, s * 0.37, -0.29, 0.14)
    g.addColorStop(0, `rgba(245,105,95,${0.42 + f.red * 0.4})`)
    g.addColorStop(1, 'rgba(245,105,95,0)')
    c.fillStyle = g
    c.fillRect(s * 0.37 - 0.15, -0.44, 0.3, 0.3)
  }
  // Nose
  c.strokeStyle = 'rgba(205,120,90,.75)'
  c.lineWidth = 0.014
  c.beginPath(); c.moveTo(-0.022, -0.225); c.quadraticCurveTo(0, -0.242, 0.022, -0.225); c.stroke()

  for (const s of [-1, 1]) {
    const x = s * 0.235, y = -0.075, rx = 0.118, ry = 0.152
    const o = Math.max(0, Math.min(1, f.open))
    if (o < 0.18) {
      c.strokeStyle = '#2a1712'; c.lineWidth = 0.026
      c.beginPath(); c.moveTo(x - rx, y - 0.01); c.quadraticCurveTo(x, y - 0.075, x + rx, y - 0.01); c.stroke()
    } else {
      const top = y + ry * (2 * o - 1)
      c.save()
      c.beginPath(); c.rect(x - 0.2, y - 0.3, 0.4, top - y + 0.3); c.clip()
      c.fillStyle = '#fffdfa'
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.clip()
      const ix = x + f.lookX * 0.03 - s * 0.008, iy = y - 0.008 + f.lookY * 0.03
      const g = c.createLinearGradient(0, iy + 0.12, 0, iy - 0.13)
      g.addColorStop(0, '#1d0f0b'); g.addColorStop(0.5, '#4f2a18'); g.addColorStop(1, '#b0703c')
      c.fillStyle = g
      c.beginPath(); c.ellipse(ix, iy, 0.096, 0.128, 0, 0, 7); c.fill()
      c.fillStyle = '#150a08'
      c.beginPath(); c.ellipse(ix, iy + 0.008, 0.048, 0.066, 0, 0, 7); c.fill()
      c.fillStyle = 'rgba(255,214,160,.5)'
      c.beginPath(); c.ellipse(ix, iy - 0.082, 0.05, 0.024, 0, 0, 7); c.fill()
      c.fillStyle = '#fff'
      c.beginPath(); c.ellipse(ix + 0.036, iy + 0.05, 0.03, 0.038, 0, 0, 7); c.fill()
      c.beginPath(); c.ellipse(ix - 0.036, iy - 0.05, 0.014, 0.017, 0, 0, 7); c.fill()
      c.restore()
      // Upper lash follows the lid
      c.strokeStyle = '#2a1712'; c.lineWidth = 0.027
      const lid = Math.min(1, 1.25 - o)
      c.beginPath()
      if (o > 0.85) c.ellipse(x, y, rx, ry, 0, Math.PI * 0.12, Math.PI * 0.88)
      else { const h = rx * Math.sqrt(Math.max(0, 1 - (2 * o - 1) ** 2)); c.moveTo(x - h - 0.005, top - 0.012); c.quadraticCurveTo(x, top + 0.03 * lid, x + h + 0.005, top - 0.012) }
      c.stroke()
      c.lineWidth = 0.018
      const ly = o > 0.85 ? y + ry * 0.5 : top - 0.01
      c.beginPath(); c.moveTo(x + s * rx * 0.88, ly); c.lineTo(x + s * (rx + 0.03), ly + 0.032); c.stroke()
    }
    // Brow
    const by = 0.165 + Math.max(f.brow, 0) * 0.04
    const tilt = f.brow < 0 ? f.brow * 0.085 : f.brow * 0.03
    c.strokeStyle = '#3b231a'; c.lineWidth = 0.027
    c.beginPath(); c.moveTo(s * 0.13, by + tilt); c.quadraticCurveTo(s * 0.23, by + 0.035 + tilt * 0.2, s * 0.335, by - 0.012 - tilt * 0.3); c.stroke()
  }

  // Mouth
  const my = -0.375
  c.strokeStyle = '#9c3a35'; c.lineWidth = 0.02
  if (f.mouth === 'open') {
    const w = 0.055 + f.size * 0.06, h = 0.02 + f.size * 0.115
    c.save()
    c.fillStyle = '#7a1f22'
    c.beginPath(); c.ellipse(0, my, w, h, 0, 0, 7); c.fill(); c.clip()
    c.fillStyle = '#f07f7c'
    c.beginPath(); c.ellipse(0, my - h * 0.75, w * 0.85, h * 0.55, 0, 0, 7); c.fill()
    c.fillStyle = '#fff'
    c.fillRect(-w * 0.7, my + h * 0.72, w * 1.4, h)
    c.restore()
    c.beginPath(); c.ellipse(0, my, w, h, 0, 0, 7); c.stroke()
  } else if (f.mouth === 'grin') {
    c.beginPath(); c.moveTo(-0.11, my + 0.03); c.quadraticCurveTo(0, my + 0.018, 0.11, my + 0.03); c.quadraticCurveTo(0.075, my - 0.085, 0, my - 0.085); c.quadraticCurveTo(-0.075, my - 0.085, -0.11, my + 0.03)
    c.fillStyle = '#7a1f22'; c.fill()
    c.save(); c.clip()
    c.fillStyle = '#fff'; c.fillRect(-0.12, my - 0.004, 0.24, 0.05)
    c.fillStyle = '#f07f7c'; c.beginPath(); c.ellipse(0, my - 0.09, 0.055, 0.035, 0, 0, 7); c.fill()
    c.restore(); c.stroke()
  } else {
    const k = f.mouth === 'smile' ? -0.055 : f.mouth === 'frown' ? 0.045 : 0
    const w = f.mouth === 'smile' ? 0.085 : 0.06
    c.beginPath(); c.moveTo(-w, my - k * 0.3); c.quadraticCurveTo(0, my + k, w, my - k * 0.3); c.stroke()
  }
}

export function Head({ texture }: { texture: THREE.Texture }) {
  const { head, face, cap, locks } = useMemo(() => ({ head: headGeo(), face: faceGeo(), cap: capGeo(), locks: hair() }), [])
  return (
    <group>
      <mesh geometry={head} castShadow receiveShadow><Mat c={SKIN} r={0.6} /></mesh>
      <mesh geometry={face} renderOrder={2}>
        <meshStandardMaterial map={texture} transparent roughness={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Ball s={[0.07, 0.12, 0.09]} position={[s * 0.71, -0.13, 0.03]} c={SKIN} />
          <Ball s={0.042} position={[s * 0.73, -0.28, 0.07]} c="#2f7486" r={0.3} />
        </group>
      ))}
      <mesh geometry={cap} castShadow receiveShadow><Mat c={HAIR} r={0.42} side={THREE.DoubleSide} /></mesh>
      {locks.map((l, i) => <mesh key={i} geometry={l.g} castShadow receiveShadow><Mat c={l.c} r={0.4} side={THREE.DoubleSide} /></mesh>)}
      {/* Pink ribbon bow */}
      <group position={at(58, 48, 1.19)} rotation={[-0.45, 0.85, -0.35]} scale={1.15}>
        {[-1, 1].map((k) => (
          <group key={k}>
            <Ball s={[0.115, 0.082, 0.045]} position={[k * 0.105, 0.012, 0]} rotation={[0, 0, k * 0.3]} c="#f0918f" r={0.9} />
            <Ball s={[0.06, 0.036, 0.02]} position={[k * 0.115, 0.014, 0.034]} rotation={[0, 0, k * 0.3]} c="#d96f74" r={0.9} />
            <Ball s={[0.034, 0.09, 0.018]} position={[k * 0.05, -0.095, 0]} rotation={[0, 0, k * 0.45]} c="#e57f80" r={0.9} />
          </group>
        ))}
        <Ball s={[0.042, 0.05, 0.05]} c="#d96f74" r={0.9} />
      </group>
      {/* Glasses */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Torus a={[0.185, 0.0135]} position={[s * 0.24, -0.085, 0.665]} rotation={[0, s * 0.27, 0]} scale={[1, 0.94, 1]} c="#8a4a34" r={0.3} m={0.35} />
          <Tube rad={0.012} c="#8a4a34" pts={[[s * 0.415, -0.05, 0.61], [s * 0.6, -0.05, 0.42], [s * 0.72, -0.07, 0.08]] as V3[]} />
        </group>
      ))}
      <Tube rad={0.012} c="#8a4a34" pts={[[-0.06, -0.06, 0.71], [0, -0.04, 0.725], [0.06, -0.06, 0.71]]} />
    </group>
  )
}
