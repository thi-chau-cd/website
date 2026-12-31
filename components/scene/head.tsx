'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Ball, Mat, Tube, type V3 } from './kit'

const R = 0.7
export const SKIN = '#fbd5b7'
const HAIR = '#2a1f21'
const HAIR2 = '#352829'
const UNDER = '#1b1314'
const SHINE = '#4f3d3c'
const VIOLET = '#ad74f2'

/** Chibi head: round, with full cheeks just under the eyes and a small round chin. */
function shape(v: THREE.Vector3) {
  const { x, y, z } = v
  const low = Math.exp(-(((y + 0.38) / 0.3) ** 2))
  v.set(x * (1 + 0.17 * low) * 0.975, y < 0 ? y * 1.055 : y * 0.97, z * (z > 0 ? 0.95 + 0.05 * low + 0.07 * low * Math.exp(-(((Math.abs(x) - 0.4) / 0.2) ** 2)) : 1))
  return v
}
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

/** A sculpted strand: an ellipse swept along a curve, lying on the head, tapering to a tip. `dye` places violet highlights across it, from -1 to 1. */
function lock(points: THREE.Vector3[], w: number, th: number, root = 0.35, dye: number[] = []) {
  const path = strand(points, w, th, root)
  // Grooves along the length read as bundles of hair.
  const ridge = (a: number) => 1 + 0.05 * Math.cos(a * 21) + 0.035 * Math.cos(a * 33 + w * 40)
  const main = sweep(path, 80, ridge)
  // Loose hairs lying over the lock, each on its own line.
  const over = (off: number, sway: number, phase: number, r: number, sides: number) => sweep(path.map(({ p, b, n, k, w: kw, th: kt }, j) => {
    const s = j / (path.length - 1), o = THREE.MathUtils.clamp(off + Math.sin(s * 5 + phase) * sway, -0.94, 0.94)
    const q = p.clone().addScaledVector(b, o * kw * k).addScaledVector(n, Math.sqrt(1 - o * o) * kt * k * 1.04)
    return { p: q, b, n, k: Math.min(1, 0.35 + s * 3) * (s > 0.7 ? Math.max(1 - ((s - 0.7) / 0.3) ** 2, 0.08) : 1), w: r * 1.5, th: r }
  }), sides)
  const N = Math.round(8 + w * 34)
  const fine = Array.from({ length: N }, (_, i) => {
    const seed = Math.sin((i + 1) * 12.9898 + w * 311 + points[0].x * 57 + points[2].z * 91) * 43758.5453
    const rnd = seed - Math.floor(seed)
    const off = -0.78 + (1.56 * (i + rnd * 0.8)) / (N - 0.2)
    return over(off, (rnd - 0.5) * 0.14, rnd * 6, 0.0034 + 0.003 * rnd, 4)
  })
  // Each highlight is a few hairs side by side.
  const violet = dye.flatMap((o) => [-2, -1, 0, 1, 2].map((d) => over(o + (d * 0.0135) / w, 0.05 + d * 0.012, o * 9 + d * 0.5, 0.0042 - Math.abs(d) * 0.0005, 5)))
  return { main, fine, violet }
}

type Ring = { p: THREE.Vector3; b: THREE.Vector3; n: THREE.Vector3; k: number; w: number; th: number }
function strand(points: THREE.Vector3[], w: number, th: number, root: number): Ring[] {
  const curve = new THREE.CatmullRomCurve3(points), N = 28
  return Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N, p = curve.getPoint(s), t = curve.getTangent(s)
    const n = p.clone().setY(p.y * 0.6)
    n.addScaledVector(t, -n.dot(t)).normalize()
    const b = new THREE.Vector3().crossVectors(t, n)
    const grow = root + (1 - root) * Math.sin(Math.min(s / 0.45, 1) * Math.PI * 0.5)
    const tip = s > 0.45 ? Math.pow(Math.cos(((s - 0.45) / 0.55) * Math.PI * 0.5), 0.5) : 1
    return { p, b, n, k: Math.max(grow * tip, 0.02), w, th }
  })
}
function sweep(rings: Ring[], M: number, ridge = (_: number) => 1) {
  const pos: number[] = [], idx: number[] = [], q = new THREE.Vector3()
  rings.forEach(({ p, b, n, k, w, th }, i) => {
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2, r = k * ridge(a)
      q.copy(p).addScaledVector(b, Math.cos(a) * w * k).addScaledVector(n, Math.sin(a) * th * r)
      pos.push(q.x, q.y, q.z)
      if (i < rings.length - 1) {
        const c = i * M + j, d = i * M + ((j + 1) % M)
        idx.push(c, d, c + M, d, d + M, c + M)
      }
    }
  })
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
  const stops = [[0, 40], [30, 27], [52, 4], [62, -20], [74, -34], [100, -42], [180, -46]]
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
      const p = at(az, 90 + (line(az) - 90) * s, 1.0 + (0.075 + 0.05 * (1 - s)) * Math.pow(1 - s ** 6, 0.5))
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

