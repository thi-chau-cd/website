'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { Ball, Mat, Torus, Tube, type V3 } from './kit'

export const SKIN = '#ffe2cd'
const HAIR = '#33272a'
const HAIR2 = '#3f3132'
const UNDER = '#211819'

/** Chibi head: full cheeks, soft little chin. */
function shape(v: THREE.Vector3) {
  const { x, y, z } = v
  const cheek = 1 + 0.09 * Math.exp(-(((y + 0.36) / 0.24) ** 2))
  v.set(x * cheek * 0.965, y * (y < 0 ? 1.05 : 0.97), z * (z > 0 ? 0.95 : 1))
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
    const tip = s > 0.45 ? Math.pow(Math.cos(((s - 0.45) / 0.55) * Math.PI * 0.5), 0.5) : 1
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
  const U = 144, V = 26
  const pos: number[] = [], idx: number[] = []
  // An arch from the centre parting down past the temples.
  const stops = [[0, 40], [30, 27], [46, 4], [54, -20], [64, -34], [100, -42], [180, -46]]
  const line = (az: number) => {
    const a = Math.abs(az)
    const k = Math.max(stops.findIndex(([x]) => x >= a), 1)
    const [x0, y0] = stops[k - 1], [x1, y1] = stops[k]
    return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0)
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

/** Sleek, centre-parted hair to the shoulders: curtains that hug the cheeks, ends that curl in. */
function hair() {
  const out: { g: THREE.BufferGeometry; c: string }[] = []
  const add = (g: THREE.BufferGeometry, c = HAIR) => out.push({ g, c })
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  for (const s of [-1, 1]) {
    // Curtain beside the face, its tip tucking in under the cheek.
    add(lock([at(s * 5, 64, 1.05), at(s * 18, 47, 1.09), at(s * 40, 29, 1.1), at(s * 55, 4, 1.1), at(s * 60, -18, 1.1), at(s * 55, -35, 1.09), at(s * 45, -43, 1.06)], 0.14, 0.055, 0.75), HAIR2)
    // Over the temple, down to the shoulder.
    add(lock([at(s * 6, 76, 1.05), at(s * 40, 53, 1.1), at(s * 68, 24, 1.12), at(s * 78, -8, 1.13), at(s * 80, -36, 1.13), v(s * 0.66, -0.78, 0.2), v(s * 0.68, -1.0, 0.24), v(s * 0.52, -1.2, 0.3)], 0.19, 0.07, 0.75), HAIR)
    // Over the ear.
    add(lock([at(s * 10, 87, 1.05), at(s * 78, 56, 1.1), at(s * 96, 22, 1.12), at(s * 98, -12, 1.13), v(s * 0.72, -0.52, -0.02), v(s * 0.75, -0.82, 0.0), v(s * 0.78, -1.05, 0.03), v(s * 0.6, -1.27, 0.12)], 0.2, 0.08, 0.75), HAIR2)
    add(lock([at(s * 150, 84, 1.05), at(s * 118, 52, 1.1), at(s * 118, 16, 1.12), at(s * 118, -18, 1.13), v(s * 0.64, -0.6, -0.26), v(s * 0.68, -0.9, -0.24), v(s * 0.7, -1.1, -0.2), v(s * 0.52, -1.29, -0.1)], 0.21, 0.08, 0.75), HAIR)
  }
  // The back, one smooth fall.
  for (const [i, a] of [136, 151, 166, 180, 194, 209, 224].entries()) {
    const rad = THREE.MathUtils.degToRad(a), x = Math.sin(rad), z = Math.cos(rad)
    add(lock([at(180 + (a - 180) * 0.5, 80, 1.05), at(a, 48, 1.1), at(a, 12, 1.12), at(a, -24, 1.12), v(x * 0.66, -0.7, z * 0.56), v(x * 0.7, -1.02, z * 0.58), v(x * 0.62, -1.3, z * 0.46)], 0.2, 0.08, 0.75), i % 2 ? HAIR2 : HAIR)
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
    const g = c.createRadialGradient(s * 0.4, -0.37, 0, s * 0.4, -0.37, 0.15)
    g.addColorStop(0, `rgba(243,110,105,${0.4 + f.red * 0.4})`)
    g.addColorStop(1, 'rgba(243,110,105,0)')
    c.fillStyle = g
    c.fillRect(s * 0.4 - 0.16, -0.53, 0.32, 0.32)
  }
  // Nose: barely there
  c.strokeStyle = 'rgba(214,132,104,.7)'
  c.lineWidth = 0.012
  c.beginPath(); c.moveTo(-0.018, -0.335); c.quadraticCurveTo(0, -0.35, 0.018, -0.335); c.stroke()

  const LASH = '#1f1312'
  for (const s of [-1, 1]) {
    const x = s * 0.285, y = -0.165
    const o = Math.max(0, Math.min(1, f.open))
    const inX = x - s * 0.125, inY = y - 0.035, outX = x + s * 0.148, outY = y + 0.012
    const wing = (dy: number) => {
      c.fillStyle = LASH
      c.beginPath(); c.moveTo(outX - s * 0.045, outY + 0.042 + dy); c.quadraticCurveTo(outX + s * 0.02, outY + 0.012 + dy, outX + s * 0.062, outY + 0.022 + dy); c.quadraticCurveTo(outX + s * 0.015, outY - 0.016 + dy, outX - s * 0.03, outY - 0.004 + dy); c.fill()
    }
    if (o < 0.18) {
      c.strokeStyle = LASH; c.lineWidth = 0.024
      c.beginPath(); c.moveTo(inX, inY - 0.01); c.bezierCurveTo(x - s * 0.07, y - 0.115, x + s * 0.08, y - 0.105, outX, outY - 0.035); c.stroke()
      wing(-0.04)
    } else {
      const k = o * 1.12 - 0.12
      const lid = () => c.bezierCurveTo(x - s * 0.125, y - 0.03 + 0.2 * k, x + s * 0.065, y - 0.02 + 0.225 * k, outX, outY)
      c.save()
      c.beginPath(); c.moveTo(inX, inY); lid()
      c.bezierCurveTo(x + s * 0.12, y - 0.155, x - s * 0.085, y - 0.18, inX, inY)
      c.fillStyle = '#fffdfb'; c.fill(); c.clip()
      const ix = x - s * 0.012 + f.lookX * 0.026, iy = y - 0.004 + f.lookY * 0.026
      const g = c.createLinearGradient(0, iy + 0.13, 0, iy - 0.13)
      g.addColorStop(0, '#1c0f0c'); g.addColorStop(0.45, '#4a2614'); g.addColorStop(0.8, '#a55f23'); g.addColorStop(1, '#d99845')
      c.fillStyle = g
      c.beginPath(); c.ellipse(ix, iy, 0.108, 0.13, 0, 0, 7); c.fill()
      c.strokeStyle = 'rgba(28,15,12,.85)'; c.lineWidth = 0.012; c.stroke()
      c.fillStyle = '#140a08'
      c.beginPath(); c.ellipse(ix, iy + 0.006, 0.05, 0.062, 0, 0, 7); c.fill()
      // Soft shade under the lid
      const sh = c.createLinearGradient(0, y + 0.13 * k, 0, y + 0.05 * k)
      sh.addColorStop(0, 'rgba(30,16,14,.45)'); sh.addColorStop(1, 'rgba(30,16,14,0)')
      c.fillStyle = sh; c.fillRect(x - 0.2, y - 0.2, 0.4, 0.4)
      c.fillStyle = '#fff'
      c.beginPath(); c.ellipse(ix - 0.034, iy + 0.056, 0.027, 0.031, 0, 0, 7); c.fill()
      c.beginPath(); c.arc(ix + 0.012, iy + 0.004, 0.012, 0, 7); c.fill()
      c.fillStyle = 'rgba(255,226,170,.55)'
      c.beginPath(); c.ellipse(ix + 0.02, iy - 0.088, 0.045, 0.02, 0, 0, 7); c.fill()
      c.restore()
      c.strokeStyle = LASH; c.lineWidth = 0.027
      c.beginPath(); c.moveTo(inX, inY); lid(); c.stroke()
      wing(0)
      c.strokeStyle = 'rgba(80,44,36,.5)'; c.lineWidth = 0.009
      c.beginPath(); c.moveTo(outX - s * 0.01, outY - 0.02); c.quadraticCurveTo(x + s * 0.09, y - 0.115, x + s * 0.01, y - 0.133); c.stroke()
      // Eyelid crease
      c.strokeStyle = 'rgba(176,98,78,.5)'; c.lineWidth = 0.009
      c.beginPath(); c.moveTo(x - s * 0.085, y + 0.03 + 0.115 * k); c.quadraticCurveTo(x + s * 0.03, y + 0.03 + 0.185 * k, x + s * 0.13, y + 0.02 + 0.075 * k); c.stroke()
    }
    // Brow: fine and high
    const by = 0.075 + Math.max(f.brow, 0) * 0.04
    const tilt = f.brow < 0 ? f.brow * 0.075 : f.brow * 0.025
    c.strokeStyle = '#4a332c'; c.lineWidth = f.brow < 0 ? 0.022 : 0.015
    c.beginPath(); c.moveTo(s * 0.165, by + tilt); c.quadraticCurveTo(s * 0.29, by + 0.062 + tilt * 0.2, s * 0.425, by - 0.004 - tilt * 0.3); c.stroke()
  }

  // Mouth: small, close under the nose
  const my = f.mouth === 'open' ? -0.455 : -0.44
  c.strokeStyle = '#b8514c'; c.lineWidth = 0.016
  if (f.mouth === 'open') {
    const w = 0.05 + f.size * 0.045, h = 0.02 + f.size * 0.09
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
    c.beginPath(); c.moveTo(-0.09, my + 0.025); c.quadraticCurveTo(0, my + 0.018, 0.09, my + 0.025); c.quadraticCurveTo(0.06, my - 0.075, 0, my - 0.075); c.quadraticCurveTo(-0.06, my - 0.075, -0.09, my + 0.025)
    c.fillStyle = '#7a1f22'; c.fill(); c.stroke()
    c.save(); c.clip()
    c.fillStyle = '#fff'; c.fillRect(-0.12, my - 0.004, 0.24, 0.05)
    c.fillStyle = '#f07f7c'; c.beginPath(); c.ellipse(0, my - 0.09, 0.055, 0.035, 0, 0, 7); c.fill()
    c.restore()
  } else {
    const k = f.mouth === 'smile' ? -0.042 : f.mouth === 'frown' ? 0.045 : 0
    const w = f.mouth === 'smile' ? 0.07 : 0.05
    c.fillStyle = 'rgba(226,112,108,.45)'
    c.beginPath(); c.ellipse(0, my + k * 0.75 - 0.008, w * 0.5, 0.016, 0, 0, 7); c.fill()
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
      {[-1, 1].map((s) => <Ball key={s} s={[0.06, 0.11, 0.08]} position={[s * 0.69, -0.16, 0.03]} c={SKIN} />)}
      <mesh geometry={cap} castShadow receiveShadow><Mat c={UNDER} r={0.6} side={THREE.DoubleSide} /></mesh>
      {locks.map((l, i) => <mesh key={i} geometry={l.g} castShadow receiveShadow><Mat c={l.c} r={0.36} side={THREE.DoubleSide} /></mesh>)}
      {/* Glasses */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Torus a={[0.2, 0.0125]} position={[s * 0.292, -0.165, 0.665]} rotation={[0.05, s * 0.4, 0]} scale={[1, 0.94, 1]} c="#8a4a34" r={0.3} m={0.35} />
          <Tube rad={0.011} c="#8a4a34" pts={[[s * 0.474, -0.13, 0.585], [s * 0.62, -0.12, 0.4], [s * 0.7, -0.12, 0.1]] as V3[]} />
        </group>
      ))}
      <Tube rad={0.011} c="#8a4a34" pts={[[-0.108, -0.14, 0.742], [0, -0.115, 0.752], [0.108, -0.14, 0.742]]} />
    </group>
  )
}