/** Full, bouncy hair to the shoulders, with a soft fringe swept across the forehead. */
function hair() {
  const by: Record<string, THREE.BufferGeometry[]> = { [HAIR]: [], [HAIR2]: [], [SHINE]: [], [UNDER]: [], [VIOLET]: [] }
  const add = ({ main, fine, violet }: ReturnType<typeof lock>, c = HAIR) => {
    by[c].push(main)
    by[VIOLET].push(...violet)
    fine.forEach((g, i) => by[i % 3 === 2 ? UNDER : SHINE].push(g))
  }
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x * 1.09, y, z * 1.06)
  // Same as `at`, lifted off the head for volume, most of all at the crown.
  const h = (az: number, el: number, r: number) => at(az, el, r + 0.055 + 0.05 * THREE.MathUtils.smoothstep(el, 0, 70))
  const PART = 13
  for (const s of [-1, 1]) {
    const p = PART * 0.6
    // Curtain beside the face, its tip tucking in under the cheek.
    add(lock([h(p + s * 5, 66, 1.03), h(p + s * 18, 49, 1.07), h(s * 46, 30, 1.07), h(s * 63, 5, 1.05), h(s * 72, -18, 1.04), at(s * 74, -36, 1.07), at(s * 68, -50, 1.07)], 0.14, 0.06, 0.75, [s * 0.2]), HAIR2)
    // Over the temple, down to the shoulder.
    add(lock([h(p + s * 6, 77, 1.04), h(s * 40, 54, 1.09), h(s * 68, 24, 1.1), h(s * 78, -8, 1.11), h(s * 80, -36, 1.12), v(s * 0.68, -0.78, 0.2), v(s * 0.71, -1.0, 0.24), v(s * 0.52, -1.2, 0.32)], 0.2, 0.085, 0.75, [s * 0.1]), HAIR)
    // Over the ear.
    add(lock([h(s * 10, 87, 1.04), h(s * 78, 56, 1.1), h(s * 96, 22, 1.11), h(s * 98, -12, 1.12), v(s * 0.74, -0.52, -0.02), v(s * 0.79, -0.82, 0.0), v(s * 0.8, -1.05, 0.03), v(s * 0.6, -1.27, 0.12)], 0.21, 0.095, 0.75, [0]), HAIR2)
    add(lock([h(s * 150, 84, 1.04), h(s * 118, 52, 1.1), h(s * 118, 16, 1.11), h(s * 118, -18, 1.12), v(s * 0.66, -0.6, -0.26), v(s * 0.72, -0.9, -0.24), v(s * 0.72, -1.1, -0.2), v(s * 0.52, -1.29, -0.1)], 0.22, 0.095, 0.75), HAIR)
  }
  // Swept fringe, from the parting across to her right.
  add(lock([h(PART + 1, 68, 1.05), h(PART - 6, 52, 1.07), h(-14, 38, 1.06), h(-34, 25, 1.05), h(-50, 7, 1.05), h(-58, -10, 1.05)], 0.12, 0.05, 0.7, [0.1]), HAIR)
  add(lock([h(PART, 64, 1.06), h(PART - 6, 47, 1.08), h(-8, 32, 1.06), at(-25, 19, 1.1), at(-40, 6, 1.09)], 0.1, 0.045, 0.7), HAIR2)
  add(lock([h(PART - 1, 60, 1.06), h(PART - 3, 45, 1.08), h(1, 32, 1.06), at(-11, 20, 1.09), at(-23, 11, 1.08)], 0.07, 0.04, 0.7), HAIR)
  // A shorter sweep on the other side.
  add(lock([h(PART + 1, 64, 1.05), h(PART + 10, 48, 1.08), h(PART + 24, 32, 1.06), h(50, 13, 1.05), h(58, -6, 1.05)], 0.1, 0.05, 0.7), HAIR2)
  // The back, one smooth fall.
  for (const [i, a] of [136, 151, 166, 180, 194, 209, 224].entries()) {
    const rad = THREE.MathUtils.degToRad(a), x = Math.sin(rad), z = Math.cos(rad)
    add(lock([h(180 + (a - 180) * 0.5, 80, 1.04), h(a, 48, 1.1), h(a, 12, 1.12), h(a, -24, 1.12), v(x * 0.68, -0.7, z * 0.58), v(x * 0.72, -1.02, z * 0.6), v(x * 0.62, -1.3, z * 0.46)], 0.21, 0.09, 0.75, i % 2 ? [0.1] : []), i % 2 ? HAIR2 : HAIR)
  }
  // A few extra slim locks so the ends break up naturally.
  for (const s of [-1, 1]) for (const [a, w, len] of [[70, 0.07, 1.12], [88, 0.075, 1.3], [104, 0.07, 1.2], [128, 0.08, 1.36]]) {
    const rad = THREE.MathUtils.degToRad(a * s), x = Math.sin(rad), z = Math.cos(rad)
    add(lock([h(a * s, 10, 1.12), h(a * s, -26, 1.16), v(x * 0.76, -0.72, z * 0.66 + 0.02), v(x * 0.83, -len + 0.18, z * 0.72), v(x * 0.7, -len - 0.03, z * 0.62)], w, 0.045, 0.4, a === 70 || a === 104 ? [s * 0.1] : []), a % 4 ? HAIR : HAIR2)
  }
  return Object.entries(by).map(([c, list]) => ({ c, g: mergeGeometries(list)! }))
}

/* Cat-eye frame, drawn for her left eye (x grows outwards) and mirrored for the other. */
const CAT: [number, number][] = [[-0.182, 0.055], [-0.07, 0.13], [0.09, 0.158], [0.232, 0.205], [0.212, 0.055], [0.142, -0.105], [0.0, -0.162], [-0.125, -0.12], [-0.186, -0.03]]
function frame(s: number) {
  const curve = new THREE.CatmullRomCurve3(CAT.map(([x, y]) => new THREE.Vector3(x * s, y, 0)), true, 'catmullrom', 0.5)
  const top = new THREE.CatmullRomCurve3([[-0.184, 0.02], ...CAT.slice(0, 4)].map(([x, y]) => new THREE.Vector3(x * s, y, 0.002)))
  return { rim: new THREE.TubeGeometry(curve, 90, 0.0115, 10, true), top: new THREE.TubeGeometry(top, 40, 0.019, 10) }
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
  // Soft shade under the little button nose
  c.fillStyle = 'rgba(214,120,96,.4)'
  c.beginPath(); c.ellipse(0, -0.348, 0.05, 0.013, 0, 0, 7); c.fill()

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
      const lid = () => c.bezierCurveTo(x - s * 0.125, y - 0.03 + 0.172 * k, x + s * 0.065, y - 0.02 + 0.196 * k, outX, outY)
      c.save()
      c.beginPath(); c.moveTo(inX, inY); lid()
      c.bezierCurveTo(x + s * 0.12, y - 0.132, x - s * 0.085, y - 0.152, inX, inY)
      c.fillStyle = '#fffdfb'; c.fill(); c.clip()
      const ix = x - s * 0.012 + f.lookX * 0.026, iy = y - 0.004 + f.lookY * 0.026
      const g = c.createLinearGradient(0, iy + 0.13, 0, iy - 0.13)
      g.addColorStop(0, '#130a08'); g.addColorStop(0.45, '#2e1910'); g.addColorStop(0.8, '#5c3520'); g.addColorStop(1, '#8a5733')
      c.fillStyle = g
      c.beginPath(); c.ellipse(ix, iy, 0.104, 0.118, 0, 0, 7); c.fill()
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
      c.fillStyle = 'rgba(255,220,180,.32)'
      c.beginPath(); c.ellipse(ix + 0.02, iy - 0.076, 0.04, 0.017, 0, 0, 7); c.fill()
      c.restore()
      c.strokeStyle = LASH; c.lineWidth = 0.027
      c.beginPath(); c.moveTo(inX, inY); lid(); c.stroke()
      wing(0)
      c.strokeStyle = 'rgba(80,44,36,.5)'; c.lineWidth = 0.009
      c.beginPath(); c.moveTo(outX - s * 0.01, outY - 0.02); c.quadraticCurveTo(x + s * 0.09, y - 0.098, x + s * 0.01, y - 0.113); c.stroke()
      // Eyelid crease
      c.strokeStyle = 'rgba(176,98,78,.5)'; c.lineWidth = 0.009
      c.beginPath(); c.moveTo(x - s * 0.085, y + 0.026 + 0.1 * k); c.quadraticCurveTo(x + s * 0.03, y + 0.03 + 0.16 * k, x + s * 0.13, y + 0.02 + 0.075 * k); c.stroke()
    }
    // Brow: soft and nearly straight
    const by = 0.066 + Math.max(f.brow, 0) * 0.04
    const tilt = f.brow < 0 ? f.brow * 0.075 : f.brow * 0.025
    c.strokeStyle = 'rgba(66,46,40,.88)'; c.lineWidth = 0.023
    c.beginPath(); c.moveTo(s * 0.165, by + tilt); c.quadraticCurveTo(s * 0.29, by + 0.042 + tilt * 0.2, s * 0.425, by - 0.006 - tilt * 0.3); c.stroke()
  }

  // Mouth: small, close under the nose
  const my = f.mouth === 'open' ? -0.485 : -0.475
  c.strokeStyle = '#d2434a'; c.lineWidth = 0.021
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
    // A broad smile showing the upper teeth
    const w = 0.132, top = my + 0.022
    const shape = () => {
      c.beginPath(); c.moveTo(-w, top); c.quadraticCurveTo(0, my - 0.016, w, top)
      c.bezierCurveTo(w * 0.72, my - 0.058, w * 0.36, my - 0.078, 0, my - 0.078); c.bezierCurveTo(-w * 0.36, my - 0.078, -w * 0.72, my - 0.058, -w, top); c.closePath()
    }
    c.save()
    shape(); c.fillStyle = '#6d1f22'; c.fill(); c.clip()
    c.fillStyle = '#fffaf2'
    c.beginPath(); c.moveTo(-w * 0.86, top + 0.02); c.lineTo(w * 0.86, top + 0.02); c.quadraticCurveTo(w * 0.6, my - 0.046, 0, my - 0.056); c.quadraticCurveTo(-w * 0.6, my - 0.046, -w * 0.86, top + 0.02); c.fill()
    c.strokeStyle = 'rgba(150,110,96,.28)'; c.lineWidth = 0.004
    for (const x of [-0.066, -0.034, 0, 0.034, 0.066]) { c.beginPath(); c.moveTo(x, my + 0.03); c.lineTo(x * 0.96, my - 0.06); c.stroke() }
    c.restore()
    c.strokeStyle = '#d96462'; c.lineWidth = 0.013
    shape(); c.stroke()
    c.lineWidth = 0.022
    c.beginPath(); c.moveTo(-w * 0.62, my - 0.054); c.quadraticCurveTo(0, my - 0.112, w * 0.62, my - 0.054); c.stroke()
  } else {
    // Closed lips: a soft cupid's bow over a fuller lower lip, with level corners
    const up = f.mouth === 'smile' ? 0 : f.mouth === 'frown' ? -0.022 : 0.004
    const w = f.mouth === 'smile' ? 0.094 : 0.078
    const seam = () => { c.bezierCurveTo(-w * 0.62, my - 0.002, -w * 0.3, my - 0.004, 0, my - 0.007); c.bezierCurveTo(w * 0.3, my - 0.004, w * 0.62, my - 0.002, w, my + up) }
    const lip = w * 0.86, ly = my + up * 0.62
    c.fillStyle = '#e0605f'
    c.beginPath(); c.moveTo(-lip, ly)
    c.bezierCurveTo(-lip * 0.6, my + 0.012, -lip * 0.36, my + 0.019, -lip * 0.17, my + 0.016); c.quadraticCurveTo(0, my + 0.008, lip * 0.17, my + 0.016)
    c.bezierCurveTo(lip * 0.36, my + 0.019, lip * 0.6, my + 0.012, lip, ly)
    c.bezierCurveTo(lip * 0.66, my - 0.028, lip * 0.42, my - 0.056, 0, my - 0.056); c.bezierCurveTo(-lip * 0.42, my - 0.056, -lip * 0.66, my - 0.028, -lip, ly)
    c.fill()
    const g = c.createLinearGradient(0, my - 0.01, 0, my - 0.058)
    g.addColorStop(0, 'rgba(255,150,140,0)'); g.addColorStop(0.5, 'rgba(255,170,160,.55)'); g.addColorStop(1, 'rgba(255,150,140,0)')
    c.fillStyle = g
    c.beginPath(); c.ellipse(0, my - 0.033, lip * 0.45, 0.014, 0, 0, 7); c.fill()
    c.strokeStyle = '#9a3034'; c.lineWidth = 0.0095
    c.beginPath(); c.moveTo(-w, my + up); seam(); c.stroke()
  }
}

export function Head({ texture }: { texture: THREE.Texture }) {
  const { head, face, cap, locks, frames } = useMemo(() => ({ head: headGeo(), face: faceGeo(), cap: capGeo(), locks: hair(), frames: [-1, 1].map((s) => ({ s, ...frame(s) })) }), [])
  return (
    <group>
      <mesh geometry={head} castShadow receiveShadow><Mat c={SKIN} r={0.6} /></mesh>
      <mesh geometry={face} renderOrder={2}>
        <meshStandardMaterial map={texture} transparent roughness={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {[-1, 1].map((s) => <Ball key={s} s={[0.06, 0.11, 0.08]} position={[s * 0.69, -0.16, 0.03]} c={SKIN} />)}
      <mesh geometry={cap} castShadow receiveShadow><Mat c={UNDER} r={0.6} side={THREE.DoubleSide} /></mesh>
      {locks.map((l, i) => <mesh key={i} geometry={l.g} castShadow receiveShadow><Mat c={l.c} r={0.36} side={THREE.DoubleSide} /></mesh>)}
      {/* Soft round nose */}
      <Ball s={[0.046, 0.036, 0.038]} position={[0, -0.312, 0.605]} c="#f8c9aa" r={0.5} />
      {[-1, 1].map((s) => <Ball key={s} s={[0.027, 0.023, 0.026]} position={[s * 0.043, -0.32, 0.6]} c="#f8c9aa" r={0.5} />)}
      {/* Cat-eye glasses */}
      {frames.map(({ s, rim, top }) => (
        <group key={s}>
          <group position={[s * 0.292, -0.165, 0.67]} rotation={[0.05, s * 0.4, 0]}>
            <mesh geometry={rim} castShadow><Mat c="#8d5a50" r={0.3} m={0.4} /></mesh>
            <mesh geometry={top} castShadow><Mat c="#35191f" r={0.25} /></mesh>
            <Ball s={0.0205} position={[s * 0.232, 0.205, 0.002]} c="#35191f" r={0.25} />
          </group>
          <Tube rad={0.013} c="#35191f" pts={[[s * 0.49, 0.015, 0.58], [s * 0.63, -0.03, 0.38], [s * 0.7, -0.08, 0.1]] as V3[]} />
        </group>
      ))}
      <Tube rad={0.0125} c="#35191f" pts={[[-0.112, -0.125, 0.745], [0, -0.1, 0.757], [0.112, -0.125, 0.745]]} />
    </group>
  )
}
